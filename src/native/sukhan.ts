import {Capacitor, registerPlugin} from '@capacitor/core';

export type WallpaperTarget = 'home' | 'lock' | 'both';

export interface NativeInfo {
  sdk: number;
  screenWidthPx: number;
  screenHeightPx: number;
  density: number;
  wallpaperSupported: boolean;
  setAllowed: boolean;
  liveWallpaperActive: boolean;
  originalHomePath: string | null;
  originalLockPath: string | null;
  selftest: boolean;
}

export interface RotationSlotPayload {
  at: number;
  path: string;
  entryId: string;
}

export interface RotationStatus {
  enabled: boolean;
  target: WallpaperTarget;
  lastAppliedAt: number;
  total: number;
  remaining: number;
  nextAt: number;
  lastSlotAt: number;
}

export type BackupStatus = 'saved' | 'already' | 'blocked' | 'live' | 'error';

interface SukhanWallpaperPlugin {
  getInfo(): Promise<NativeInfo>;
  captureStage(options: {
    x: number;
    y: number;
    width: number;
    height: number;
    name: string;
  }): Promise<{path: string; width: number; height: number}>;
  applyWallpaper(options: {path: string; target: WallpaperTarget}): Promise<void>;
  backupOriginal(): Promise<{status: BackupStatus; home?: boolean; lock?: boolean}>;
  saveOriginalImage(options: {
    dataUrl: string;
    which: WallpaperTarget;
  }): Promise<{homePath: string; lockPath: string}>;
  restoreOriginal(options: {target: WallpaperTarget}): Promise<{restored: boolean}>;
  resetToDefault(options: {target: WallpaperTarget}): Promise<void>;
  scheduleRotation(options: {
    target: WallpaperTarget;
    slots: RotationSlotPayload[];
    firstApplied: boolean;
  }): Promise<RotationStatus>;
  cancelRotation(): Promise<void>;
  getRotationStatus(): Promise<RotationStatus>;
  cleanupCards(options: {keep: string[]}): Promise<{removed: number}>;
  wipeAll(): Promise<void>;
  openBatterySettings(): Promise<void>;
  selftestReport(options: {text: string}): Promise<void>;
}

/** True only inside the installed Android app. In a browser the wallpaper features are off. */
export const isNativeApp = Capacitor.getPlatform() === 'android';

export const SukhanWallpaper = registerPlugin<SukhanWallpaperPlugin>('SukhanWallpaper');

/** Turns a file path saved by the native side into a URL the page can show. */
export function nativeFileUrl(path: string, bust = true): string {
  const url = Capacitor.convertFileSrc(`file://${path}`);
  return bust ? `${url}?v=${Date.now()}` : url;
}
