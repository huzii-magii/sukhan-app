import React from 'react';
import {
  Bell,
  ChevronRight,
  Contrast,
  Download,
  FileText,
  Lock,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Type,
  WifiOff,
} from 'lucide-react';
import { ACCENT_THEMES } from '../data/wallpapersData';
import { AccentId, AppSettings, LockPosition } from '../types/sukhan';
import { LegalDocKind } from './LegalDocsSheet';

interface SettingsTabProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenTimingSheet: () => void;
  onCheckUpdates: () => void;
  onOpenNewPackSheet: () => void;
  onRequestNotificationToggle: (next: boolean) => void;
  onOpenLegalSheet: (kind: LegalDocKind) => void;
  onExportJson: () => void;
  onReplayOnboarding: () => void;
  engineSection?: React.ReactNode;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  settings,
  onUpdateSettings,
  onOpenTimingSheet,
  onCheckUpdates,
  onOpenNewPackSheet,
  onRequestNotificationToggle,
  onOpenLegalSheet,
  onExportJson,
  onReplayOnboarding,
  engineSection,
}) => {
  const ToggleSwitch = ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-200 ${
        checked ? '' : 'bg-[var(--chip-bg)] border-[var(--glass-border)]'
      }`}
      style={
        checked
          ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' }
          : undefined
      }
    >
      <span
        className={`inline-block h-5 w-5 rounded-full transition-transform duration-200 shadow-sm ${
          checked
            ? 'translate-x-6 bg-[var(--accent-contrast)]'
            : 'translate-x-1 bg-[var(--text-secondary)]'
        }`}
      />
    </button>
  );

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-1 pb-6">
      {/* Header + Offline Status Chip */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
            Settings
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Theme, typography, rotation, and privacy controls
          </p>
        </div>

        <span className="px-2.5 py-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[10.5px] font-medium text-[var(--text-secondary)] flex items-center gap-1 shrink-0">
          <WifiOff className="w-3 h-3" style={{ color: 'var(--accent)' }} />
          <span>Offline ready</span>
        </span>
      </div>

      {/* Appearance: Dark Mode / Light Mode + Accent Palette */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">Appearance</div>
          <span className="text-[11px] text-[var(--text-secondary)]">
            {settings.themeMode === 'dark' ? 'Obsidian Dark' : 'Daylight Pastel'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
          <button
            type="button"
            onClick={() => onUpdateSettings({ themeMode: 'dark' })}
            className={`min-h-[38px] rounded-full text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
              settings.themeMode === 'dark'
                ? 'font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={
              settings.themeMode === 'dark'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : undefined
            }
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark Mode</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ themeMode: 'light' })}
            className={`min-h-[38px] rounded-full text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
              settings.themeMode === 'light'
                ? 'font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={
              settings.themeMode === 'light'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : undefined
            }
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light Mode</span>
          </button>
        </div>

        <div className="space-y-2 pt-1 border-t border-[var(--divider)]">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-[var(--text-primary)]">
              Accent Palette
            </span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              {ACCENT_THEMES.find((a) => a.id === settings.accentId)?.name}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            {ACCENT_THEMES.map((theme) => {
              const active = settings.accentId === theme.id;
              const swatchHex = settings.themeMode === 'light' ? theme.lightHex : theme.hex;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onUpdateSettings({ accentId: theme.id as AccentId })}
                  aria-label={`Select ${theme.name} accent`}
                  className={`flex-1 min-h-[42px] rounded-2xl border flex items-center justify-center transition-all ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                      : 'bg-[var(--chip-bg)] border-[var(--glass-border)]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full shadow-xs"
                    style={{ backgroundColor: swatchHex }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Accessibility & Typography */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            Typography & Accessibility
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Urdu Scale</span>
              <span className="tabular-nums">{Math.round(settings.globalUrduScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.85}
              max={1.35}
              step={0.05}
              value={settings.globalUrduScale}
              onChange={(e) => onUpdateSettings({ globalUrduScale: Number(e.target.value) })}
              className="w-full sukhan-range"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
              <span>English Scale</span>
              <span className="tabular-nums">
                {Math.round(settings.globalEnglishScale * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.85}
              max={1.35}
              step={0.05}
              value={settings.globalEnglishScale}
              onChange={(e) => onUpdateSettings({ globalEnglishScale: Number(e.target.value) })}
              className="w-full sukhan-range"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--divider)]">
          <div>
            <div className="text-[13px] font-medium text-[var(--text-primary)]">
              High-Contrast Card Mode
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Boosts card opacity and crisp white text
            </div>
          </div>
          <ToggleSwitch
            checked={settings.highContrast}
            onChange={(next) => onUpdateSettings({ highContrast: next })}
            label="Toggle High-Contrast Card Mode"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--divider)]">
          <div>
            <div className="text-[13px] font-medium text-[var(--text-primary)]">Reduce Motion</div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Disables card entrance & reveal animations
            </div>
          </div>
          <ToggleSwitch
            checked={settings.reduceMotion}
            onChange={(next) => onUpdateSettings({ reduceMotion: next })}
            label="Toggle Reduce Motion"
          />
        </div>
      </section>

      {/* Rotation Mode: Active Only vs Always Auto-Advance */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-2.5">
        <div>
          <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Rotation Mode</h2>
          <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
            Active Only changes the wallpaper when you tap Apply. Always Auto-Advance changes it by
            itself through the day.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
          <button
            type="button"
            onClick={() => onUpdateSettings({ rotationMode: 'active-only' })}
            className={`min-h-[38px] px-2.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
              settings.rotationMode === 'active-only'
                ? 'font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={
              settings.rotationMode === 'active-only'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : undefined
            }
          >
            Active Only
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ rotationMode: 'always' })}
            className={`min-h-[38px] px-2.5 rounded-full text-[12px] font-medium transition-colors whitespace-nowrap ${
              settings.rotationMode === 'always'
                ? 'font-semibold'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
            style={
              settings.rotationMode === 'always'
                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                : undefined
            }
          >
            Always Auto-Advance
          </button>
        </div>
      </section>

      {/* Timing & Contrast Options Popup Trigger */}
      <button
        type="button"
        onClick={onOpenTimingSheet}
        className="w-full min-h-[56px] rounded-[24px] sukhan-glass border border-[var(--accent-border)] px-4 py-3 flex items-center justify-between gap-3 transition-all active:scale-[0.99]"
      >
        <div className="flex items-center gap-3 text-left">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Sliders className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Timing & Contrast Options
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              {settings.defaultFrequencyPerDay}×/24h · {settings.minRepeatGapHours}h gap ·{' '}
              {settings.defaultDurationSec}s · {settings.contrastStrength}% scrim
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
      </button>

      {/* Core Display & Fallback Toggles */}
      <section className="rounded-[24px] sukhan-glass divide-y divide-[var(--divider)]">
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
              <Contrast className="w-4 h-4" />
            </span>
            <div>
              <div className="text-[13.5px] font-medium text-[var(--text-primary)]">
                Auto-Contrast
              </div>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                Adaptive scrim behind Urdu & English cards.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={settings.autoContrast}
            onChange={(next) => onUpdateSettings({ autoContrast: next })}
            label="Toggle Auto-Contrast"
          />
        </div>

        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-violet-400 shrink-0 mt-0.5">
              <Bell className="w-4 h-4" />
            </span>
            <div>
              <div className="text-[13.5px] font-medium text-[var(--text-primary)]">
                Notification Fallback
              </div>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                Deliver quiet verse notifications when wallpaper pauses.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={settings.notificationFallback}
            onChange={(next) => onRequestNotificationToggle(next)}
            label="Toggle Notification Fallback"
          />
        </div>

        <div className="flex items-center justify-between gap-3 p-4">
          <div className="flex items-start gap-3 min-w-0">
            <span
              className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center shrink-0 mt-0.5"
              style={{ color: 'var(--accent)' }}
            >
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <div className="text-[13.5px] font-medium text-[var(--text-primary)]">
                Auto-Update Wallpapers
              </div>
              <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                Fetch new seasonal surfaces automatically.
              </p>
            </div>
          </div>
          <ToggleSwitch
            checked={settings.autoUpdateWallpapers}
            onChange={(next) => onUpdateSettings({ autoUpdateWallpapers: next })}
            label="Toggle Auto-Update Wallpapers"
          />
        </div>
      </section>

      {/* Auto-Update Content + Sub-options + New Pack Available Banner */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Auto-Update Content
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
              Offline — using installed content · {settings.lastUpdatedLabel}
            </div>
          </div>
          <ToggleSwitch
            checked={settings.autoUpdateContent}
            onChange={(next) => onUpdateSettings({ autoUpdateContent: next })}
            label="Toggle Auto-Update Content"
          />
        </div>

        {settings.autoUpdateContent && (
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
            <button
              type="button"
              onClick={() => onUpdateSettings({ updateNetwork: 'wifi-only' })}
              className={`min-h-[34px] rounded-full text-[11.5px] font-medium transition-colors ${
                settings.updateNetwork === 'wifi-only'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Wi-Fi only
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ updateNetwork: 'wifi-mobile' })}
              className={`min-h-[34px] rounded-full text-[11.5px] font-medium transition-colors ${
                settings.updateNetwork === 'wifi-mobile'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Wi-Fi + Mobile data
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onCheckUpdates}
          className="w-full min-h-[42px] rounded-full bg-[var(--chip-bg)] hover:opacity-90 border border-[var(--glass-border)] text-[12.5px] font-medium text-[var(--text-primary)] flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Check for updates now</span>
        </button>

        {settings.newPackAvailable && !settings.newPackDownloaded && (
          <div
            className="rounded-2xl border p-3 flex items-center justify-between gap-2.5"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                New pack available
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                Adabi Classical Addendum · 18 couplets
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenNewPackSheet}
              className="min-h-[36px] px-3 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 shrink-0"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
          </div>
        )}
      </section>

      {/* Lock Screen Preferences */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[var(--text-secondary)]" />
          <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Lock Screen</h2>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11.5px] text-[var(--text-secondary)]">Default Card Position</div>
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)]">
            {(['top', 'center', 'bottom'] as LockPosition[]).map((pos) => {
              const active = settings.lockPosition === pos;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onUpdateSettings({ lockPosition: pos })}
                  className={`min-h-[34px] rounded-full text-[11.5px] font-medium capitalize transition-colors ${
                    active ? 'font-semibold' : 'text-[var(--text-secondary)]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                      : undefined
                  }
                >
                  {pos}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--divider)]">
          <div>
            <div className="text-[13px] font-medium text-[var(--text-primary)]">
              Show on lock screen
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Render Sukhan card in Lock Screen View
            </div>
          </div>
          <ToggleSwitch
            checked={settings.showOnLockScreen}
            onChange={(next) => onUpdateSettings({ showOnLockScreen: next })}
            label="Toggle Show on lock screen"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-1 border-t border-[var(--divider)]">
          <div>
            <div className="text-[13px] font-medium text-[var(--text-primary)]">
              Refresh lock screen automatically
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Same as Always Auto-Advance. Follows your gap rules
            </div>
          </div>
          <ToggleSwitch
            checked={settings.refreshLockAutomatically}
            onChange={(next) => onUpdateSettings({ refreshLockAutomatically: next })}
            label="Toggle Refresh lock screen automatically"
          />
        </div>
      </section>

      {engineSection}

      {/* Privacy & Data Trust Section */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-3.5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent)' }} />
          <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            Privacy & Data
          </h2>
        </div>

        {/* Summary Card */}
        <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 text-[12px] text-[var(--text-secondary)] leading-relaxed">
          <p className="font-semibold text-[var(--text-primary)] mb-1">
            Offline-first. Zero tracking.
          </p>
          <p>
            No account required. Your words, custom wallpapers, and learning streak stay strictly on your phone.
          </p>
        </div>

        {/* Simple 3-Row Data Table */}
        <div className="rounded-2xl border border-[var(--glass-border)] overflow-hidden text-[11.5px] divide-y divide-[var(--divider)]">
          <div className="p-2.5 flex justify-between gap-2 bg-[var(--chip-bg)]">
            <span className="font-semibold text-[var(--text-primary)] shrink-0">
              Stored on device
            </span>
            <span className="text-[var(--text-secondary)] text-right">
              Custom items, styles, progress, streak, uploaded photos
            </span>
          </div>
          <div className="p-2.5 flex justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)] shrink-0">
              Sent over internet
            </span>
            <span className="text-[var(--text-secondary)] text-right">
              None (unless you tap Check updates)
            </span>
          </div>
          <div className="p-2.5 flex justify-between gap-2 bg-[var(--chip-bg)]">
            <span className="font-semibold text-[var(--text-primary)] shrink-0">
              Never collected
            </span>
            <span className="text-[var(--text-secondary)] text-right">
              Voice recordings, contacts, location, ad IDs
            </span>
          </div>
        </div>

        {/* Policy & Licenses Links */}
        <div className="divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
          {(
            [
              { kind: 'privacy', label: 'View full Privacy Policy' },
              { kind: 'terms', label: 'Terms of use' },
              { kind: 'licenses', label: 'About & licenses' },
            ] as const
          ).map((row) => (
            <button
              key={row.kind}
              type="button"
              onClick={() => onOpenLegalSheet(row.kind)}
              className="w-full min-h-[44px] flex items-center justify-between text-[12.5px] font-medium text-[var(--text-primary)]"
            >
              <span className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                <span>{row.label}</span>
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
            </button>
          ))}
        </div>

        {/* Local Data Actions */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="min-h-[42px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-semibold text-[var(--text-primary)] flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
            <span>Export my items</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLegalSheet('confirm-wipe-data')}
            className="min-h-[42px] px-3 rounded-full bg-rose-500/12 border border-rose-500/35 text-[11.5px] font-semibold text-rose-500 dark:text-rose-300 flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete local data</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onReplayOnboarding}
          className="w-full min-h-[40px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay 3-step Welcome Setup</span>
        </button>
      </section>
    </div>
  );
};
