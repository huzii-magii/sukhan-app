package app.sukhan.mobile;

import android.content.Context;
import android.content.SharedPreferences;
import androidx.annotation.NonNull;
import androidx.work.Worker;
import androidx.work.WorkerParameters;
import java.io.File;
import java.io.FileInputStream;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Runs about every 15 minutes. It finds the newest card whose time has come and sets it
 * as the wallpaper. It never needs the internet and never opens the app.
 */
public class RotationWorker extends Worker {

    public RotationWorker(@NonNull Context context, @NonNull WorkerParameters params) {
        super(context, params);
    }

    @NonNull
    @Override
    public Result doWork() {
        Context ctx = getApplicationContext();
        SharedPreferences prefs = ctx.getSharedPreferences(SukhanWallpaperPlugin.PREFS, Context.MODE_PRIVATE);
        if (!prefs.getBoolean(SukhanWallpaperPlugin.KEY_ROTATION_ENABLED, false)) {
            return Result.success();
        }
        try {
            File file = new File(ctx.getFilesDir(), SukhanWallpaperPlugin.SCHEDULE_FILE);
            if (!file.exists()) return Result.success();
            byte[] data = new byte[(int) file.length()];
            try (FileInputStream in = new FileInputStream(file)) {
                in.read(data);
            }
            JSONObject root = new JSONObject(new String(data, "UTF-8"));
            String target = root.optString("target", "lock");
            JSONArray slots = root.getJSONArray("slots");
            long now = System.currentTimeMillis();
            long lastApplied = prefs.getLong(SukhanWallpaperPlugin.KEY_LAST_APPLIED_AT, 0L);

            long bestAt = 0;
            String bestPath = null;
            for (int i = 0; i < slots.length(); i++) {
                JSONObject slot = slots.getJSONObject(i);
                long at = slot.getLong("at");
                if (at <= now && at > lastApplied && at >= bestAt) {
                    bestAt = at;
                    bestPath = slot.getString("path");
                }
            }
            if (bestPath == null) return Result.success();
            if (!new File(bestPath).exists()) return Result.success();

            SukhanWallpaperPlugin.applyFile(ctx, bestPath, target);
            prefs.edit().putLong(SukhanWallpaperPlugin.KEY_LAST_APPLIED_AT, bestAt).apply();
            return Result.success();
        } catch (SecurityException e) {
            return Result.failure();
        } catch (Exception e) {
            return Result.retry();
        }
    }
}
