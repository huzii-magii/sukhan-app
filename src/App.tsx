import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Home as HomeIcon,
  ImageDown,
  Layers,
  Lock,
  Minus,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sliders,
  Sun,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { App as CapApp } from '@capacitor/app';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { VOCAB_ENTRIES } from './data/vocabData';
import { QUOTE_ENTRIES } from './data/quotesData';
import { IDIOM_ENTRIES } from './data/idiomsData';
import { LESSONS_DATA } from './data/lessonsData';
import { SLANG_DATA } from './data/slangData';
import {
  SLANG_ROTATION_ENTRIES,
  STARTER_COLLECTIONS,
  slangToSukhanEntry,
} from './data/collectionsData';
import { BASE_CUSTOM_CONFIG, TEMPLATE_STYLES } from './data/stylesData';
import {
  ACCENT_THEMES,
  BUILTIN_WALLPAPERS,
  DEFAULT_SETTINGS,
  DOWNLOADABLE_PACKS,
} from './data/wallpapersData';
import {
  ApplyTarget,
  AppSettings,
  CollectionItem,
  CustomStyleConfig,
  LessonItem,
  LockPosition,
  SlangEntry,
  SukhanEntry,
  TabId,
  TemplateStyle,
  WallpaperItem,
  WallpaperPack,
} from './types/sukhan';
import { ReadabilityReport, analyzeWallpaperReadability } from './utils/contrastAnalysis';
import { BottomNav } from './components/BottomNav';
import { BottomSheet } from './components/BottomSheet';
import { HomeTab } from './components/HomeTab';
import { LearnTab } from './components/LearnTab';
import { MoodStudioTab } from './components/MoodStudioTab';
import { DesignTab } from './components/DesignTab';
import { SettingsTab } from './components/SettingsTab';
import { OnboardingFlow } from './components/OnboardingFlow';
import { LegalDocKind, LegalDocsSheet } from './components/LegalDocsSheet';
import { WallpaperEngineSection } from './components/WallpaperEngineSection';
import { cachedOriginalItems, useWallpaperEngine } from './native/useWallpaperEngine';
import { isNativeApp } from './native/sukhan';
import {
  SavedState,
  clearSavedState,
  loadSavedState,
  restoreEntries,
  snapshotEntries,
  snapshotWallpapers,
  writeSavedState,
} from './utils/persist';
import { clearImages, deleteImage, downscaleImage, getImage, putImage } from './utils/blobStore';

const ALL_INITIAL_ENTRIES: SukhanEntry[] = [
  ...VOCAB_ENTRIES,
  ...QUOTE_ENTRIES,
  ...IDIOM_ENTRIES,
  ...SLANG_ROTATION_ENTRIES,
];

const BASE_ENTRY_IDS = new Set(ALL_INITIAL_ENTRIES.map((e) => e.id));
const SAVED: SavedState | null = loadSavedState();

function buildWallpapers(saved: SavedState | null): WallpaperItem[] {
  const tuning = saved?.wallpaperTuning ?? {};
  const downloaded = new Set(saved?.downloadedPackIds ?? []);
  const packItems: WallpaperItem[] = DOWNLOADABLE_PACKS.filter((p) => downloaded.has(p.id)).flatMap(
    (p) =>
      p.wallpapers.map((w) => ({
        ...w,
        dim: 20,
        blur: 0,
        autoContrast: true,
        posX: 50,
        posY: 50,
      }))
  );
  const mine: WallpaperItem[] = (saved?.userWallpapers ?? []).map((w) => ({ ...w }));
  const originals = isNativeApp ? cachedOriginalItems() : [];
  return [...originals, ...mine, ...packItems, ...BUILTIN_WALLPAPERS].map((w) =>
    tuning[w.id] ? { ...w, ...tuning[w.id] } : w
  );
}

