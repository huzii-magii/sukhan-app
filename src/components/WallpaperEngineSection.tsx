import React from 'react';
import {BatteryCharging, ImageDown, ImageUp, RefreshCw, Undo2, Wand2} from 'lucide-react';
import {ApplyTarget, AppSettings} from '../types/sukhan';
import {RotationStatus} from '../native/sukhan';

interface WallpaperEngineSectionProps {
  isNative: boolean;
  settings: AppSettings;
  status: RotationStatus | null;
  autoOn: boolean;
  queueStale: boolean;
  intervalLabel: string;
  coverageHours: number;
  originalSaved: boolean;
  busy: boolean;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRefreshQueue: () => void;
  onRestoreOriginal: () => void;
  onUseCurrentWallpaper: () => void;
  onOpenBatterySettings: () => void;
}

const TARGETS: {id: ApplyTarget; label: string}[] = [
  {id: 'lock', label: 'Lock screen'},
  {id: 'home', label: 'Home screen'},
  {id: 'both', label: 'Both'},
];

const GAPS: {min: number; label: string}[] = [
  {min: 0, label: 'Auto'},
  {min: 60, label: '1h'},
  {min: 120, label: '2h'},
  {min: 180, label: '3h'},
  {min: 360, label: '6h'},
  {min: 720, label: '12h'},
  {min: 1440, label: '1/day'},
];

function formatTime(ms: number): string {
  if (!ms) return '—';
  return new Date(ms).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
}

export const WallpaperEngineSection: React.FC<WallpaperEngineSectionProps> = ({
  isNative,
  settings,
  status,
  autoOn,
  queueStale,
  intervalLabel,
  coverageHours,
  originalSaved,
  busy,
  onUpdateSettings,
  onRefreshQueue,
  onRestoreOriginal,
  onUseCurrentWallpaper,
  onOpenBatterySettings,
}) => {
  const chip = (active: boolean) =>
    `min-h-[34px] px-3 rounded-full text-[11.5px] font-medium border transition-colors whitespace-nowrap ${
      active ? 'font-semibold' : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
    }`;
  const chipStyle = (active: boolean): React.CSSProperties | undefined =>
    active
      ? {backgroundColor: 'var(--accent)', borderColor: 'var(--accent)', color: 'var(--accent-contrast)'}
      : undefined;

  if (!isNative) {
    return (
      <section className="rounded-[24px] sukhan-glass p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4" style={{color: 'var(--accent)'}} />
          <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Wallpaper engine</h2>
        </div>
        <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
          Changing the phone wallpaper needs the Sukhan Android app. In a browser, you can design and
          preview every card, but the wallpaper itself cannot be set.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-[24px] sukhan-glass p-4 space-y-3.5">
      <div className="flex items-center gap-2">
        <Wand2 className="w-4 h-4" style={{color: 'var(--accent)'}} />
        <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Wallpaper engine</h2>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[var(--text-secondary)]">Change this screen</div>
        <div className="flex flex-wrap gap-1.5">
          {TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onUpdateSettings({applyTarget: t.id})}
              className={chip(settings.applyTarget === t.id)}
              style={chipStyle(settings.applyTarget === t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="text-[11.5px] text-[var(--text-secondary)]">Auto-change gap</div>
        <div className="flex flex-wrap gap-1.5">
          {GAPS.map((g) => (
            <button
              key={g.min}
              type="button"
              onClick={() => onUpdateSettings({changeEveryMin: g.min})}
              className={chip(settings.changeEveryMin === g.min)}
              style={chipStyle(settings.changeEveryMin === g.min)}
            >
              {g.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
          Auto works out the gap from your cards and their times per day. Now: {intervalLabel}.
        </p>
      </div>

      <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 text-[12px] leading-relaxed text-[var(--text-secondary)]">
        {autoOn && status?.enabled ? (
          <>
            <p className="font-semibold text-[var(--text-primary)]">Auto-change is on</p>
            <p>
              Next change at {formatTime(status.nextAt)} · {status.remaining} cards waiting
              {coverageHours > 0 ? ` · lasts about ${coverageHours}h` : ''}.
            </p>
            {queueStale && (
              <p className="mt-1" style={{color: 'var(--accent)'}}>
                You changed the look or the cards. Refresh to use the new look.
              </p>
            )}
            {status.remaining < 4 && (
              <p className="mt-1" style={{color: 'var(--accent)'}}>
                The queue is nearly empty. Open Refresh to add more.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="font-semibold text-[var(--text-primary)]">Auto-change is off</p>
            <p>
              Apply on Home sets one card. To change it through the day, choose Always Auto-Advance under
              Rotation Mode.
            </p>
          </>
        )}
      </div>

      {autoOn && (
        <button
          type="button"
          disabled={busy}
          onClick={onRefreshQueue}
          className="w-full min-h-[44px] rounded-full text-[13px] font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
          style={{backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)'}}
        >
          <RefreshCw className="w-4 h-4" />
          <span>Refresh queue now</span>
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={onUseCurrentWallpaper}
          className="min-h-[44px] px-3 rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          <ImageDown className="w-3.5 h-3.5" style={{color: 'var(--accent)'}} />
          <span>Use my wallpaper as background</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onRestoreOriginal}
          className="min-h-[44px] px-3 rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          <Undo2 className="w-3.5 h-3.5" style={{color: 'var(--accent)'}} />
          <span>Restore original wallpaper</span>
        </button>
      </div>
      <p className="text-[11px] text-[var(--text-muted)] flex items-start gap-1.5 leading-relaxed">
        <ImageUp className="w-3.5 h-3.5 shrink-0 mt-px" />
        <span>
          {originalSaved
            ? 'A copy of your own wallpaper is saved on this phone.'
            : 'No copy of your own wallpaper is saved yet. Sukhan saves one the first time you apply.'}
        </span>
      </p>

      <button
        type="button"
        onClick={onOpenBatterySettings}
        className="w-full min-h-[40px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5"
      >
        <BatteryCharging className="w-3.5 h-3.5" />
        <span>Auto-change not running? Check battery settings</span>
      </button>
    </section>
  );
};
