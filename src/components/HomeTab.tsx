import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flashlight,
  Lock,
  Pin,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { DEVICE_PRESETS } from '../data/wallpapersData';
import {
  AppSettings,
  CustomStyleConfig,
  DevicePresetId,
  LockPosition,
  SukhanEntry,
  WallpaperItem,
} from '../types/sukhan';
import { ReadabilityReport } from '../utils/contrastAnalysis';
import { BilingualCard } from './BilingualCard';
import { WallpaperSurface } from './WallpaperSurface';

interface HomeTabProps {
  entries: SukhanEntry[];
  currentEntry: SukhanEntry;
  styleConfig: CustomStyleConfig;
  styleName: string;
  wallpaper: WallpaperItem;
  settings: AppSettings;
  accentHex: string;
  appliedTargetLabel: string;
  readabilityReport: ReadabilityReport;
  onSelectEntry: (id: string) => void;
  onNext: () => void;
  onPrev: () => void;
  onTogglePin: (id: string) => void;
  onOpenApplySheet: () => void;
  onChangeLockPosition: (pos: LockPosition) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenStyles: () => void;
  onFixReadability: () => void;
  onQuickTestWallpaper: (preset: 'bright' | 'dark' | 'busy') => void;
  onOpenOnboarding?: () => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  entries,
  currentEntry,
  styleConfig,
  styleName,
  wallpaper,
  settings,
  accentHex,
  appliedTargetLabel,
  readabilityReport,
  onSelectEntry,
  onNext,
  onPrev,
  onTogglePin,
  onOpenApplySheet,
  onChangeLockPosition,
  onUpdateSettings,
  onOpenStyles,
  onFixReadability,
  onQuickTestWallpaper,
  onOpenOnboarding,
}) => {
  const [viewMode, setViewMode] = useState<'wallpaper' | 'lockscreen'>('wallpaper');
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScroll = useRef(false);

  const activeDevice =
    DEVICE_PRESETS.find((d) => d.id === settings.devicePreset) ?? DEVICE_PRESETS[1];

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const idx = entries.findIndex((e) => e.id === currentEntry.id);
    if (idx === -1) return;
    const targetLeft = idx * container.clientWidth;
    if (Math.abs(container.scrollLeft - targetLeft) > 8) {
      isProgrammaticScroll.current = true;
      container.scrollTo({ left: targetLeft, behavior: 'smooth' });
      window.setTimeout(() => {
        isProgrammaticScroll.current = false;
      }, 320);
    }
  }, [currentEntry.id, entries]);

  const handleHorizontalScroll = () => {
    const container = scrollRef.current;
    if (!container || isProgrammaticScroll.current) return;
    if (currentEntry.pinned) return;
    const width = container.clientWidth;
    if (width <= 0) return;
    const idx = Math.round(container.scrollLeft / width);
    const target = entries[idx];
    if (target && target.id !== currentEntry.id) {
      onSelectEntry(target.id);
    }
  };

  const lockPositionJustify =
    settings.lockPosition === 'top'
      ? 'justify-start pt-2'
      : settings.lockPosition === 'bottom'
      ? 'justify-end pb-2'
      : 'justify-center';

  const currentIdx = Math.max(
    0,
    entries.findIndex((e) => e.id === currentEntry.id)
  );

  const badgeToneClass =
    readabilityReport.readability === 'Good'
      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
      : readabilityReport.readability === 'Fair'
      ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
      : 'bg-rose-500/25 text-rose-200 border-rose-400/45';

  return (
    <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
      {/* Top Segmented Toggle: Wallpaper View | Lock Screen View */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
        <button
          type="button"
          onClick={() => setViewMode('wallpaper')}
          className={`min-h-[38px] rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
            viewMode === 'wallpaper'
              ? 'font-semibold shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          style={
            viewMode === 'wallpaper'
              ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
              : undefined
          }
        >
          Wallpaper View
        </button>
        <button
          type="button"
          onClick={() => setViewMode('lockscreen')}
          className={`min-h-[38px] rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
            viewMode === 'lockscreen'
              ? 'font-semibold shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          style={
            viewMode === 'lockscreen'
              ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
              : undefined
          }
        >
          Lock Screen View
        </button>
      </div>

      {/* First-Run 3-Step Setup Prompt (dismissible) */}
      {!settings.onboardingCompleted && onOpenOnboarding && (
        <div
          className="rounded-2xl border px-3 py-2 flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--accent-border)',
          }}
        >
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="flex-1 text-left flex items-center gap-2 min-w-0"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <span className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate">
              Personalize goal, level & look (3 steps)
            </span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ onboardingCompleted: true })}
            className="text-[10.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-1.5"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Adaptive Controls Strip: Device Preset + Safe Zones + Quick Contrast Test */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] bg-[var(--chip-bg)] border border-[var(--glass-border)] rounded-full px-2.5 py-1.5 min-w-0 flex-1">
            <Smartphone className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
            <select
              aria-label="Device preview size"
              value={settings.devicePreset}
              onChange={(e) =>
                onUpdateSettings({ devicePreset: e.target.value as DevicePresetId })
              }
              className="bg-transparent text-[11px] font-medium text-[var(--text-primary)] focus:outline-none w-full truncate"
            >
              {DEVICE_PRESETS.map((dp) => (
                <option
                  key={dp.id}
                  value={dp.id}
                  className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  {dp.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={() => onUpdateSettings({ showSafeZones: !settings.showSafeZones })}
            aria-pressed={settings.showSafeZones}
            className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-medium border flex items-center gap-1 shrink-0 transition-colors ${
              settings.showSafeZones
                ? 'font-semibold'
                : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
            }`}
            style={
              settings.showSafeZones
                ? {
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--accent)',
                  }
                : undefined
            }
          >
            <Eye className="w-3 h-3" />
            <span>Safe zones</span>
          </button>
        </div>

        {/* Quick Wallpaper Contrast Stress-Tester */}
        <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
          <span className="text-[var(--text-muted)] shrink-0">Test on:</span>
          <div className="flex items-center gap-1 flex-1 justify-end">
            {(
              [
                { id: 'bright', label: 'Bright' },
                { id: 'dark', label: 'Dark' },
                { id: 'busy', label: 'Busy pattern' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onQuickTestWallpaper(opt.id)}
                className="min-h-[26px] px-2.5 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lock Screen Position Selector (visible in Lock Screen View) */}
      {viewMode === 'lockscreen' && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[11.5px] text-[var(--text-secondary)]">Card Position</span>
          <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
            {(['top', 'center', 'bottom'] as LockPosition[]).map((pos) => {
              const active = settings.lockPosition === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onChangeLockPosition(pos)}
                  className={`min-h-[30px] px-3 rounded-full text-[11px] font-medium capitalize transition-colors ${
                    active
                      ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {pos}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Mirror Preview Stage (scales smoothly per selected Device Preset) */}
      <div className="flex justify-center">
        <div
          className="relative rounded-[28px] overflow-hidden border border-[var(--glass-border)] shadow-[0_20px_50px_rgba(0,0,0,0.32)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.75)] flex flex-col justify-between transition-all duration-300 w-full"
          style={{
            maxWidth: `${activeDevice.width}px`,
            minHeight: `${activeDevice.height}px`,
          }}
        >
          <WallpaperSurface
            wallpaper={wallpaper}
            globalAutoContrast={settings.autoContrast}
            contrastStrength={settings.contrastStrength}
          />

          {/* Optional Safe Zone Overlays */}
          {settings.showSafeZones && (
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-2">
              <div className="h-[104px] rounded-2xl border border-dashed border-amber-300/75 bg-amber-400/10 flex items-end justify-center pb-1">
                <span className="text-[9.5px] font-semibold uppercase tracking-wider text-amber-200 bg-black/50 px-2 py-0.5 rounded-full">
                  Clock & Status Safe Zone
                </span>
              </div>
              <div className="h-[58px] rounded-2xl border border-dashed border-sky-300/75 bg-sky-400/10 flex items-start justify-center pt-1">
                <span className="text-[9.5px] font-semibold uppercase tracking-wider text-sky-200 bg-black/50 px-2 py-0.5 rounded-full">
                  Shortcuts Safe Zone
                </span>
              </div>
            </div>
          )}

          {/* Readability HUD Bar */}
          <div className="relative z-20 px-3 pt-2.5 flex items-center justify-between gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border backdrop-blur-md flex items-center gap-1 ${badgeToneClass}`}
            >
              {readabilityReport.readability === 'Low' && (
                <ShieldAlert className="w-3 h-3 shrink-0" />
              )}
              <span>
                Readability: {readabilityReport.readability} ({readabilityReport.contrastRatio}:1)
              </span>
            </span>

            {readabilityReport.readability !== 'Good' && (
              <button
                type="button"
                onClick={onFixReadability}
                className="min-h-[28px] px-2.5 rounded-full text-[10.5px] font-semibold shadow-sm flex items-center gap-1 shrink-0"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <Sparkles className="w-3 h-3" />
                <span>Fix readability</span>
              </button>
            )}
          </div>

          {viewMode === 'lockscreen' ? (
            /* Realistic Lock Screen Mock */
            <div className="relative z-10 flex-1 flex flex-col justify-between p-4 pt-2">
              <div className="flex flex-col items-center pt-1 select-none">
                <Lock className="w-3.5 h-3.5 text-white/80 mb-1 drop-shadow" />
                <div className="text-[11.5px] font-medium text-white/85 tracking-wide drop-shadow">
                  Thursday, December 17
                </div>
                <div className="text-[44px] font-semibold tracking-tight text-white leading-none mt-0.5 tabular-nums drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)]">
                  09:41
                </div>
              </div>

              <div className={`flex-1 flex flex-col gap-2 my-2 ${lockPositionJustify}`}>
                {settings.showOnLockScreen ? (
                  <BilingualCard
                    entry={currentEntry}
                    config={styleConfig}
                    contentLayout={settings.contentLayout}
                    entranceAnimation={settings.entranceAnimation}
                    reduceMotion={settings.reduceMotion}
                    accentColor={accentHex}
                    autoTextColor={readabilityReport.recommendedTextColor}
                    urduScale={settings.globalUrduScale}
                    englishScale={settings.globalEnglishScale}
                    highContrast={settings.highContrast}
                    compact
                  />
                ) : (
                  <div className="rounded-2xl bg-black/50 border border-white/15 p-3 text-center text-[11.5px] text-white/75">
                    Lock screen card hidden in Settings
                  </div>
                )}

                {settings.lockPosition !== 'bottom' && (
                  <div className="rounded-2xl bg-black/35 backdrop-blur-md border border-white/[0.15] px-3 py-2 flex items-center justify-between text-[11px] text-white/85">
                    <span>Sukhan · Next lock refresh in Rotation</span>
                    <span className="text-white/55">Now</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-2 pb-1">
                <span
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/85"
                >
                  <Flashlight className="w-4 h-4" />
                </span>
                <div className="h-1 w-24 rounded-full bg-white/45" />
                <span
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/85"
                >
                  <Camera className="w-4 h-4" />
                </span>
              </div>
            </div>
          ) : (
            /* Wallpaper View with Smooth Horizontal Snap-Scroll Feed */
            <div className="relative z-10 flex-1 flex flex-col justify-between">
              <div className="px-4 pt-2 flex items-center justify-between text-[11px] text-white/80">
                <button
                  type="button"
                  onClick={onOpenStyles}
                  className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 hover:border-white/35 transition-colors truncate max-w-[175px]"
                >
                  {styleName}
                </button>
                <span className="px-2.5 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/15 tabular-nums">
                  {currentIdx + 1} / {entries.length}
                </span>
              </div>

              <div
                ref={scrollRef}
                onScroll={handleHorizontalScroll}
                className={`flex items-center overflow-x-auto no-scrollbar snap-x snap-mandatory my-auto py-3 ${
                  currentEntry.pinned ? 'overflow-x-hidden' : ''
                }`}
              >
                {entries.map((item) => (
                  <div key={item.id} className="w-full shrink-0 snap-center px-4">
                    <BilingualCard
                      entry={item}
                      config={styleConfig}
                      contentLayout={settings.contentLayout}
                      entranceAnimation={settings.entranceAnimation}
                      reduceMotion={settings.reduceMotion}
                      accentColor={accentHex}
                      autoTextColor={readabilityReport.recommendedTextColor}
                      urduScale={settings.globalUrduScale}
                      englishScale={settings.globalEnglishScale}
                      highContrast={settings.highContrast}
                    />
                  </div>
                ))}
              </div>

              <div className="mx-3 mb-3 rounded-[18px] bg-black/50 backdrop-blur-xl border border-white/[0.15] px-3 py-2 flex items-center justify-between text-[11px] text-white/80">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous card"
                  className="min-w-[34px] min-h-[34px] rounded-full hover:bg-white/10 flex items-center justify-center text-white/90"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <span className="text-white/75 truncate px-1">
                  {currentEntry.pinned
                    ? 'Pinned — unpin to swipe freely'
                    : 'Swipe horizontally for next'}
                </span>

                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next card"
                  className="min-w-[34px] min-h-[34px] rounded-full hover:bg-white/10 flex items-center justify-center text-white/90"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Action Buttons: Next, Pin, Apply / Update */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onNext}
          className="min-h-[46px] px-3 rounded-2xl sukhan-glass hover:opacity-90 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 text-[13px] font-medium text-[var(--text-primary)] whitespace-nowrap"
        >
          <span>Next</span>
          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
        </button>

        <button
          type="button"
          onClick={() => onTogglePin(currentEntry.id)}
          aria-pressed={Boolean(currentEntry.pinned)}
          className="min-h-[46px] px-3 rounded-2xl border active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 text-[13px] font-medium whitespace-nowrap"
          style={
            currentEntry.pinned
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent)',
                }
              : {
                  backgroundColor: 'var(--glass-surface)',
                  borderColor: 'var(--glass-border)',
                  color: 'var(--text-primary)',
                }
          }
        >
          <Pin
            className={`w-3.5 h-3.5 ${
              currentEntry.pinned ? 'fill-current' : 'text-[var(--text-secondary)]'
            }`}
          />
          <span>{currentEntry.pinned ? 'Pinned' : 'Pin'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenApplySheet}
          className="min-h-[46px] px-3 rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap shadow-md"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-contrast)',
          }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Apply</span>
        </button>
      </div>

      {/* Subtle Applied Target Indicator */}
      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] px-1">
        <span>Active target: {appliedTargetLabel}</span>
        <span>{wallpaper.name}</span>
      </div>
    </div>
  );
};