type ActiveSheet =
  | null
  | { type: 'apply' }
  | { type: 'prepare-rotation' }
  | { type: 'pick-original' }
  | { type: 'restore-missing' }
  | { type: 'timing' }
  | { type: 'download-packs' }
  | { type: 'update-content' }
  | { type: 'confirm-delete'; targetKind: 'wallpaper' | 'style'; id: string; name: string };

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [designSubTab, setDesignSubTab] = useState<'styles' | 'wallpapers'>('styles');
  const [entries, setEntries] = useState<SukhanEntry[]>(() =>
    SAVED ? restoreEntries(ALL_INITIAL_ENTRIES, SAVED) : ALL_INITIAL_ENTRIES
  );
  const [activeEntryId, setActiveEntryId] = useState<string>(() => {
    const wanted = SAVED?.activeEntryId;
    return wanted && ALL_INITIAL_ENTRIES.concat(SAVED?.extraEntries ?? []).some((e) => e.id === wanted)
      ? wanted
      : ALL_INITIAL_ENTRIES[0].id;
  });

  // Collections state
  const [collections, setCollections] = useState<CollectionItem[]>([
    ...(SAVED?.collections ?? []),
    ...STARTER_COLLECTIONS,
  ]);

  // Learn Tab local state
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(
    SAVED?.completedLessonIds ?? ['l1-01']
  );
  const [reviewQueueIds, setReviewQueueIds] = useState<string[]>(
    SAVED?.reviewQueueIds ?? ['l1-02', 'l2-01']
  );
  const [streakDays, setStreakDays] = useState<number>(SAVED?.streakDays ?? 3);

  // Styles state
  const [myStyles, setMyStyles] = useState<TemplateStyle[]>(SAVED?.myStyles ?? []);
  const [selectedStyleId, setSelectedStyleId] = useState<string>(
    SAVED?.selectedStyleId ?? 'c02-gold-border'
  );
  const [customConfig, setCustomConfig] = useState<CustomStyleConfig>(
    SAVED?.customConfig ??
      TEMPLATE_STYLES.find((t) => t.id === 'c02-gold-border')?.config ??
      BASE_CUSTOM_CONFIG
  );

  // Wallpapers & Packs state
  const [wallpapers, setWallpapers] = useState<WallpaperItem[]>(() => buildWallpapers(SAVED));
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<string>(() => {
    const all = buildWallpapers(SAVED);
    return all.some((w) => w.id === SAVED?.selectedWallpaperId)
      ? (SAVED?.selectedWallpaperId as string)
      : BUILTIN_WALLPAPERS[0].id;
  });
  const [packs, setPacks] = useState<WallpaperPack[]>(() =>
    DOWNLOADABLE_PACKS.map((p) => ({
      ...p,
      downloaded: (SAVED?.downloadedPackIds ?? []).includes(p.id),
    }))
  );

  // Settings & Applied Target state
  const [settings, setSettings] = useState<AppSettings>({ ...DEFAULT_SETTINGS, ...SAVED?.settings });
  const [appliedTargetLabel, setAppliedTargetLabel] = useState<string>(
    SAVED?.appliedTargetLabel ?? 'Not applied yet'
  );
  const pickOriginalInputRef = useRef<HTMLInputElement | null>(null);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);

  // Readability Report from Canvas sampler
  const [readabilityReport, setReadabilityReport] = useState<ReadabilityReport>({
    luminance: 0.04,
    contrastRatio: 13.5,
    readability: 'Good',
    recommendedTextColor: '#F8FAFC',
  });

  // Bottom sheets, legal sheets & download simulation
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [legalSheetKind, setLegalSheetKind] = useState<LegalDocKind>(null);
  const pendingUploadTriggerRef = useRef<(() => void) | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);
  const [packSkeletonLoading, setPackSkeletonLoading] = useState<boolean>(false);

  // Timing & Contrast Sheet draft state
  const [timingDraft, setTimingDraft] = useState({
    defaultFrequencyPerDay: DEFAULT_SETTINGS.defaultFrequencyPerDay,
    minRepeatGapHours: DEFAULT_SETTINGS.minRepeatGapHours,
    defaultDurationSec: DEFAULT_SETTINGS.defaultDurationSec,
    contrastStrength: DEFAULT_SETTINGS.contrastStrength,
  });

  // Toast feedback
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2400);
  }, []);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.themeMode === 'dark');
  }, [settings.themeMode]);

  const currentAccent = useMemo(
    () => ACCENT_THEMES.find((a) => a.id === settings.accentId) ?? ACCENT_THEMES[0],
    [settings.accentId]
  );

  const activeAccentHex =
    settings.themeMode === 'light' ? currentAccent.lightHex : currentAccent.hex;
  const activeAccentContrast =
    settings.themeMode === 'light' ? currentAccent.lightContrastHex : currentAccent.contrastHex;

  const activeDeck = useMemo(() => {
    const enabled = entries.filter((e) => e.enabled);
    const base = enabled.length > 0 ? enabled : entries.slice(0, 12);
    if (!settings.shuffleRotation) return base;
    return [...base].sort((a, b) => a.english.localeCompare(b.english));
  }, [entries, settings.shuffleRotation]);

  const currentEntry = useMemo(
    () => entries.find((e) => e.id === activeEntryId) ?? activeDeck[0],
    [entries, activeEntryId, activeDeck]
  );

  const selectedWallpaper = useMemo(
    () => wallpapers.find((w) => w.id === selectedWallpaperId) ?? wallpapers[0],
    [wallpapers, selectedWallpaperId]
  );

  const selectedStyleName = useMemo(() => {
    const found = [...myStyles, ...TEMPLATE_STYLES].find((t) => t.id === selectedStyleId);
    return found?.name ?? 'Custom Style';
  }, [myStyles, selectedStyleId]);

  // Run Canvas Readability Analyzer whenever wallpaper, card style, or contrast changes
  useEffect(() => {
    let cancelled = false;
    analyzeWallpaperReadability(
      selectedWallpaper,
      customConfig,
      settings.autoContrast,
      settings.contrastStrength
    ).then((report) => {
      if (!cancelled) {
        setReadabilityReport(report);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedWallpaper, customConfig, settings.autoContrast, settings.contrastStrength]);

  const handleFixReadability = useCallback(() => {
    setWallpapers((prev) =>
      prev.map((wp) =>
        wp.id === selectedWallpaper.id
          ? { ...wp, dim: Math.max(wp.dim, 35), autoContrast: true }
          : wp
      )
    );
    setCustomConfig((prev) => ({
      ...prev,
      bgOpacity: Math.max(prev.bgOpacity, 0.72),
      textColorMode: 'auto',
    }));
    setSettings((prev) => ({
      ...prev,
      autoContrast: true,
      contrastStrength: Math.max(prev.contrastStrength, 65),
    }));
    showToast('Readability boosted for this wallpaper');
  }, [selectedWallpaper.id, showToast]);

  const handleQuickTestWallpaper = useCallback(
    (preset: 'bright' | 'dark' | 'busy') => {
      const targetId =
        preset === 'bright'
          ? 'w-bright-pastel'
          : preset === 'busy'
          ? 'w-busy-pattern'
          : 'w-dark-obsidian';
      setSelectedWallpaperId(targetId);
      showToast(
        preset === 'bright'
          ? 'Testing bright pastel wallpaper'
          : preset === 'busy'
          ? 'Testing busy pattern wallpaper'
          : 'Switched to dark obsidian wallpaper'
      );
    },
    [showToast]
  );

  // ---- Remember everything between launches
  useEffect(() => {
    const handle = window.setTimeout(() => {
      writeSavedState({
        version: 1,
        ...snapshotEntries(entries, BASE_ENTRY_IDS),
        activeEntryId,
        collections: collections.filter((c) => !c.isStarter),
        completedLessonIds,
        reviewQueueIds,
        streakDays,
        myStyles,
        selectedStyleId,
        customConfig,
        ...snapshotWallpapers(wallpapers),
        downloadedPackIds: packs.filter((p) => p.downloaded).map((p) => p.id),
        selectedWallpaperId,
        settings,
        appliedTargetLabel,
      });
    }, 400);
    return () => window.clearTimeout(handle);
  }, [
    entries,
    activeEntryId,
    collections,
    completedLessonIds,
    reviewQueueIds,
    streakDays,
    myStyles,
    selectedStyleId,
    customConfig,
    wallpapers,
    packs,
    selectedWallpaperId,
    settings,
    appliedTargetLabel,
  ]);

  // Uploaded photos live in IndexedDB. Bring them back after a restart.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const pending = (SAVED?.userWallpapers ?? []).filter((w) => w.isUserUploaded);
      for (const wp of pending) {
        const blob = await getImage(wp.id);
        if (cancelled) return;
        if (blob) {
          const url = URL.createObjectURL(blob);
          setWallpapers((prev) => prev.map((w) => (w.id === wp.id ? { ...w, imageUrl: url } : w)));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const patchSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const accentVars = useMemo(
    () =>
      ({
        '--accent': activeAccentHex,
        '--accent-contrast': activeAccentContrast,
        '--accent-soft': currentAccent.soft,
        '--accent-border': currentAccent.border,
      }) as React.CSSProperties,
    [activeAccentHex, activeAccentContrast, currentAccent]
  );

  const engine = useWallpaperEngine({
    entries,
    currentEntry,
    selectedWallpaper,
    styleConfig: customConfig,
    settings,
    accentHex: activeAccentHex,
    accentVars,
    autoTextColor: readabilityReport.recommendedTextColor,
    setWallpapers,
    selectWallpaper: setSelectedWallpaperId,
    patchSettings,
    showToast,
  });

  // Turning auto-change on or off needs the native engine, so those changes go through here.
  const handleUpdateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      if (!isNativeApp) {
        patchSettings(patch);
        return;
      }
      const { rotationMode, refreshLockAutomatically, ...rest } = patch;
      const wantsOn = rotationMode === 'always' || refreshLockAutomatically === true;
      const wantsOff = rotationMode === 'active-only' || refreshLockAutomatically === false;
      if (Object.keys(rest).length > 0) patchSettings(rest);
      if (wantsOn && !engine.autoOn) {
        setActiveSheet({ type: 'prepare-rotation' });
      } else if (wantsOff && engine.autoOn) {
        void engine.disableAutoChange();
      }
    },
    [engine, patchSettings]
  );

  const handleUseCurrentWallpaper = async () => {
    setActiveSheet(null);
    const ok = await engine.useCurrentWallpaper();
    if (!ok) setActiveSheet({ type: 'pick-original' });
  };

  const handleRestoreOriginal = async () => {
    setActiveSheet(null);
    const result = await engine.restoreOriginal(settings.applyTarget);
    if (result === 'missing') setActiveSheet({ type: 'restore-missing' });
  };

  const handleApplyTarget = async (target: ApplyTarget, label: string) => {
    setActiveSheet(null);
    if (!isNativeApp) {
      showToast('Setting the wallpaper works in the Android app');
      return;
    }
    const ok = await engine.applyNow(target);
    if (ok) setAppliedTargetLabel(label);
  };

  // Android back button: close sheets first, then go Home, then leave the app.
  const backStateRef = useRef({ activeSheet, legalSheetKind, showOnboarding, activeTab });
  backStateRef.current = { activeSheet, legalSheetKind, showOnboarding, activeTab };
  useEffect(() => {
    if (!isNativeApp) return undefined;
    let remove: (() => void) | undefined;
    CapApp.addListener('backButton', () => {
      const state = backStateRef.current;
      if (state.legalSheetKind) setLegalSheetKind(null);
      else if (state.activeSheet) setActiveSheet(null);
      else if (state.showOnboarding) setShowOnboarding(false);
      else if (state.activeTab !== 'home') setActiveTab('home');
      else void CapApp.minimizeApp();
    }).then((handle) => {
      remove = () => void handle.remove();
    });
    return () => remove?.();
  }, []);

  const handleNext = useCallback(() => {
    if (currentEntry.pinned) {
      showToast('Card is pinned — unpin to advance');
      return;
    }
    const idx = activeDeck.findIndex((e) => e.id === currentEntry.id);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % activeDeck.length;
    setActiveEntryId(activeDeck[nextIdx].id);
  }, [activeDeck, currentEntry.id, currentEntry.pinned, showToast]);

  const handlePrev = useCallback(() => {
    if (currentEntry.pinned) {
      showToast('Card is pinned — unpin to switch');
      return;
    }
    const idx = activeDeck.findIndex((e) => e.id === currentEntry.id);
    const prevIdx = idx <= 0 ? activeDeck.length - 1 : idx - 1;
    setActiveEntryId(activeDeck[prevIdx].id);
  }, [activeDeck, currentEntry.id, currentEntry.pinned, showToast]);

  const handleTogglePin = (id: string) => {
    setEntries((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextPinned = !item.pinned;
        showToast(nextPinned ? 'Pinned to mirror' : 'Unpinned');
        return { ...item, pinned: nextPinned };
      })
    );
  };

  const handleToggleEntry = (id: string) => {
    setEntries((prev) => {
      const updated = prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      );
      const stillEnabled = updated.filter((e) => e.enabled);
      if (
        id === activeEntryId &&
        stillEnabled.length > 0 &&
        !updated.find((e) => e.id === id)?.enabled
      ) {
        setActiveEntryId(stillEnabled[0].id);
      }
      return updated;
    });
  };

  const handleChangeDuration = (id: string, durationSec: number, isCustom = false) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, durationSec, customDuration: isCustom } : item
      )
    );
  };

  const handleChangeFrequency = (id: string, frequencyPerDay: number, isCustom = false) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, frequencyPerDay, customFrequency: isCustom } : item
      )
    );
  };

  // Studio Custom Items CRUD
  const handleAddCustomItem = (
    item: Omit<SukhanEntry, 'id' | 'enabled' | 'pinned' | 'durationSec' | 'frequencyPerDay'>
  ) => {
    const created: SukhanEntry = {
      ...item,
      id: `custom-${Date.now()}`,
      durationSec: settings.defaultDurationSec,
      frequencyPerDay: settings.defaultFrequencyPerDay,
      enabled: true,
      pinned: false,
      isCustomUserItem: true,
    };
    setEntries((prev) => [created, ...prev]);
    setActiveEntryId(created.id);
    showToast('Added your custom item to rotation');
  };

  const handleEditCustomItem = (id: string, patch: Partial<SukhanEntry>) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...patch } : e)));
    showToast('Item updated');
  };

  const handleDeleteCustomItem = (id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    showToast('Custom item deleted');
  };

  // Studio Drag & Drop / Arrow Reordering
  const handleReorderEntry = (dragId: string, targetId: string) => {
    setEntries((prev) => {
      const fromIdx = prev.findIndex((e) => e.id === dragId);
      const toIdx = prev.findIndex((e) => e.id === targetId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
    setSettings((s) => ({ ...s, shuffleRotation: false }));
  };

  const handleMoveEntryDirection = (id: string, direction: 'up' | 'down') => {
    setEntries((prev) => {
      const enabledIds = prev.filter((e) => e.enabled).map((e) => e.id);
      const pos = enabledIds.indexOf(id);
      const swapPos = direction === 'up' ? pos - 1 : pos + 1;
      if (pos === -1 || swapPos < 0 || swapPos >= enabledIds.length) return prev;
      const targetId = enabledIds[swapPos];
      const fromIdx = prev.findIndex((e) => e.id === id);
      const toIdx = prev.findIndex((e) => e.id === targetId);
      const copy = [...prev];
      const temp = copy[fromIdx];
      copy[fromIdx] = copy[toIdx];
      copy[toIdx] = temp;
      return copy;
    });
    setSettings((s) => ({ ...s, shuffleRotation: false }));
  };

  // Collections
  const handleApplyCollection = (col: CollectionItem) => {
    setEntries((prev) =>
      prev.map((e) => ({
        ...e,
        enabled: col.entryIds.includes(e.id),
      }))
    );
    const first = col.entryIds.find((id) => entries.some((e) => e.id === id));
    if (first) setActiveEntryId(first);
    showToast(`Applied "${col.name}"`);
  };

  const handleSaveCollection = (name: string) => {
    const enabledIds = entries.filter((e) => e.enabled).map((e) => e.id);
    if (enabledIds.length === 0) return;
    const newCol: CollectionItem = {
      id: `col-user-${Date.now()}`,
      name,
      description: 'Saved from your active Mood Studio selection',
      entryIds: enabledIds,
      isStarter: false,
    };
    setCollections((prev) => [newCol, ...prev]);
    showToast(`Saved "${name}"`);
  };

  // Learn Tab handlers
  const handleCompleteLesson = (lessonId: string) => {
    setCompletedLessonIds((prev) => {
      if (prev.includes(lessonId)) return prev;
      setStreakDays((s) => s + 1);
      return [...prev, lessonId];
    });
  };

  const handleSelfRateLesson = (lessonId: string, rating: 'got-it' | 'almost' | 'again') => {
    if (rating === 'got-it') {
      setReviewQueueIds((prev) => prev.filter((id) => id !== lessonId));
      showToast('Marked as mastered');
    } else {
      setReviewQueueIds((prev) =>
        prev.includes(lessonId) ? [lessonId, ...prev.filter((i) => i !== lessonId)] : [lessonId, ...prev]
      );
      showToast('Added to Spaced Review queue');
    }
  };

  const handleAddLessonToRotation = (lesson: LessonItem) => {
    const rotId = `les-rot-${lesson.id}`;
    const existing = entries.find((e) => e.id === rotId);
    if (existing) {
      setEntries((prev) =>
        prev.map((e) => (e.id === rotId ? { ...e, enabled: true } : e))
      );
      showToast('Already in lock screen rotation');
      return;
    }
    const created: SukhanEntry = {
      id: rotId,
      type: 'vocabulary',
      urdu: lesson.urdu,
      romanized: lesson.romanized,
      english: lesson.english,
      exampleUrdu: lesson.usageUrdu,
      exampleEnglish: lesson.usageEnglish,
      note: lesson.tip,
      author: `Lesson L${lesson.level}`,
      mood: lesson.mood,
      durationSec: settings.defaultDurationSec,
      frequencyPerDay: settings.defaultFrequencyPerDay,
      enabled: true,
      pinned: false,
    };
    setEntries((prev) => [created, ...prev]);
    showToast('Added lesson to lock screen rotation');
  };

  const handleAddSlangToRotation = (slang: SlangEntry) => {
    const rotId = `entry-${slang.id}`;
    const existing = entries.find((e) => e.id === rotId);
    if (existing) {
      setEntries((prev) =>
        prev.map((e) => (e.id === rotId ? { ...e, enabled: true } : e))
      );
      return;
    }
    const created = slangToSukhanEntry(slang, 0);
    setEntries((prev) => [created, ...prev]);
  };

  // Styles & Wallpapers
  const handleSelectTemplate = (tpl: TemplateStyle) => {
    setSelectedStyleId(tpl.id);
    setCustomConfig({ ...tpl.config });
  };

  const handleUpdateConfig = (patch: Partial<CustomStyleConfig>) => {
    setCustomConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleResetStyle = () => {
    const base = TEMPLATE_STYLES.find((t) => t.id === selectedStyleId)?.config ?? BASE_CUSTOM_CONFIG;
    setCustomConfig({ ...base });
    showToast('Style reset to default');
  };

  const handleSaveMyStyle = (name: string) => {
    const newStyle: TemplateStyle = {
      id: `my-style-${Date.now()}`,
      name,
      category: 'card',
      subtitle: 'Saved custom style',
      accentColor: activeAccentHex,
      config: { ...customConfig },
      isUserSaved: true,
    };
    setMyStyles((prev) => [newStyle, ...prev]);
    setSelectedStyleId(newStyle.id);
    showToast('Style saved');
  };

  const handleUpdateWallpaper = (id: string, patch: Partial<WallpaperItem>) => {
    setWallpapers((prev) => prev.map((wp) => (wp.id === id ? { ...wp, ...patch } : wp)));
  };

  const handleUploadWallpapers = async (files: FileList) => {
    const picked = Array.from(files);
    const newItems: WallpaperItem[] = [];
    for (let i = 0; i < picked.length; i += 1) {
      const file = picked[i];
      const id = `upload-${Date.now()}-${i}`;
      const blob = await downscaleImage(file);
      await putImage(id, blob);
      newItems.push({
        id,
        name: file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || `Upload ${i + 1}`,
        category: 'My Wallpapers',
        backgroundCss: '#0E1116',
        imageUrl: URL.createObjectURL(blob),
        isUserUploaded: true,
        dim: 25,
        blur: 0,
        autoContrast: true,
        posX: 50,
        posY: 50,
      });
    }
    if (newItems.length > 0) {
      setWallpapers((prev) => [...newItems, ...prev]);
      setSelectedWallpaperId(newItems[0].id);
      showToast(`${newItems.length} wallpaper${newItems.length > 1 ? 's' : ''} saved on this phone`);
    }
  };

  const handleRequestUploadPermission = (triggerPicker: () => void) => {
    pendingUploadTriggerRef.current = triggerPicker;
    setLegalSheetKind('perm-photos');
  };

  const handleRequestNotificationToggle = (next: boolean) => {
    if (next) {
      setLegalSheetKind('perm-notifications');
    } else {
      setSettings((prev) => ({ ...prev, notificationFallback: false }));
    }
  };

  // Export & Delete Local Data
  const handleExportJson = async () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      customItems: entries.filter((e) => e.isCustomUserItem),
      activeEntryIds: entries.filter((e) => e.enabled).map((e) => e.id),
      myStyles,
      collections: collections.filter((c) => !c.isStarter),
      completedLessonIds,
      settings,
    };
    const text = JSON.stringify(payload, null, 2);
    if (isNativeApp) {
      try {
        const file = await Filesystem.writeFile({
          path: 'sukhan-local-backup.json',
          data: text,
          directory: Directory.Cache,
          encoding: Encoding.UTF8,
        });
        await Share.share({
          title: 'Sukhan backup',
          url: file.uri,
          dialogTitle: 'Save or share your Sukhan items',
        });
        showToast('Backup file ready');
      } catch {
        showToast('Could not create the backup file');
      }
      return;
    }
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sukhan-local-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported your Sukhan items (JSON)');
  };

  const handleConfirmWipeData = () => {
    setEntries(ALL_INITIAL_ENTRIES);
    setActiveEntryId(ALL_INITIAL_ENTRIES[0].id);
    setCollections(STARTER_COLLECTIONS);
    setMyStyles([]);
    setWallpapers(BUILTIN_WALLPAPERS);
    setSelectedWallpaperId(BUILTIN_WALLPAPERS[0].id);
    setCompletedLessonIds([]);
    setReviewQueueIds([]);
    setStreakDays(0);
    setSettings(DEFAULT_SETTINGS);
    setPacks(DOWNLOADABLE_PACKS);
    setAppliedTargetLabel('Not applied yet');
    clearSavedState();
    void clearImages();
    void engine.wipeNative();
    showToast('All local personal data cleared');
  };

  // Simulated Download Pack Flow with brief skeleton state
  const openDownloadSheet = () => {
    setPackSkeletonLoading(true);
    setActiveSheet({ type: 'download-packs' });
    window.setTimeout(() => setPackSkeletonLoading(false), 380);
  };

  const startDownloadPack = (pack: WallpaperPack) => {
    if (pack.downloaded || downloadingId) return;
    setDownloadingId(pack.id);
    setDownloadProgress(8);
  };

  useEffect(() => {
    if (!downloadingId) return;
    const interval = window.setInterval(() => {
      setDownloadProgress((prev) => {
        if (prev >= 100) {
          window.clearInterval(interval);
          if (downloadingId === 'content-pack') {
            setSettings((s) => ({
              ...s,
              newPackAvailable: false,
              newPackDownloaded: true,
              lastUpdatedLabel: 'Updated just now',
            }));
            setDownloadingId(null);
            setActiveSheet(null);
            showToast('Content pack downloaded');
          } else {
            const pack = packs.find((p) => p.id === downloadingId);
            if (pack) {
              const unpacked: WallpaperItem[] = pack.wallpapers.map((w) => ({
                ...w,
                dim: 20,
                blur: 0,
                autoContrast: true,
                posX: 50,
                posY: 50,
              }));
              setWallpapers((prevWp) => [...unpacked, ...prevWp]);
              setPacks((prevPacks) =>
                prevPacks.map((p) => (p.id === pack.id ? { ...p, downloaded: true } : p))
              );
              setSelectedWallpaperId(unpacked[0].id);
              showToast(`${pack.name} added`);
            }
            setDownloadingId(null);
          }
          return 0;
        }
        return Math.min(100, prev + 16);
      });
    }, 180);

    return () => window.clearInterval(interval);
  }, [downloadingId, packs, showToast]);

  const openTimingSheet = () => {
    setTimingDraft({
      defaultFrequencyPerDay: settings.defaultFrequencyPerDay,
      minRepeatGapHours: settings.minRepeatGapHours,
      defaultDurationSec: settings.defaultDurationSec,
      contrastStrength: settings.contrastStrength,
    });
    setActiveSheet({ type: 'timing' });
  };

  const handleConfirmDelete = () => {
    if (activeSheet?.type !== 'confirm-delete') return;
    if (activeSheet.targetKind === 'wallpaper') {
      void deleteImage(activeSheet.id);
      const remaining = wallpapers.filter((w) => w.id !== activeSheet.id);
      setWallpapers(remaining);
      if (selectedWallpaperId === activeSheet.id && remaining.length > 0) {
        setSelectedWallpaperId(remaining[0].id);
      }
      showToast('Wallpaper removed');
    } else {
      setMyStyles((prev) => prev.filter((s) => s.id !== activeSheet.id));
      if (selectedStyleId === activeSheet.id) {
        setSelectedStyleId('c02-gold-border');
      }
      showToast('Custom style deleted');
    }
    setActiveSheet(null);
  };

  return (
    <div
      className="min-h-dvh w-full bg-[var(--bg-app)] text-[var(--text-primary)] flex items-center justify-center md:py-5 md:px-4 relative overflow-x-hidden transition-colors"
      style={
        {
          '--accent': activeAccentHex,
          '--accent-contrast': activeAccentContrast,
          '--accent-soft': currentAccent.soft,
          '--accent-border': currentAccent.border,
        } as React.CSSProperties
      }
    >
      {/* Subtle Ambient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-75"
        style={{
          background: `radial-gradient(circle at 50% 18%, ${currentAccent.soft}, transparent 48%), radial-gradient(circle at 80% 85%, rgba(147, 197, 253, 0.06), transparent 45%)`,
        }}
      />

      {/* Centered 390px Mobile Frame */}
      <section
        aria-label="Sukhan mobile app prototype"
        className={`relative z-10 w-full ${isNativeApp ? 'max-w-[520px]' : 'max-w-[390px]'} h-dvh md:h-[836px] md:max-h-[844px] bg-[var(--bg-shell)] md:rounded-[44px] md:border md:border-[var(--glass-border)] md:shadow-[0_32px_90px_rgba(0,0,0,0.35)] dark:md:shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden transition-colors`}
      >
        {/* Toast Banner */}
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="absolute top-14 left-1/2 z-50 px-4 py-2 rounded-full bg-[var(--bg-elevated)]/95 backdrop-blur-xl border border-[var(--glass-border)] shadow-xl text-[12px] font-medium text-[var(--text-primary)] flex items-center gap-2 whitespace-nowrap animate-toast-pop"
          >
            <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Top Bar */}
        <header className="px-4 pt-3.5 pb-2 flex items-center justify-between shrink-0 bg-[var(--bg-shell)]/90 backdrop-blur-md z-20">
          <div className="flex items-center gap-2.5">
            <span
              className="font-urdu text-[20px] leading-none"
              style={{ color: 'var(--accent)' }}
            >
              سُخن
            </span>
            <span className="text-[14px] font-semibold tracking-tight text-[var(--text-primary)]">
              Sukhan
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  themeMode: prev.themeMode === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label={`Switch to ${settings.themeMode === 'dark' ? 'light' : 'dark'} mode`}
              className="w-9 h-9 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              {settings.themeMode === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              aria-label="Search in Mood Studio"
              className="w-9 h-9 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={openTimingSheet}
              aria-label="Open Timing and Contrast Options"
              className="w-9 h-9 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </header>

        {engine.stage}
        <input
          ref={pickOriginalInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) {
              setActiveSheet(null);
              void engine.saveOriginalFromPhoto(file);
            }
          }}
        />

        {/* Scrollable Viewport */}
        <div className="flex-1 overflow-y-auto sukhan-scroll pb-24">
          {engine.autoOn && engine.rotationStatus?.enabled &&
            (engine.queueStale || engine.rotationStatus.remaining < 4) && (
              <div
                className="mx-4 mb-2 rounded-2xl border px-3 py-2 flex items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}
              >
                <span className="text-[11.5px] font-medium text-[var(--text-primary)]">
                  {engine.queueStale
                    ? 'Your look changed. Refresh the auto-change queue.'
                    : 'Auto-change queue is nearly empty.'}
                </span>
                <button
                  type="button"
                  disabled={engine.busy}
                  onClick={() => void engine.refreshQueue()}
                  className="min-h-[32px] px-3 rounded-full text-[11.5px] font-semibold shrink-0 disabled:opacity-60"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  Refresh
                </button>
              </div>
            )}
          {activeTab === 'home' && (
            <HomeTab
              entries={activeDeck}
              currentEntry={currentEntry}
              styleConfig={customConfig}
              styleName={selectedStyleName}
              wallpaper={selectedWallpaper}
              settings={settings}
              accentHex={activeAccentHex}
              appliedTargetLabel={appliedTargetLabel}
              readabilityReport={readabilityReport}
              onSelectEntry={setActiveEntryId}
              onNext={handleNext}
              onPrev={handlePrev}
              onTogglePin={handleTogglePin}
              onOpenApplySheet={() => setActiveSheet({ type: 'apply' })}
              onChangeLockPosition={(pos: LockPosition) =>
                setSettings((prev) => ({ ...prev, lockPosition: pos }))
              }
              onUpdateSettings={handleUpdateSettings}
              onOpenStyles={() => {
                setDesignSubTab('styles');
                setActiveTab('design');
              }}
              onFixReadability={handleFixReadability}
              onQuickTestWallpaper={handleQuickTestWallpaper}
              onOpenOnboarding={() => setShowOnboarding(true)}
            />
          )}

          {activeTab === 'learn' && (
            <LearnTab
              lessons={LESSONS_DATA}
              slangList={SLANG_DATA}
              completedLessonIds={completedLessonIds}
              reviewQueueIds={reviewQueueIds}
              streakDays={streakDays}
              onCompleteLesson={handleCompleteLesson}
              onSelfRateLesson={handleSelfRateLesson}
              onAddLessonToRotation={handleAddLessonToRotation}
              onAddSlangToRotation={handleAddSlangToRotation}
              rotationEntryIds={entries.filter((e) => e.enabled).map((e) => e.id)}
              onToast={showToast}
            />
          )}

          {activeTab === 'studio' && (
            <MoodStudioTab
              entries={entries}
              activeEntryId={currentEntry.id}
              settings={settings}
              collections={collections}
              styleConfig={customConfig}
              wallpaper={selectedWallpaper}
              accentHex={activeAccentHex}
              onToggleEntry={handleToggleEntry}
              onChangeDuration={handleChangeDuration}
              onChangeFrequency={handleChangeFrequency}
              onUpdateSettings={handleUpdateSettings}
              onJumpToEntry={(id) => {
                setActiveEntryId(id);
                setActiveTab('home');
              }}
              onAddCustomItem={handleAddCustomItem}
              onEditCustomItem={handleEditCustomItem}
              onDeleteCustomItem={handleDeleteCustomItem}
              onReorderEntry={handleReorderEntry}
              onMoveEntryDirection={handleMoveEntryDirection}
              onApplyCollection={handleApplyCollection}
              onSaveCollection={handleSaveCollection}
            />
          )}

          {activeTab === 'design' && (
            <DesignTab
              templates={TEMPLATE_STYLES}
              myStyles={myStyles}
              selectedStyleId={selectedStyleId}
              customConfig={customConfig}
              currentEntry={currentEntry}
              wallpapers={wallpapers}
              selectedWallpaper={selectedWallpaper}
              settings={settings}
              accentHex={activeAccentHex}
              readabilityReport={readabilityReport}
              initialSubTab={designSubTab}
              onSelectTemplate={handleSelectTemplate}
              onUpdateConfig={handleUpdateConfig}
              onUpdateSettings={handleUpdateSettings}
              onResetStyle={handleResetStyle}
              onSaveMyStyle={handleSaveMyStyle}
              onDeleteMyStyle={(id) => {
                const st = myStyles.find((m) => m.id === id);
                if (st) {
                  setActiveSheet({
                    type: 'confirm-delete',
                    targetKind: 'style',
                    id: st.id,
                    name: st.name,
                  });
                }
              }}
              onSelectWallpaper={(id) => {
                setSelectedWallpaperId(id);
                showToast('Wallpaper updated');
              }}
              onUpdateWallpaper={handleUpdateWallpaper}
              onUploadWallpapers={handleUploadWallpapers}
              onRequestUploadPermission={handleRequestUploadPermission}
              onRequestDeleteWallpaper={(wp) =>
                setActiveSheet({
                  type: 'confirm-delete',
                  targetKind: 'wallpaper',
                  id: wp.id,
                  name: wp.name,
                })
              }
              onOpenDownloadSheet={openDownloadSheet}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onOpenTimingSheet={openTimingSheet}
              onCheckUpdates={() => {
                setSettings((prev) => ({ ...prev, lastUpdatedLabel: 'Updated just now' }));
                setActiveSheet({ type: 'update-content' });
              }}
              onOpenNewPackSheet={() => setActiveSheet({ type: 'update-content' })}
              onRequestNotificationToggle={handleRequestNotificationToggle}
              onOpenLegalSheet={setLegalSheetKind}
              onExportJson={handleExportJson}
              onReplayOnboarding={() => setShowOnboarding(true)}
              engineSection={
                <WallpaperEngineSection
                  isNative={isNativeApp}
                  settings={settings}
                  status={engine.rotationStatus}
                  autoOn={engine.autoOn}
                  queueStale={engine.queueStale}
                  intervalLabel={engine.plan.intervalLabel}
                  coverageHours={engine.plan.coverageHours}
                  originalSaved={engine.originalState === 'saved'}
                  busy={engine.busy}
                  onUpdateSettings={handleUpdateSettings}
                  onRefreshQueue={() => void engine.refreshQueue()}
                  onRestoreOriginal={() => void handleRestoreOriginal()}
                  onUseCurrentWallpaper={() => void handleUseCurrentWallpaper()}
                  onOpenBatterySettings={() => void engine.openBatterySettings()}
                />
              }
            />
          )}
        </div>

        {/* Floating Pill-Shaped 5-Tab Bottom Navigation Bar */}
        <div className="absolute bottom-0 left-0 right-0 z-30 pointer-events-none">
          <div
            className="pointer-events-auto pt-3"
            style={{
              background:
                'linear-gradient(to top, var(--bg-shell) 55%, transparent 100%)',
            }}
          >
            <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
          </div>
        </div>

        {/* 3-Step First-Run Onboarding Overlay */}
        <OnboardingFlow
          open={showOnboarding}
          initialGoal={settings.userGoal}
          initialLevel={settings.userLevel}
          onSkip={() => {
            setSettings((prev) => ({ ...prev, onboardingCompleted: true }));
            setShowOnboarding(false);
          }}
          onComplete={({ goal, level, wallpaperId, styleId, contentLayout }) => {
            const tpl = TEMPLATE_STYLES.find((t) => t.id === styleId);
            if (tpl) {
              setSelectedStyleId(tpl.id);
              setCustomConfig({ ...tpl.config });
            }
            setSelectedWallpaperId(wallpaperId);
            setSettings((prev) => ({
              ...prev,
              onboardingCompleted: true,
              userGoal: goal,
              userLevel: level,
              contentLayout,
            }));
            setShowOnboarding(false);
            showToast(`Ready for ${goal}`);
          }}
        />

        {/* Privacy, Terms, Licenses & Permission Explainers */}
        <LegalDocsSheet
          kind={legalSheetKind}
          onClose={() => setLegalSheetKind(null)}
          onAllowPhotos={() => pendingUploadTriggerRef.current?.()}
          onAllowNotifications={() => {
            setSettings((prev) => ({ ...prev, notificationFallback: true }));
            showToast('Quiet notifications enabled');
          }}
          onConfirmWipeData={handleConfirmWipeData}
        />

        {/* ============================================================
            BOTTOM SHEETS
           ============================================================ */}

        {/* 1. Apply Options Sheet */}
        <BottomSheet
          open={activeSheet?.type === 'apply'}
          onClose={() => setActiveSheet(null)}
          title="Apply Mirror"
          subtitle={`Apply "${selectedStyleName}" with ${selectedWallpaper.name}`}
        >
          <div className="space-y-2.5">
            {!isNativeApp && (
              <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 text-[12px] text-[var(--text-secondary)] leading-relaxed">
                You are using the web version. It shows exactly how your card will look, but only the
                Sukhan Android app can set the phone wallpaper.
              </div>
            )}

            {[
              {
                label: 'Apply to Home Screen',
                desc: 'Sets this card as your home wallpaper',
                icon: HomeIcon,
                target: 'home' as ApplyTarget,
                text: 'Home Screen',
              },
              {
                label: 'Apply to Lock Screen',
                desc: `Card sits at the ${settings.lockPosition} of the lock screen`,
                icon: Lock,
                target: 'lock' as ApplyTarget,
                text: 'Lock Screen',
              },
              {
                label: 'Apply to Both',
                desc: 'Same card on the home and lock screen',
                icon: Layers,
                target: 'both' as ApplyTarget,
                text: 'Lock & Home Screen',
              },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.label}
                  type="button"
                  disabled={engine.busy}
                  onClick={() => void handleApplyTarget(opt.target, opt.text)}
                  className="w-full rounded-2xl bg-[var(--chip-bg)] hover:opacity-90 border border-[var(--glass-border)] p-3.5 flex items-center gap-3 text-left transition-colors disabled:opacity-60"
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                      {opt.label}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-secondary)]">{opt.desc}</div>
                  </div>
                </button>
              );
            })}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={engine.busy}
                onClick={() => void handleUseCurrentWallpaper()}
                className="min-h-[46px] px-3 rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <ImageDown className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>Keep my own wallpaper behind the card</span>
              </button>
              <button
                type="button"
                disabled={engine.busy}
                onClick={() => void handleRestoreOriginal()}
                className="min-h-[46px] px-3 rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 disabled:opacity-60"
              >
                <Undo2 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                <span>Restore my original wallpaper</span>
              </button>
            </div>

            <button
              type="button"
              disabled={engine.busy}
              onClick={() => {
                if (engine.autoOn) void engine.disableAutoChange();
                else setActiveSheet({ type: 'prepare-rotation' });
              }}
              className="w-full min-h-[46px] rounded-2xl border border-[var(--accent-border)] text-[12.5px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <Wand2 className="w-4 h-4" />
              <span>
                {engine.autoOn
                  ? 'Auto-change is on. Tap to turn off'
                  : `Auto-change through the day (${engine.plan.intervalLabel})`}
              </span>
            </button>
          </div>
        </BottomSheet>

        {/* 2. Timing & Contrast Options Sheet */}
        <BottomSheet
          open={activeSheet?.type === 'timing'}
          onClose={() => setActiveSheet(null)}
          title="Timing & Contrast Options"
          subtitle="Configure default frequency, repeat guardrails, and scrim strength"
          footer={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="min-h-[44px] px-4 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setSettings((prev) => ({
                    ...prev,
                    defaultFrequencyPerDay: timingDraft.defaultFrequencyPerDay,
                    minRepeatGapHours: timingDraft.minRepeatGapHours,
                    defaultDurationSec: timingDraft.defaultDurationSec,
                    contrastStrength: timingDraft.contrastStrength,
                  }));
                  setActiveSheet(null);
                  showToast('Timing & contrast saved');
                }}
                className="flex-1 min-h-[44px] rounded-full text-[13px] font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Save
              </button>
            </div>
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                Default Lock-Screen Frequency
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Times per 24 hours (default 3)
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease default frequency"
                onClick={() =>
                  setTimingDraft((d) => ({
                    ...d,
                    defaultFrequencyPerDay: Math.max(1, d.defaultFrequencyPerDay - 1),
                  }))
                }
                className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-9 text-center text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                {timingDraft.defaultFrequencyPerDay}×
              </span>
              <button
                type="button"
                aria-label="Increase default frequency"
                onClick={() =>
                  setTimingDraft((d) => ({
                    ...d,
                    defaultFrequencyPerDay: Math.min(12, d.defaultFrequencyPerDay + 1),
                  }))
                }
                className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-medium text-[var(--text-primary)]">
                Minimum Repeat Gap
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Enforced spacing between repeats
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease repeat gap"
                onClick={() =>
                  setTimingDraft((d) => ({
                    ...d,
                    minRepeatGapHours: Math.max(1, d.minRepeatGapHours - 1),
                  }))
                }
                className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-9 text-center text-[13px] font-semibold text-[var(--text-primary)] tabular-nums">
                {timingDraft.minRepeatGapHours}h
              </span>
              <button
                type="button"
                aria-label="Increase repeat gap"
                onClick={() =>
                  setTimingDraft((d) => ({
                    ...d,
                    minRepeatGapHours: Math.min(12, d.minRepeatGapHours + 1),
                  }))
                }
                className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">
                In-App Preview Duration
              </span>
              <span className="tabular-nums font-semibold" style={{ color: 'var(--accent)' }}>
                {timingDraft.defaultDurationSec}s
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[5, 10, 15, 30].map((sec) => {
                const active = timingDraft.defaultDurationSec === sec;
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setTimingDraft((d) => ({ ...d, defaultDurationSec: sec }))}
                    className={`min-h-[38px] rounded-full text-[12.5px] font-medium tabular-nums border ${
                      active
                        ? 'font-semibold'
                        : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent)',
                            borderColor: 'var(--accent)',
                            color: 'var(--accent-contrast)',
                          }
                        : undefined
                    }
                  >
                    {sec}s
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-[13px]">
              <span className="font-medium text-[var(--text-primary)]">Contrast Strength</span>
              <span className="tabular-nums text-[var(--text-secondary)]">
                {timingDraft.contrastStrength}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={timingDraft.contrastStrength}
              onChange={(e) =>
                setTimingDraft((d) => ({ ...d, contrastStrength: Number(e.target.value) }))
              }
              className="w-full sukhan-range"
            />
          </div>
        </BottomSheet>

        {/* 3. Download More Wallpaper Packs Sheet (with skeleton loaders) */}
        <BottomSheet
          open={activeSheet?.type === 'download-packs'}
          onClose={() => setActiveSheet(null)}
          title="Download Wallpaper Packs"
          subtitle="Add curated dark & calligraphy packs to your gallery"
        >
          <div className="space-y-2.5">
            {packSkeletonLoading
              ? [0, 1, 2].map((sk) => (
                  <div
                    key={sk}
                    className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3.5 animate-pulse space-y-2"
                  >
                    <div className="h-4 w-1/2 rounded bg-[var(--text-muted)]/25" />
                    <div className="h-3 w-3/4 rounded bg-[var(--text-muted)]/20" />
                  </div>
                ))
              : packs.map((pack) => {
                  const isDownloading = downloadingId === pack.id;
                  return (
                    <div
                      key={pack.id}
                      className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                            {pack.name}
                          </div>
                          <div className="text-[11.5px] text-[var(--text-secondary)]">
                            {pack.subtitle} · {pack.count} wallpapers · {pack.sizeLabel}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={pack.downloaded || Boolean(downloadingId)}
                          onClick={() => startDownloadPack(pack)}
                          className={`min-h-[36px] px-3.5 rounded-full text-[12px] font-semibold shrink-0 flex items-center gap-1.5 ${
                            pack.downloaded
                              ? 'bg-emerald-500/20 text-emerald-500 dark:text-emerald-300 border border-emerald-500/40'
                              : 'disabled:opacity-50'
                          }`}
                          style={
                            !pack.downloaded
                              ? {
                                  backgroundColor: 'var(--accent)',
                                  color: 'var(--accent-contrast)',
                                }
                              : undefined
                          }
                        >
                          {pack.downloaded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>{isDownloading ? `${downloadProgress}%` : 'Download'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {isDownloading && (
                        <div className="h-1.5 w-full rounded-full bg-[var(--divider)] overflow-hidden">
                          <div
                            className="h-full transition-all duration-150"
                            style={{
                              width: `${downloadProgress}%`,
                              backgroundColor: 'var(--accent)',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
          </div>
        </BottomSheet>

        {/* 4. Update Available / Content Pack Download Progress Sheet */}
        <BottomSheet
          open={activeSheet?.type === 'update-content'}
          onClose={() => setActiveSheet(null)}
          title={settings.newPackDownloaded ? 'Content Up to Date' : 'Update Available'}
          subtitle={`${settings.lastUpdatedLabel} · Offline installed library`}
        >
          {settings.newPackDownloaded ? (
            <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-4 text-center space-y-2">
              <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                All lessons, vocabulary, couplets, and slang are current
              </div>
              <p className="text-[12px] text-[var(--text-secondary)]">
                {entries.length} bilingual entries ready across 8 moods.
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-4 space-y-3">
              <div>
                <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                  Adabi Classical Addendum
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                  Includes 18 newly curated classical couplets & Rekhta idioms (1.4 MB).
                </p>
              </div>

              {downloadingId === 'content-pack' ? (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11.5px] text-[var(--text-secondary)] tabular-nums">
                    <span>Downloading pack...</span>
                    <span>{downloadProgress}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--divider)] overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${downloadProgress}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDownloadingId('content-pack');
                    setDownloadProgress(10);
                  }}
                  className="w-full min-h-[44px] rounded-full text-[13px] font-semibold flex items-center justify-center gap-2"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Download className="w-4 h-4" />
                  <span>Download Update Now</span>
                </button>
              )}
            </div>
          )}
        </BottomSheet>

        {/* 5. Confirm Delete Sheet */}
        <BottomSheet
          open={activeSheet?.type === 'confirm-delete'}
          onClose={() => setActiveSheet(null)}
          title="Confirm Delete"
          subtitle="This item will be removed from your library"
          footer={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="flex-1 min-h-[44px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[44px] rounded-full bg-rose-500 text-white text-[13px] font-semibold flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          }
        >
          <p className="text-[13px] text-[var(--text-secondary)]">
            Are you sure you want to delete{' '}
            <span className="font-semibold text-[var(--text-primary)]">
              {activeSheet?.type === 'confirm-delete' ? activeSheet.name : ''}
            </span>
            ?
          </p>
        </BottomSheet>
        {/* 6. Auto-change preparation */}
        <BottomSheet
          open={activeSheet?.type === 'prepare-rotation'}
          onClose={() => setActiveSheet(null)}
          title="Auto-change wallpaper"
          subtitle="Sukhan prepares your cards. The phone then changes them by itself"
          footer={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="min-h-[44px] px-4 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-secondary)]"
              >
                Not now
              </button>
              <button
                type="button"
                disabled={engine.busy || !isNativeApp}
                onClick={() => {
                  setActiveSheet(null);
                  void engine.enableAutoChange();
                }}
                className="flex-1 min-h-[44px] rounded-full text-[13px] font-semibold disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Start
              </button>
            </div>
          }
        >
          {!isNativeApp ? (
            <p className="text-[13px] text-[var(--text-secondary)]">
              Auto-change needs the Sukhan Android app.
            </p>
          ) : (
            <div className="space-y-2.5 text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
              <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 space-y-1">
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">Screen: </span>
                  {settings.applyTarget === 'both'
                    ? 'Home & Lock'
                    : settings.applyTarget === 'home'
                    ? 'Home'
                    : 'Lock'}
                </div>
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">Changes: </span>
                  {engine.plan.pinned ? 'never (a card is pinned)' : engine.plan.intervalLabel}
                </div>
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">Cards prepared: </span>
                  {engine.plan.uniqueCards}
                  {engine.plan.coverageHours > 0 ? ` (lasts about ${engine.plan.coverageHours}h)` : ''}
                </div>
              </div>
              <p>
                When you tap Start, the screen shows your cards one after another for about{' '}
                {Math.max(2, Math.ceil(engine.plan.uniqueCards * 0.7))} seconds. Please keep the app open
                and do not touch the screen.
              </p>
              <p>Open Sukhan every day or two to prepare new cards. Settings shows how many are left.</p>
            </div>
          )}
        </BottomSheet>

        {/* 7. Choose the current wallpaper photo */}
        <BottomSheet
          open={activeSheet?.type === 'pick-original'}
          onClose={() => setActiveSheet(null)}
          title="Keep your own wallpaper"
          subtitle="Android does not let apps read your current wallpaper on this phone"
          footer={
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="min-h-[44px] px-4 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-secondary)]"
              >
                Skip
              </button>
              <button
                type="button"
                onClick={() => pickOriginalInputRef.current?.click()}
                className="flex-1 min-h-[44px] rounded-full text-[13px] font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Choose my wallpaper photo
              </button>
            </div>
          }
        >
          <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
            Choose the photo you use as your wallpaper now. Sukhan keeps a copy on this phone. You can then
            put the card on top of it, and bring it back any time with Restore.
          </p>
        </BottomSheet>

        {/* 8. No saved original */}
        <BottomSheet
          open={activeSheet?.type === 'restore-missing'}
          onClose={() => setActiveSheet(null)}
          title="No saved wallpaper yet"
          subtitle="Sukhan has no copy of your own wallpaper"
        >
          <div className="space-y-2.5">
            <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
              Choose the photo you used before, or go back to the wallpaper that came with your phone.
            </p>
            <button
              type="button"
              onClick={() => pickOriginalInputRef.current?.click()}
              className="w-full min-h-[46px] rounded-full text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              Choose my wallpaper photo
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSheet(null);
                void engine.resetToDefault(settings.applyTarget);
              }}
              className="w-full min-h-[46px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Use the phone's default wallpaper</span>
            </button>
          </div>
        </BottomSheet>
      </section>
    </div>
  );
}
