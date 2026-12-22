package app.sukhan.mobile;

import android.Manifest;
import android.app.Activity;
import android.app.WallpaperManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.provider.Settings;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.PixelCopy;
import android.webkit.WebView;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Native side of Sukhan: draws the card stage to a picture, sets Home / Lock wallpapers,
 * keeps a copy of the user's original wallpaper, and runs the background auto-change.
 */
@CapacitorPlugin(
    name = "SukhanWallpaper",
    permissions = { @Permission(strings = { Manifest.permission.READ_EXTERNAL_STORAGE }, alias = "storage") }
)
public class SukhanWallpaperPlugin extends Plugin {

    static final String PREFS = "sukhan_wallpaper";
    static final String KEY_ORIGINAL_DONE = "original_done";
    static final String KEY_ROTATION_ENABLED = "rotation_enabled";
    static final String KEY_ROTATION_TARGET = "rotation_target";
    static final String KEY_LAST_APPLIED_AT = "rotation_last_applied_at";
    static final String SCHEDULE_FILE = "schedule.json";
    static final String WORK_NAME = "sukhan-rotation";

    private final ExecutorService io = Executors.newSingleThreadExecutor();

    // ------------------------------------------------------------------ helpers

    private File cardsDir() {
        File dir = new File(getContext().getFilesDir(), "cards");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private File originalDir() {
        File dir = new File(getContext().getFilesDir(), "original");
        if (!dir.exists()) dir.mkdirs();
        return dir;
    }

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    private int[] realScreenPx() {
        DisplayMetrics dm = new DisplayMetrics();
        getActivity().getWindowManager().getDefaultDisplay().getRealMetrics(dm);
        return new int[] { dm.widthPixels, dm.heightPixels };
    }

    static int flagsFor(String target) {
        if ("home".equals(target)) return WallpaperManager.FLAG_SYSTEM;
        if ("lock".equals(target)) return WallpaperManager.FLAG_LOCK;
        return WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK;
    }

    static void saveJpeg(Bitmap bmp, File out, int quality) throws IOException {
        try (FileOutputStream fos = new FileOutputStream(out)) {
            bmp.compress(Bitmap.CompressFormat.JPEG, quality, fos);
        }
    }

    /** Sets a picture file as the wallpaper. Shared with the background worker. */
    static void applyFile(Context ctx, String path, String target) throws IOException {
        Bitmap bmp = BitmapFactory.decodeFile(path);
        if (bmp == null) throw new IOException("Could not read picture: " + path);
        try {
            WallpaperManager wm = WallpaperManager.getInstance(ctx);
            wm.setBitmap(bmp, null, true, flagsFor(target));
        } finally {
            bmp.recycle();
        }
    }

    private void keepScreen() {
        // The card stage is drawn on screen for a moment; keep the screen awake meanwhile.
        getActivity().runOnUiThread(() -> getActivity().getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
    }

    // ------------------------------------------------------------------ info

    @PluginMethod
    public void getInfo(PluginCall call) {
        int[] px = realScreenPx();
        float density = getContext().getResources().getDisplayMetrics().density;
        WallpaperManager wm = WallpaperManager.getInstance(getContext());
        JSObject ret = new JSObject();
        ret.put("sdk", Build.VERSION.SDK_INT);
        ret.put("screenWidthPx", px[0]);
        ret.put("screenHeightPx", px[1]);
        ret.put("density", density);
        ret.put("wallpaperSupported", wm.isWallpaperSupported());
        ret.put("setAllowed", wm.isSetWallpaperAllowed());
        ret.put("liveWallpaperActive", wm.getWallpaperInfo() != null);
        File home = new File(originalDir(), "home.jpg");
        File lock = new File(originalDir(), "lock.jpg");
        ret.put("originalHomePath", home.exists() ? home.getAbsolutePath() : null);
        ret.put("originalLockPath", lock.exists() ? lock.getAbsolutePath() : null);
        Intent intent = getActivity().getIntent();
        ret.put("selftest", intent != null && intent.getBooleanExtra("selftest", false));
        call.resolve(ret);
    }

    // ------------------------------------------------------------------ capture

    @PluginMethod
    public void captureStage(PluginCall call) {
        final double x = call.getDouble("x", 0.0);
        final double y = call.getDouble("y", 0.0);
        final double w = call.getDouble("width", 0.0);
        final double h = call.getDouble("height", 0.0);
        final String name = sanitize(call.getString("name", "card"));
        if (w <= 0 || h <= 0) {
            call.reject("Stage size is empty");
            return;
        }
        keepScreen();
        getBridge().executeOnMainThread(() -> {
            try {
                Activity act = getActivity();
                WebView wv = getBridge().getWebView();
                float density = act.getResources().getDisplayMetrics().density;
                int[] loc = new int[2];
                wv.getLocationInWindow(loc);
                int left = (int) Math.ceil(loc[0] + x * density);
                int top = (int) Math.ceil(loc[1] + y * density);
                int right = (int) Math.floor(loc[0] + (x + w) * density);
                int bottom = (int) Math.floor(loc[1] + (y + h) * density);
                if (right - left < 8 || bottom - top < 8) {
                    call.reject("Stage is not visible");
                    return;
                }
                final Bitmap raw = Bitmap.createBitmap(right - left, bottom - top, Bitmap.Config.ARGB_8888);
                PixelCopy.request(
                    act.getWindow(),
                    new Rect(left, top, right, bottom),
                    raw,
                    (result) -> {
                        if (result != PixelCopy.SUCCESS) {
                            raw.recycle();
                            call.reject("Screen capture failed (code " + result + ")");
                            return;
                        }
                        io.execute(() -> {
                            try {
                                int[] px = realScreenPx();
                                Bitmap scaled = Bitmap.createScaledBitmap(raw, px[0], px[1], true);
                                File out = new File(cardsDir(), name + ".jpg");
                                saveJpeg(scaled, out, 95);
                                JSObject ret = new JSObject();
                                ret.put("path", out.getAbsolutePath());
                                ret.put("width", scaled.getWidth());
                                ret.put("height", scaled.getHeight());
                                if (scaled != raw) scaled.recycle();
                                raw.recycle();
                                call.resolve(ret);
                            } catch (Exception e) {
                                call.reject("Could not save picture: " + e.getMessage());
                            }
                        });
                    },
                    new Handler(Looper.getMainLooper())
                );
            } catch (Exception e) {
                call.reject("Capture error: " + e.getMessage());
            }
        });
    }

    private static String sanitize(String name) {
        return name.replaceAll("[^A-Za-z0-9._-]", "_");
    }

    // ------------------------------------------------------------------ set wallpaper

    @PluginMethod
    public void applyWallpaper(PluginCall call) {
        final String path = call.getString("path");
        final String target = call.getString("target", "both");
        if (path == null) {
            call.reject("Missing picture path");
            return;
        }
        io.execute(() -> {
            try {
                WallpaperManager wm = WallpaperManager.getInstance(getContext());
                if (!wm.isWallpaperSupported() || !wm.isSetWallpaperAllowed()) {
                    call.reject("This phone does not allow apps to change the wallpaper");
                    return;
                }
                applyFile(getContext(), path, target);
                call.resolve();
            } catch (Exception e) {
                call.reject("Could not set wallpaper: " + e.getMessage());
            }
        });
    }

    // ------------------------------------------------------------------ originals

    @PluginMethod
    public void backupOriginal(PluginCall call) {
        if (prefs().getBoolean(KEY_ORIGINAL_DONE, false) && new File(originalDir(), "home.jpg").exists()) {
            JSObject ret = new JSObject();
            ret.put("status", "already");
            call.resolve(ret);
            return;
        }
        if (Build.VERSION.SDK_INT <= 32 && getPermissionState("storage") != com.getcapacitor.PermissionState.GRANTED) {
            requestPermissionForAlias("storage", call, "backupPermissionResult");
            return;
        }
        doBackup(call);
    }

    @PermissionCallback
    private void backupPermissionResult(PluginCall call) {
        doBackup(call);
    }

    private void doBackup(PluginCall call) {
        io.execute(() -> {
            JSObject ret = new JSObject();
            try {
                WallpaperManager wm = WallpaperManager.getInstance(getContext());
                if (wm.getWallpaperInfo() != null) {
                    ret.put("status", "live");
                    call.resolve(ret);
                    return;
                }
                boolean home = saveWallpaperFile(wm, WallpaperManager.FLAG_SYSTEM, new File(originalDir(), "home.jpg"));
                boolean lock = saveWallpaperFile(wm, WallpaperManager.FLAG_LOCK, new File(originalDir(), "lock.jpg"));
                if (home || lock) {
                    prefs().edit().putBoolean(KEY_ORIGINAL_DONE, true).apply();
                    ret.put("status", "saved");
                } else {
                    ret.put("status", "blocked");
                }
                ret.put("home", home);
                ret.put("lock", lock);
                call.resolve(ret);
            } catch (SecurityException e) {
                ret.put("status", "blocked");
                call.resolve(ret);
            } catch (Exception e) {
                ret.put("status", "error");
                ret.put("message", String.valueOf(e.getMessage()));
                call.resolve(ret);
            }
        });
    }

    private boolean saveWallpaperFile(WallpaperManager wm, int which, File out) {
        try {
            ParcelFileDescriptor pfd = wm.getWallpaperFile(which);
            if (pfd == null) return false;
            try {
                Bitmap bmp = BitmapFactory.decodeFileDescriptor(pfd.getFileDescriptor());
                if (bmp == null) return false;
                saveJpeg(bmp, out, 92);
                bmp.recycle();
                return true;
            } finally {
                pfd.close();
            }
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void saveOriginalImage(PluginCall call) {
        final String dataUrl = call.getString("dataUrl");
        final String which = call.getString("which", "both");
        if (dataUrl == null || !dataUrl.contains(",")) {
            call.reject("Missing picture");
            return;
        }
        io.execute(() -> {
            try {
                byte[] bytes = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
                Bitmap bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
                if (bmp == null) {
                    call.reject("Could not read that picture");
                    return;
                }
                int[] px = realScreenPx();
                Bitmap fitted = coverCrop(bmp, px[0], px[1]);
                if (!"lock".equals(which)) saveJpeg(fitted, new File(originalDir(), "home.jpg"), 92);
                if (!"home".equals(which)) saveJpeg(fitted, new File(originalDir(), "lock.jpg"), 92);
                prefs().edit().putBoolean(KEY_ORIGINAL_DONE, true).apply();
                JSObject ret = new JSObject();
                ret.put("homePath", new File(originalDir(), "home.jpg").getAbsolutePath());
                ret.put("lockPath", new File(originalDir(), "lock.jpg").getAbsolutePath());
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Could not save picture: " + e.getMessage());
            }
        });
    }

    private static Bitmap coverCrop(Bitmap src, int w, int h) {
        float scale = Math.max((float) w / src.getWidth(), (float) h / src.getHeight());
        int sw = Math.round(src.getWidth() * scale);
        int sh = Math.round(src.getHeight() * scale);
        Bitmap scaled = Bitmap.createScaledBitmap(src, sw, sh, true);
        int x = Math.max(0, (sw - w) / 2);
        int y = Math.max(0, (sh - h) / 2);
        return Bitmap.createBitmap(scaled, x, y, Math.min(w, sw), Math.min(h, sh));
    }

    @PluginMethod
    public void restoreOriginal(PluginCall call) {
        final String target = call.getString("target", "both");
        io.execute(() -> {
            try {
                File home = new File(originalDir(), "home.jpg");
                File lock = new File(originalDir(), "lock.jpg");
                JSObject ret = new JSObject();
                if (!home.exists() && !lock.exists()) {
                    ret.put("restored", false);
                    call.resolve(ret);
                    return;
                }
                File homeSrc = home.exists() ? home : lock;
                File lockSrc = lock.exists() ? lock : home;
                if (!"lock".equals(target)) applyFile(getContext(), homeSrc.getAbsolutePath(), "home");
                if (!"home".equals(target)) applyFile(getContext(), lockSrc.getAbsolutePath(), "lock");
                ret.put("restored", true);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Could not restore: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void resetToDefault(PluginCall call) {
        final String target = call.getString("target", "both");
        io.execute(() -> {
            try {
                WallpaperManager wm = WallpaperManager.getInstance(getContext());
                wm.clear(flagsFor(target));
                call.resolve();
            } catch (Exception e) {
                call.reject("Could not reset: " + e.getMessage());
            }
        });
    }

    // ------------------------------------------------------------------ auto change

    @PluginMethod
    public void scheduleRotation(PluginCall call) {
        final String target = call.getString("target", "lock");
        final JSArray slots = call.getArray("slots");
        final boolean firstApplied = Boolean.TRUE.equals(call.getBoolean("firstApplied", false));
        if (slots == null || slots.length() == 0) {
            call.reject("No cards to schedule");
            return;
        }
        io.execute(() -> {
            try {
                JSONObject root = new JSONObject();
                root.put("target", target);
                root.put("slots", new JSONArray(slots.toString()));
                File file = new File(getContext().getFilesDir(), SCHEDULE_FILE);
                try (FileOutputStream fos = new FileOutputStream(file)) {
                    fos.write(root.toString().getBytes("UTF-8"));
                }
                long firstAt = slots.getJSONObject(0).getLong("at");
                SharedPreferences.Editor ed = prefs().edit();
                ed.putBoolean(KEY_ROTATION_ENABLED, true);
                ed.putString(KEY_ROTATION_TARGET, target);
                ed.putLong(KEY_LAST_APPLIED_AT, firstApplied ? firstAt : 0L);
                ed.apply();

                PeriodicWorkRequest req = new PeriodicWorkRequest.Builder(RotationWorker.class, 15, TimeUnit.MINUTES).build();
                WorkManager.getInstance(getContext()).enqueueUniquePeriodicWork(WORK_NAME, ExistingPeriodicWorkPolicy.UPDATE, req);
                call.resolve(rotationStatusObject());
            } catch (Exception e) {
                call.reject("Could not schedule: " + e.getMessage());
            }
        });
    }

    @PluginMethod
    public void cancelRotation(PluginCall call) {
        WorkManager.getInstance(getContext()).cancelUniqueWork(WORK_NAME);
        prefs().edit().putBoolean(KEY_ROTATION_ENABLED, false).apply();
        call.resolve();
    }

    @PluginMethod
    public void getRotationStatus(PluginCall call) {
        call.resolve(rotationStatusObject());
    }

    private JSObject rotationStatusObject() {
        JSObject ret = new JSObject();
        boolean enabled = prefs().getBoolean(KEY_ROTATION_ENABLED, false);
        ret.put("enabled", enabled);
        ret.put("target", prefs().getString(KEY_ROTATION_TARGET, "lock"));
        long last = prefs().getLong(KEY_LAST_APPLIED_AT, 0L);
        ret.put("lastAppliedAt", last);
        int total = 0;
        int remaining = 0;
        long nextAt = 0;
        long lastSlotAt = 0;
        try {
            File file = new File(getContext().getFilesDir(), SCHEDULE_FILE);
            if (file.exists()) {
                byte[] data = new byte[(int) file.length()];
                try (java.io.FileInputStream in = new java.io.FileInputStream(file)) {
                    in.read(data);
                }
                JSONArray slots = new JSONObject(new String(data, "UTF-8")).getJSONArray("slots");
                total = slots.length();
                long now = System.currentTimeMillis();
                for (int i = 0; i < slots.length(); i++) {
                    long at = slots.getJSONObject(i).getLong("at");
                    lastSlotAt = Math.max(lastSlotAt, at);
                    if (at > now) {
                        remaining++;
                        if (nextAt == 0 || at < nextAt) nextAt = at;
                    }
                }
            }
        } catch (Exception ignored) {
            // status is best effort
        }
        ret.put("total", total);
        ret.put("remaining", remaining);
        ret.put("nextAt", nextAt);
        ret.put("lastSlotAt", lastSlotAt);
        return ret;
    }

    @PluginMethod
    public void cleanupCards(PluginCall call) {
        final JSArray keep = call.getArray("keep");
        io.execute(() -> {
            try {
                java.util.HashSet<String> keepSet = new java.util.HashSet<>();
                if (keep != null) {
                    for (int i = 0; i < keep.length(); i++) keepSet.add(keep.getString(i));
                }
                File[] files = cardsDir().listFiles();
                int removed = 0;
                if (files != null) {
                    for (File f : files) {
                        if (!keepSet.contains(f.getAbsolutePath()) && f.delete()) removed++;
                    }
                }
                JSObject ret = new JSObject();
                ret.put("removed", removed);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    @PluginMethod
    public void wipeAll(PluginCall call) {
        io.execute(() -> {
            try {
                WorkManager.getInstance(getContext()).cancelUniqueWork(WORK_NAME);
                File[] cards = cardsDir().listFiles();
                if (cards != null) for (File f : cards) f.delete();
                File[] originals = originalDir().listFiles();
                if (originals != null) for (File f : originals) f.delete();
                new File(getContext().getFilesDir(), SCHEDULE_FILE).delete();
                prefs().edit().clear().apply();
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }

    // ------------------------------------------------------------------ misc

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open battery settings");
        }
    }

    @PluginMethod
    public void selftestReport(PluginCall call) {
        final String text = call.getString("text", "");
        io.execute(() -> {
            try (FileOutputStream fos = new FileOutputStream(new File(getContext().getFilesDir(), "selftest.txt"))) {
                fos.write(text.getBytes("UTF-8"));
                call.resolve();
            } catch (Exception e) {
                call.reject(e.getMessage());
            }
        });
    }
}
