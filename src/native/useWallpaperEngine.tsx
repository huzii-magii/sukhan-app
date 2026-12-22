import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ApplyTarget,
  AppSettings,
  CustomStyleConfig,
  SukhanEntry,
  WallpaperItem,
} from '../types/sukhan';
import {StageJob, StageRect, WallpaperStage} from '../components/WallpaperStage';
import {blobToDataUrl, downscaleImage} from '../utils/blobStore';
import {coverageHours, describeInterval, planIntervalMin, planSchedule} from '../utils/rotation';
import {
  isNativeApp,
  nativeFileUrl,
  NativeInfo,
  RotationStatus,
  SukhanWallpaper,
} from './sukhan';

const SIGNATURE_KEY = 'sukhan:queue-signature';
const STAGE_TIMEOUT_MS = 12_000;

interface EngineParams {
  entries: SukhanEntry[];
  currentEntry: SukhanEntry;
  selectedWallpaper: WallpaperItem;
  styleConfig: CustomStyleConfig;
  settings: AppSettings;
  accentHex: string;
  accentVars: React.CSSProperties;
  autoTextColor: '#F8FAFC' | '#0E1116';
  setWallpapers: React.Dispatch<React.SetStateAction<WallpaperItem[]>>;
  selectWallpaper: (id: string) => void;
  patchSettings: (patch: Partial<AppSettings>) => void;
  showToast: (message: string) => void;
}

export type OriginalBackupState = 'unknown' | 'saved' | 'missing';

function errorText(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as {message: unknown}).message);
  }
  return String(error);
}

