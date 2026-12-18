import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Home as HomeIcon,
  Layers,
  Lock,
  Minus,
  Moon,
  Plus,
  Search,
  Sliders,
  Sun,
  Trash2,
} from 'lucide-react';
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

const ALL_INITIAL_ENTRIES: SukhanEntry[] = [
  ...VOCAB_ENTRIES,
  ...QUOTE_ENTRIES,
  ...IDIOM_ENTRIES,
  ...SLANG_ROTATION_ENTRIES,
];

type ActiveSheet =
  | null
  | { type: 'apply' }
  | { type: 'timing' }
  | { type: 'download-packs' }
  | { type: 'update-content' }
  | { type: 'confirm-delete'; targetKind: 'wallpaper' | 'style'; id: string; name: string };

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [designSubTab, setDesignSubTab] = useState<'styles' | 'wallpapers'>('styles');
  const [entries, setEntries] = useState<SukhanEntry[]>(ALL_INITIAL_ENTRIES);
  const [activeEntryId, setActiveEntryId] = useState<string>(ALL_INITIAL_ENTRIES[0].id);

  // Collections state
  const [collections, setCollections] = useState<CollectionItem[]>(STARTER_COLLECTIONS);

  // Learn Tab local state
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(['l1-01']);
  const [reviewQueueIds, setReviewQueueIds] = useState<string[]>(['l1-02', 'l2-01']);
  const [streakDays, setStreakDays] = useState<number>(3);

  // Styles state
  const [myStyles, setMyStyles] = useState<TemplateStyle[]>([]);
  const [selectedStyleId, setSelectedStyleId] = useState<string>('c02-gold-border');
  const [customConfig, setCustomConfig] = useState<CustomStyleConfig>(
    TEMPLATE_STYLES.find((t) => t.id === 'c02-gold-border')?.config ?? BASE_CUSTOM_CONFIG
  );

  // Wallpapers & Packs state
  const [wallpapers, setWallpapers] = useState<WallpaperItem[]>(BUILTIN_WALLPAPERS);
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<string>(BUILTIN_WALLPAPERS[0].id);
  const [packs, setPacks] = useState<WallpaperPack[]>(DOWNLOADABLE_PACKS);

  // Settings & Applied Target state
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [appliedTargetLabel, setAppliedTargetLabel] = useState<string>('Lock & Home Screen');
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

  const handleUploadWallpapers = (files: FileList) => {
    const newItems: WallpaperItem[] = Array.from(files).map((file, i) => ({
      id: `upload-${Date.now()}-${i}`,
      name: file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || `Upload ${i + 1}`,
      category: 'My Wallpapers',
      backgroundCss: '#0E1116',
      imageUrl: URL.createObjectURL(file),
      isUserUploaded: true,
      dim: 25,
      blur: 0,
      autoContrast: true,
      posX: 50,
      posY: 50,
    }));
    if (newItems.length > 0) {
      setWallpapers((prev) => [...newItems, ...prev]);
      setSelectedWallpaperId(newItems[0].id);
      showToast(`${newItems.length} wallpaper${newItems.length > 1 ? 's' : ''} added locally`);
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
  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      customItems: entries.filter((e) => e.isCustomUserItem),
      activeEntryIds: entries.filter((e) => e.enabled).map((e) => e.id),
      myStyles,
      collections: collections.filter((c) => !c.isStarter),
      completedLessonIds,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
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
        className="relative z-10 w-full max-w-[390px] h-dvh md:h-[836px] md:max-h-[844px] bg-[var(--bg-shell)] md:rounded-[44px] md:border md:border-[var(--glass-border)] md:shadow-[0_32px_90px_rgba(0,0,0,0.35)] dark:md:shadow-[0_32px_90px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden transition-colors"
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

        {/* Scrollable Viewport */}
        <div className="flex-1 overflow-y-auto sukhan-scroll pb-24">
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
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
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
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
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
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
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
              onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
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
            {[
              {
                label: 'Apply to Home Screen',
                desc: 'Updates your live home wallpaper card',
                icon: HomeIcon,
                target: 'Home Screen',
                toast: 'Applied to Home Screen',
              },
              {
                label: 'Apply to Lock Screen',
                desc: `Positioned at ${settings.lockPosition} of lock screen`,
                icon: Lock,
                target: 'Lock Screen',
                toast: 'Applied to Lock Screen',
              },
              {
                label: 'Apply to Both',
                desc: 'Syncs card, template, and surface everywhere',
                icon: Layers,
                target: 'Lock & Home Screen',
                toast: 'Applied to Both',
              },
            ].map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setAppliedTargetLabel(opt.target);
                    setActiveSheet(null);
                    showToast(opt.toast);
                  }}
                  className="w-full rounded-2xl bg-[var(--chip-bg)] hover:opacity-90 border border-[var(--glass-border)] p-3.5 flex items-center gap-3 text-left transition-colors"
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
      </section>
    </div>
  );
}
