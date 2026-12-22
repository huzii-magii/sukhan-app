import {
  CollectionItem,
  CustomStyleConfig,
  SukhanEntry,
  TemplateStyle,
  WallpaperItem,
  AppSettings,
} from '../types/sukhan';

const KEY = 'sukhan:state:v1';

type EntryOverride = Pick<
  SukhanEntry,
  'enabled' | 'pinned' | 'durationSec' | 'customDuration' | 'frequencyPerDay' | 'customFrequency'
>;

type WallpaperTuning = Pick<WallpaperItem, 'dim' | 'blur' | 'autoContrast' | 'posX' | 'posY'>;

/** Everything the user changed. Built-in words are not copied, so new words in an update still appear. */
export interface SavedState {
  version: 1;
  entryOrder: string[];
  entryOverrides: Record<string, EntryOverride>;
  extraEntries: SukhanEntry[];
  activeEntryId?: string;
  collections: CollectionItem[];
  completedLessonIds: string[];
  reviewQueueIds: string[];
  streakDays: number;
  myStyles: TemplateStyle[];
  selectedStyleId: string;
  customConfig: CustomStyleConfig;
  wallpaperTuning: Record<string, WallpaperTuning>;
  userWallpapers: Omit<WallpaperItem, 'imageUrl'>[];
  downloadedPackIds: string[];
  selectedWallpaperId: string;
  settings: AppSettings;
  appliedTargetLabel: string;
}

export function loadSavedState(): SavedState | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedState;
    return parsed && parsed.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSavedState(state: SavedState): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked. The app keeps working, it just will not remember.
  }
}

export function clearSavedState(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

export function snapshotEntries(
  entries: SukhanEntry[],
  baseIds: Set<string>,
): Pick<SavedState, 'entryOrder' | 'entryOverrides' | 'extraEntries'> {
  const entryOverrides: Record<string, EntryOverride> = {};
  const extraEntries: SukhanEntry[] = [];
  for (const entry of entries) {
    if (baseIds.has(entry.id)) {
      entryOverrides[entry.id] = {
        enabled: entry.enabled,
        pinned: entry.pinned,
        durationSec: entry.durationSec,
        customDuration: entry.customDuration,
        frequencyPerDay: entry.frequencyPerDay,
        customFrequency: entry.customFrequency,
      };
    } else {
      extraEntries.push(entry);
    }
  }
  return {entryOrder: entries.map((entry) => entry.id), entryOverrides, extraEntries};
}

/** Puts saved changes back on top of the built-in words. */
export function restoreEntries(base: SukhanEntry[], saved: SavedState): SukhanEntry[] {
  const merged = new Map<string, SukhanEntry>();
  for (const entry of base) {
    const override = saved.entryOverrides[entry.id];
    merged.set(entry.id, override ? {...entry, ...override} : entry);
  }
  for (const extra of saved.extraEntries) merged.set(extra.id, extra);

  const ordered: SukhanEntry[] = [];
  for (const id of saved.entryOrder) {
    const entry = merged.get(id);
    if (entry) {
      ordered.push(entry);
      merged.delete(id);
    }
  }
  // Words added by an app update go to the end.
  merged.forEach((entry) => ordered.push(entry));
  return ordered;
}

export function snapshotWallpapers(
  wallpapers: WallpaperItem[],
): Pick<SavedState, 'wallpaperTuning' | 'userWallpapers'> {
  const wallpaperTuning: Record<string, WallpaperTuning> = {};
  const userWallpapers: Omit<WallpaperItem, 'imageUrl'>[] = [];
  for (const wp of wallpapers) {
    if (wp.origin) continue; // rebuilt from the saved copy on the phone
    wallpaperTuning[wp.id] = {
      dim: wp.dim,
      blur: wp.blur,
      autoContrast: wp.autoContrast,
      posX: wp.posX,
      posY: wp.posY,
    };
    if (wp.isUserUploaded) {
      const {imageUrl: _imageUrl, ...rest} = wp;
      userWallpapers.push(rest);
    }
  }
  return {wallpaperTuning, userWallpapers};
}