function hashString(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

function readSignature(): string {
  try {
    return window.localStorage.getItem(SIGNATURE_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeSignature(value: string): void {
  try {
    window.localStorage.setItem(SIGNATURE_KEY, value);
  } catch {
    // Not saving the signature only means the queue may show as out of date.
  }
}

const ORIGINAL_PATHS_KEY = 'sukhan:original-paths';

/** Last known places of the saved wallpaper copies, so the gallery is right from the first frame. */
export function cachedOriginalItems(): WallpaperItem[] {
  try {
    const raw = window.localStorage.getItem(ORIGINAL_PATHS_KEY);
    if (!raw) return [];
    const paths = JSON.parse(raw) as {home?: string | null; lock?: string | null};
    const items: WallpaperItem[] = [];
    if (paths.lock) items.push(makeOriginalItem('lock', paths.lock));
    if (paths.home) items.push(makeOriginalItem('home', paths.home));
    return items;
  } catch {
    return [];
  }
}

function makeOriginalItem(kind: 'home' | 'lock', path: string): WallpaperItem {
  return {
    id: `original-${kind}`,
    name: kind === 'lock' ? 'My lock screen wallpaper' : 'My home wallpaper',
    category: 'My Wallpapers',
    backgroundCss: '#0E1116',
    imageUrl: nativeFileUrl(path),
    origin: kind === 'lock' ? 'original-lock' : 'original-home',
    dim: 12,
    blur: 0,
    autoContrast: true,
    posX: 50,
    posY: 50,
  };
}

export function useWallpaperEngine(params: EngineParams) {
  const {
    entries,
    currentEntry,
    selectedWallpaper,
    styleConfig,
    settings,
    accentHex,
    accentVars,
    autoTextColor,
    setWallpapers,
    selectWallpaper,
    patchSettings,
    showToast,
  } = params;

  const [nativeInfo, setNativeInfo] = useState<NativeInfo | null>(null);
  const [rotationStatus, setRotationStatus] = useState<RotationStatus | null>(null);
  const [originalState, setOriginalState] = useState<OriginalBackupState>('unknown');
  const [busy, setBusy] = useState(false);
  const [stageJob, setStageJob] = useState<StageJob | null>(null);
  const [preparedSignature, setPreparedSignature] = useState<string>(readSignature());

  const busyRef = useRef(false);
  const stageIdRef = useRef(0);
  const stageWaiters = useRef(new Map<number, (rect: StageRect) => void>());
  const lastErrorRef = useRef<string | null>(null);

  const autoOn = settings.rotationMode === 'always';

  // ---------------------------------------------------------------- start up

  const syncOriginals = useCallback(
    (info: NativeInfo) => {
      try {
        window.localStorage.setItem(
          ORIGINAL_PATHS_KEY,
          JSON.stringify({home: info.originalHomePath, lock: info.originalLockPath}),
        );
      } catch {
        // The gallery then fills in a moment later instead.
      }
      const items: WallpaperItem[] = [];
      if (info.originalLockPath) items.push(makeOriginalItem('lock', info.originalLockPath));
      if (info.originalHomePath) items.push(makeOriginalItem('home', info.originalHomePath));
      setOriginalState(items.length > 0 ? 'saved' : 'missing');
      setWallpapers((prev) => [...items, ...prev.filter((wp) => !wp.origin)]);
      return items;
    },
    [setWallpapers],
  );

  const refreshStatus = useCallback(async () => {
    if (!isNativeApp) return;
    try {
      setRotationStatus(await SukhanWallpaper.getRotationStatus());
    } catch {
      // The status line just stays as it was.
    }
  }, []);

  useEffect(() => {
    if (!isNativeApp) return;
    let cancelled = false;
    (async () => {
      try {
        const info = await SukhanWallpaper.getInfo();
        if (cancelled) return;
        setNativeInfo(info);
        syncOriginals(info);
        await refreshStatus();
      } catch {
        // Without the native part the app behaves like the web version.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshStatus, syncOriginals]);

  // ---------------------------------------------------------------- stage

  const screenCss = useMemo(() => {
    if (!nativeInfo) return {width: 412, height: 915};
    return {
      width: nativeInfo.screenWidthPx / nativeInfo.density,
      height: nativeInfo.screenHeightPx / nativeInfo.density,
    };
  }, [nativeInfo]);

  const handleStageReady = useCallback((jobId: number, rect: StageRect) => {
    const waiter = stageWaiters.current.get(jobId);
    stageWaiters.current.delete(jobId);
    waiter?.(rect);
  }, []);

  /** Shows the stage, lets the work take as many pictures as it needs, then hides the stage. */
  const runStage = useCallback(
    async <T,>(
      work: (capture: (entry: SukhanEntry, name: string) => Promise<string>) => Promise<T>,
    ): Promise<T> => {
      try {
        return await work(async (entry, name) => {
          const id = (stageIdRef.current += 1);
          const rect = await new Promise<StageRect>((resolve, reject) => {
            const timer = window.setTimeout(() => {
              stageWaiters.current.delete(id);
              reject(new Error('The card did not finish drawing. Please try again.'));
            }, STAGE_TIMEOUT_MS);
            stageWaiters.current.set(id, (box) => {
              window.clearTimeout(timer);
              resolve(box);
            });
            setStageJob({id, entry, wallpaper: selectedWallpaper});
          });
          const shot = await SukhanWallpaper.captureStage({...rect, name});
          return shot.path;
        });
      } finally {
        setStageJob(null);
      }
    },
    [selectedWallpaper],
  );

  // ---------------------------------------------------------------- queue

  const signature = useMemo(() => {
    const deck = entries.filter((entry) => entry.enabled);
    return hashString(
      JSON.stringify({
        style: styleConfig,
        wallpaper: [
          selectedWallpaper.id,
          selectedWallpaper.dim,
          selectedWallpaper.blur,
          selectedWallpaper.autoContrast,
          selectedWallpaper.posX,
          selectedWallpaper.posY,
        ],
        deck: deck.map((entry) => [entry.id, entry.frequencyPerDay, Boolean(entry.pinned)]),
        s: [
          settings.applyTarget,
          settings.changeEveryMin,
          settings.lockPosition,
          settings.contentLayout,
          settings.autoContrast,
          settings.contrastStrength,
          settings.highContrast,
          settings.globalUrduScale,
          settings.globalEnglishScale,
          settings.minRepeatGapHours,
          settings.smartRotation,
          settings.shuffleRotation,
        ],
      }),
    );
  }, [entries, styleConfig, selectedWallpaper, settings]);

  const queueStale = autoOn && Boolean(rotationStatus?.enabled) && preparedSignature !== signature;

  const plan = useMemo(() => {
    const deck = entries.filter((entry) => entry.enabled);
    const intervalMin = planIntervalMin(deck, settings);
    const slots = planSchedule({
      deck,
      settings,
      now: Date.now(),
      firstEntryId: currentEntry.id,
    });
    const uniqueCards = new Set(slots.map((slot) => slot.entryId)).size;
    return {
      intervalMin,
      intervalLabel: describeInterval(intervalMin),
      uniqueCards,
      coverageHours: coverageHours(slots, intervalMin),
      slotCount: slots.length,
      pinned: slots.length === 1 && deck.some((entry) => entry.pinned),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, settings, currentEntry.id]);

  const buildQueue = useCallback(
    async (options: {firstApplied: boolean; firstPath?: string}) => {
      const deck = entries.filter((entry) => entry.enabled);
      if (deck.length === 0) throw new Error('Switch on at least one card in Mood Studio first.');
      const slots = planSchedule({deck, settings, now: Date.now(), firstEntryId: currentEntry.id});
      const byId = new Map(entries.map((entry) => [entry.id, entry]));
      const pathById = new Map<string, string>();
      if (options.firstApplied && options.firstPath) pathById.set(currentEntry.id, options.firstPath);

      const missing = Array.from(new Set(slots.map((slot) => slot.entryId))).filter(
        (id) => !pathById.has(id),
      );
      if (missing.length > 0) {
        await runStage(async (capture) => {
          for (const id of missing) {
            const entry = byId.get(id);
            if (!entry) continue;
            pathById.set(id, await capture(entry, `card-${id}`));
          }
        });
      }

      const payload = slots.flatMap((slot) => {
        const path = pathById.get(slot.entryId);
        return path ? [{at: slot.at, path, entryId: slot.entryId}] : [];
      });
      if (payload.length === 0) throw new Error('No cards could be prepared.');

      let firstApplied = options.firstApplied;
      if (!firstApplied) {
        await SukhanWallpaper.applyWallpaper({path: payload[0].path, target: settings.applyTarget});
        firstApplied = true;
      }
      const status = await SukhanWallpaper.scheduleRotation({
        target: settings.applyTarget,
        slots: payload,
        firstApplied,
      });
      await SukhanWallpaper.cleanupCards({keep: Array.from(new Set(payload.map((p) => p.path)))});
      writeSignature(signature);
      setPreparedSignature(signature);
      setRotationStatus(status);
      return payload.length;
    },
    [currentEntry.id, entries, runStage, settings, signature],
  );

  // ---------------------------------------------------------------- public actions

  const guard = useCallback(
    async (work: () => Promise<boolean>): Promise<boolean> => {
      if (!isNativeApp) {
        showToast('Setting the wallpaper works in the Android app');
        return false;
      }
      if (!nativeInfo) {
        showToast('Still starting up. Try again in a moment.');
        return false;
      }
      if (!nativeInfo.wallpaperSupported || !nativeInfo.setAllowed) {
        showToast('This phone does not let apps change the wallpaper');
        return false;
      }
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      lastErrorRef.current = null;
      try {
        return await work();
      } catch (error) {
        lastErrorRef.current = errorText(error);
        showToast(lastErrorRef.current);
        return false;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [nativeInfo, showToast],
  );

  const keepOriginalSafe = useCallback(async () => {
    try {
      await SukhanWallpaper.backupOriginal();
    } catch {
      // Not being able to copy the current wallpaper does not stop the apply.
    }
    const info = await SukhanWallpaper.getInfo();
    setNativeInfo(info);
    syncOriginals(info);
  }, [syncOriginals]);

  const applyNow = useCallback(
    (target: ApplyTarget) =>
      guard(async () => {
        await keepOriginalSafe();
        const path = await runStage((capture) => capture(currentEntry, 'now'));
        await SukhanWallpaper.applyWallpaper({path, target});
        patchSettings({applyTarget: target});
        const where = target === 'home' ? 'Home screen' : target === 'lock' ? 'Lock screen' : 'Home & Lock screen';
        if (autoOn) {
          await buildQueue({firstApplied: true, firstPath: path});
          showToast(`Applied to ${where}. Auto-change queue refreshed`);
        } else {
          showToast(`Applied to ${where}`);
        }
        return true;
      }),
    [autoOn, buildQueue, currentEntry, guard, keepOriginalSafe, patchSettings, runStage, showToast],
  );

  const enableAutoChange = useCallback(
    () =>
      guard(async () => {
        await keepOriginalSafe();
        patchSettings({rotationMode: 'always', refreshLockAutomatically: true});
        const count = await buildQueue({firstApplied: false});
        showToast(`Auto-change is on. ${count} cards queued`);
        return true;
      }),
    [buildQueue, guard, keepOriginalSafe, patchSettings, showToast],
  );

  const refreshQueue = useCallback(
    () =>
      guard(async () => {
        const count = await buildQueue({firstApplied: false});
        showToast(`Queue refreshed. ${count} cards ready`);
        return true;
      }),
    [buildQueue, guard, showToast],
  );

  const disableAutoChange = useCallback(
    async (silent = false) => {
      patchSettings({rotationMode: 'active-only', refreshLockAutomatically: false});
      if (!isNativeApp) return;
      try {
        await SukhanWallpaper.cancelRotation();
        await refreshStatus();
        if (!silent) showToast('Auto-change is off. Your wallpaper stays as it is');
      } catch (error) {
        showToast(errorText(error));
      }
    },
    [patchSettings, refreshStatus, showToast],
  );

  const restoreOriginal = useCallback(
    async (target: ApplyTarget): Promise<'restored' | 'missing' | 'failed'> => {
      if (!isNativeApp) return 'failed';
      try {
        const result = await SukhanWallpaper.restoreOriginal({target});
        if (!result.restored) return 'missing';
        await disableAutoChange(true);
        showToast('Your original wallpaper is back. Auto-change is off');
        return 'restored';
      } catch (error) {
        showToast(errorText(error));
        return 'failed';
      }
    },
    [disableAutoChange, showToast],
  );

  const resetToDefault = useCallback(
    async (target: ApplyTarget) => {
      if (!isNativeApp) return;
      try {
        await SukhanWallpaper.resetToDefault({target});
        await disableAutoChange(true);
        showToast('Wallpaper reset to the phone default. Auto-change is off');
      } catch (error) {
        showToast(errorText(error));
      }
    },
    [disableAutoChange, showToast],
  );

  /** Uses the phone's own wallpaper as the card background. Returns false if the user must pick a photo. */
  const useCurrentWallpaper = useCallback(async (): Promise<boolean> => {
    if (!isNativeApp) return false;
    try {
      await SukhanWallpaper.backupOriginal();
    } catch {
      // Falls through to the photo picker below.
    }
    const info = await SukhanWallpaper.getInfo();
    setNativeInfo(info);
    const items = syncOriginals(info);
    if (items.length > 0) {
      selectWallpaper(items[0].id);
      showToast('Using your current wallpaper as the background');
      return true;
    }
    return false;
  }, [selectWallpaper, showToast, syncOriginals]);

  const saveOriginalFromPhoto = useCallback(
    async (file: File) => {
      if (!isNativeApp) return;
      try {
        const small = await downscaleImage(file, 2400, 0.92);
        const dataUrl = await blobToDataUrl(small);
        await SukhanWallpaper.saveOriginalImage({dataUrl, which: 'both'});
        const info = await SukhanWallpaper.getInfo();
        setNativeInfo(info);
        const items = syncOriginals(info);
        if (items.length > 0) selectWallpaper(items[0].id);
        showToast('Saved. Sukhan can now restore this wallpaper');
      } catch (error) {
        showToast(errorText(error));
      }
    },
    [selectWallpaper, showToast, syncOriginals],
  );

  const openBatterySettings = useCallback(async () => {
    try {
      await SukhanWallpaper.openBatterySettings();
    } catch (error) {
      showToast(errorText(error));
    }
  }, [showToast]);

  const wipeNative = useCallback(async () => {
    if (!isNativeApp) return;
    try {
      await SukhanWallpaper.wipeAll();
      writeSignature('');
      try {
        window.localStorage.removeItem(ORIGINAL_PATHS_KEY);
      } catch {
        // Nothing to remove.
      }
      setPreparedSignature('');
      setOriginalState('missing');
      setWallpapers((prev) => prev.filter((wp) => !wp.origin));
      await refreshStatus();
    } catch {
      // Local files may already be gone.
    }
  }, [refreshStatus, setWallpapers]);

  // ---------------------------------------------------------------- self test (adb only)

  const selftestRan = useRef(false);
  const latest = useRef({applyNow, enableAutoChange});
  latest.current = {applyNow, enableAutoChange};
  useEffect(() => {
    if (!nativeInfo?.selftest || selftestRan.current) return;
    selftestRan.current = true;
    (async () => {
      const lines: string[] = [];
      try {
        await new Promise((resolve) => window.setTimeout(resolve, 2500));
        const applied = await latest.current.applyNow('both');
        lines.push(`apply=${applied}${lastErrorRef.current ? ` error=${lastErrorRef.current}` : ''}`);
        const enabled = await latest.current.enableAutoChange();
        lines.push(`autochange=${enabled}${lastErrorRef.current ? ` error=${lastErrorRef.current}` : ''}`);
        lines.push(`status=${JSON.stringify(await SukhanWallpaper.getRotationStatus())}`);
        lines.push(`info=${JSON.stringify(await SukhanWallpaper.getInfo())}`);
        await SukhanWallpaper.selftestReport({text: `${applied && enabled ? 'OK' : 'FAIL'}\n${lines.join('\n')}`});
      } catch (error) {
        await SukhanWallpaper.selftestReport({text: `FAIL\n${lines.join('\n')}\n${errorText(error)}`});
      }
    })();
  }, [nativeInfo]);

  // ---------------------------------------------------------------- stage element

  const stage = (
    <WallpaperStage
      job={stageJob}
      screenWidth={screenCss.width}
      screenHeight={screenCss.height}
      styleConfig={styleConfig}
      settings={settings}
      accentHex={accentHex}
      autoTextColor={autoTextColor}
      position={settings.lockPosition}
      cssVars={accentVars}
      onReady={handleStageReady}
    />
  );

  return {
    available: isNativeApp,
    nativeInfo,
    rotationStatus,
    originalState,
    busy,
    autoOn,
    queueStale,
    plan,
    stage,
    applyNow,
    enableAutoChange,
    refreshQueue,
    disableAutoChange,
    restoreOriginal,
    resetToDefault,
    useCurrentWallpaper,
    saveOriginalFromPhoto,
    openBatterySettings,
    wipeNative,
    refreshStatus,
  };
}
