import React, { useMemo, useState } from 'react';
import { BookmarkPlus, ChevronDown, ChevronUp, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import { CONTENT_LAYOUT_OPTIONS, ENTRANCE_ANIMATION_OPTIONS } from '../data/wallpapersData';
import {
  AppSettings,
  BackgroundEffect,
  BorderStyleType,
  ContentLayoutType,
  CustomStyleConfig,
  EntranceAnimationType,
  SukhanEntry,
  TemplateStyle,
  TextAlignment,
  TextColorMode,
  WallpaperItem,
} from '../types/sukhan';
import { ReadabilityReport } from '../utils/contrastAnalysis';
import { BilingualCard } from './BilingualCard';
import { WallpaperSurface } from './WallpaperSurface';

interface StylesGalleryTabProps {
  templates: TemplateStyle[];
  myStyles: TemplateStyle[];
  selectedStyleId: string;
  customConfig: CustomStyleConfig;
  currentEntry: SukhanEntry;
  wallpaper: WallpaperItem;
  settings: AppSettings;
  accentHex: string;
  readabilityReport: ReadabilityReport;
  onSelectTemplate: (template: TemplateStyle) => void;
  onUpdateConfig: (patch: Partial<CustomStyleConfig>) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetStyle: () => void;
  onSaveMyStyle: (name: string) => void;
  onDeleteMyStyle: (id: string) => void;
}

const BORDER_SWATCHES = [
  { label: 'Gold', value: '#D4AF37' },
  { label: 'Ice Blue', value: '#93C5FD' },
  { label: 'Lavender', value: '#C4B5FD' },
  { label: 'White', value: '#FFFFFF' },
  { label: 'Emerald', value: '#34D399' },
  { label: 'Rose', value: '#FB7185' },
  { label: 'None', value: 'transparent' },
];

const BG_EFFECTS: { id: BackgroundEffect; label: string }[] = [
  { id: 'frosted-glass', label: 'Frosted Glass' },
  { id: 'clear-glass', label: 'Clear Glass' },
  { id: 'solid-color', label: 'Solid Color' },
  { id: 'linear-gradient', label: 'Linear Gradient' },
  { id: 'radial-glow', label: 'Radial Glow' },
  { id: 'aurora-mesh', label: 'Aurora Mesh' },
  { id: 'noise-grain', label: 'Noise/Grain' },
  { id: 'neon-glow', label: 'Neon Glow' },
  { id: 'soft-shadow', label: 'Soft Shadow' },
  { id: 'outline-only', label: 'Outline Only' },
  { id: 'paper-texture', label: 'Paper Texture' },
];

const BORDER_STYLES: BorderStyleType[] = ['solid', 'dashed', 'double', 'gradient'];

export const StylesGalleryTab: React.FC<StylesGalleryTabProps> = ({
  templates,
  myStyles,
  selectedStyleId,
  customConfig,
  currentEntry,
  wallpaper,
  settings,
  accentHex,
  readabilityReport,
  onSelectTemplate,
  onUpdateConfig,
  onUpdateSettings,
  onResetStyle,
  onSaveMyStyle,
  onDeleteMyStyle,
}) => {
  const [customizeOpen, setCustomizeOpen] = useState(true);
  const [styleNameInput, setStyleNameInput] = useState('');
  const [animReplayKey, setAnimReplayKey] = useState(0);

  const cardStyles = useMemo(() => templates.filter((t) => t.category === 'card'), [templates]);
  const bubbleStyles = useMemo(() => templates.filter((t) => t.category === 'bubble'), [templates]);
  const layoutStyles = useMemo(() => templates.filter((t) => t.category === 'layout'), [templates]);

  const activeTemplateName = useMemo(() => {
    const found = [...myStyles, ...templates].find((t) => t.id === selectedStyleId);
    return found?.name ?? 'Custom Style';
  }, [myStyles, templates, selectedStyleId]);

  const handleSave = () => {
    const finalName = styleNameInput.trim() || `My Style ${myStyles.length + 1}`;
    onSaveMyStyle(finalName);
    setStyleNameInput('');
  };

  const renderSectionGrid = (title: string, items: TemplateStyle[]) => (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">{title}</h2>
        <span className="text-[11px] text-[var(--text-muted)] tabular-nums">{items.length}</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {items.map((tpl) => {
          const selected = tpl.id === selectedStyleId;
          const cfg = tpl.config;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl)}
              className={`text-left rounded-[20px] overflow-hidden border transition-all ${
                selected
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] shadow-md'
                  : 'sukhan-glass hover:opacity-95'
              }`}
            >
              {/* Miniature Visual Swatch */}
              <div className="h-[68px] w-full bg-[#090B10]/90 flex items-center justify-center px-3 py-2">
                <div
                  className="w-full h-full flex flex-col justify-center px-2.5 py-1.5 relative overflow-hidden"
                  style={{
                    backgroundColor: cfg.bgColor,
                    borderRadius:
                      cfg.cardShape === 'bubble-left'
                        ? '12px 12px 12px 3px'
                        : cfg.cardShape === 'bubble-right'
                        ? '12px 12px 3px 12px'
                        : cfg.cardShape === 'orb' || cfg.cardShape === 'ribbon'
                        ? '999px'
                        : `${Math.min(14, cfg.cornerRadius)}px`,
                    borderWidth: `${Math.min(2, cfg.borderWidth)}px`,
                    borderStyle: cfg.borderStyle === 'gradient' ? 'solid' : cfg.borderStyle,
                    borderColor: cfg.borderColor,
                  }}
                >
                  <div
                    dir="rtl"
                    lang="ur"
                    className="font-urdu text-[13px] text-white/95 leading-none text-right"
                  >
                    سُخن
                  </div>
                  <div
                    className="mt-1.5 h-[3px] w-2/3 rounded-full opacity-75"
                    style={{ backgroundColor: tpl.accentColor }}
                  />
                </div>
              </div>

              <div className="px-3 py-2 bg-[var(--bg-elevated)]/70 border-t border-[var(--divider)]">
                <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">
                  {tpl.name}
                </div>
                <div className="text-[10px] text-[var(--text-secondary)] truncate">
                  {tpl.subtitle}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-1 pb-4">
      {/* Sticky Live Preview Header */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-1 pb-2.5 bg-[var(--bg-shell)]/92 backdrop-blur-xl border-b border-[var(--divider)]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h1 className="text-[17px] font-semibold tracking-tight text-[var(--text-primary)]">
              Styles Gallery
            </h1>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {activeTemplateName} · 50 templates
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCustomizeOpen((prev) => !prev)}
            className="min-h-[34px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-medium text-[var(--text-primary)] flex items-center gap-1"
          >
            <span>Customize</span>
            {customizeOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <div className="relative rounded-[22px] overflow-hidden border border-[var(--glass-border)] p-3">
          <WallpaperSurface
            wallpaper={wallpaper}
            globalAutoContrast={settings.autoContrast}
            contrastStrength={settings.contrastStrength}
          />
          <div className="relative z-10" key={animReplayKey}>
            <BilingualCard
              entry={currentEntry}
              config={customConfig}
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
          </div>
        </div>
      </div>

      {/* 5 Content Layouts & Card Entrance Animation Controls */}
      <section className="rounded-[24px] sukhan-glass p-4 space-y-3.5">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">Content Layout</h2>
            <span className="text-[10.5px] text-[var(--text-secondary)]">
              {CONTENT_LAYOUT_OPTIONS.find((l) => l.id === settings.contentLayout)?.label}
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {CONTENT_LAYOUT_OPTIONS.map((opt) => {
              const active = settings.contentLayout === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ contentLayout: opt.id as ContentLayoutType })
                  }
                  className={`min-h-[34px] px-3 rounded-full text-[11.5px] whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? 'font-semibold'
                      : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {CONTENT_LAYOUT_OPTIONS.find((l) => l.id === settings.contentLayout)?.desc}
          </p>
        </div>

        <div className="pt-2.5 border-t border-[var(--divider)] space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>Card Entrance Animation</span>
            </h2>
            <button
              type="button"
              onClick={() => setAnimReplayKey((k) => k + 1)}
              className="text-[11px] font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Replay
            </button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {ENTRANCE_ANIMATION_OPTIONS.map((anim) => {
              const active = settings.entranceAnimation === anim.id;
              return (
                <button
                  key={anim.id}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({
                      entranceAnimation: anim.id as EntranceAnimationType,
                    });
                    setAnimReplayKey((k) => k + 1);
                  }}
                  className={`min-h-[32px] px-3 rounded-full text-[11px] whitespace-nowrap shrink-0 border transition-colors ${
                    active
                      ? 'font-semibold'
                      : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent)',
                        }
                      : undefined
                  }
                >
                  {anim.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Customize Panel */}
      {customizeOpen && (
        <section className="rounded-[24px] sukhan-glass p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Live Customize
            </h2>
            <button
              type="button"
              onClick={onResetStyle}
              className="text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset to default</span>
            </button>
          </div>

          {/* Border Color Swatches + Custom Color Picker */}
          <div className="space-y-2">
            <div className="text-[11.5px] text-[var(--text-secondary)]">Border Color</div>
            <div className="flex items-center gap-2 flex-wrap">
              {BORDER_SWATCHES.map((sw) => {
                const active = customConfig.borderColor.toLowerCase() === sw.value.toLowerCase();
                return (
                  <button
                    key={sw.label}
                    type="button"
                    title={sw.label}
                    aria-label={`Border ${sw.label}`}
                    onClick={() => onUpdateConfig({ borderColor: sw.value })}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      active
                        ? 'scale-110 ring-2 ring-[var(--accent)]'
                        : 'border-[var(--glass-border)]'
                    }`}
                    style={{
                      background:
                        sw.value === 'transparent'
                          ? 'linear-gradient(135deg, transparent 45%, #EF4444 48%, #EF4444 52%, transparent 55%)'
                          : sw.value,
                    }}
                  />
                );
              })}
              <label className="flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11px] text-[var(--text-primary)] cursor-pointer">
                <input
                  type="color"
                  value={
                    customConfig.borderColor.startsWith('#') ? customConfig.borderColor : '#D4AF37'
                  }
                  onChange={(e) => onUpdateConfig({ borderColor: e.target.value })}
                  className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                />
                <span>Picker</span>
              </label>
            </div>
          </div>

          {/* Border Width & Border Style */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-[var(--text-secondary)]">Border Width</span>
              <span className="text-[var(--text-primary)] tabular-nums">
                {customConfig.borderWidth}px
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={0.5}
              value={customConfig.borderWidth}
              onChange={(e) => onUpdateConfig({ borderWidth: Number(e.target.value) })}
              className="w-full sukhan-range"
            />
            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {BORDER_STYLES.map((bs) => (
                <button
                  key={bs}
                  type="button"
                  onClick={() => onUpdateConfig({ borderStyle: bs })}
                  className={`min-h-[30px] rounded-full text-[11px] capitalize border transition-colors ${
                    customConfig.borderStyle === bs
                      ? 'font-semibold'
                      : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                  }`}
                  style={
                    customConfig.borderStyle === bs
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent)',
                        }
                      : undefined
                  }
                >
                  {bs}
                </button>
              ))}
            </div>
          </div>

          {/* Background Effect Selector */}
          <div className="space-y-2">
            <div className="text-[11.5px] text-[var(--text-secondary)]">Background Effect</div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {BG_EFFECTS.map((ef) => {
                const active = customConfig.bgEffect === ef.id;
                return (
                  <button
                    key={ef.id}
                    type="button"
                    onClick={() => onUpdateConfig({ bgEffect: ef.id })}
                    className={`min-h-[32px] px-3 rounded-full text-[11px] whitespace-nowrap shrink-0 border transition-colors ${
                      active
                        ? 'font-semibold'
                        : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
                    {ef.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Geometry & Surface Sliders */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Opacity</span>
                <span className="tabular-nums">{Math.round(customConfig.bgOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={customConfig.bgOpacity}
                onChange={(e) => onUpdateConfig({ bgOpacity: Number(e.target.value) })}
                className="w-full sukhan-range"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Blur</span>
                <span className="tabular-nums">{customConfig.blurIntensity}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                step={2}
                value={customConfig.blurIntensity}
                onChange={(e) => onUpdateConfig({ blurIntensity: Number(e.target.value) })}
                className="w-full sukhan-range"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Radius</span>
                <span className="tabular-nums">{customConfig.cornerRadius}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={36}
                step={2}
                value={customConfig.cornerRadius}
                onChange={(e) => onUpdateConfig({ cornerRadius: Number(e.target.value) })}
                className="w-full sukhan-range"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Padding</span>
                <span className="tabular-nums">{customConfig.padding}px</span>
              </div>
              <input
                type="range"
                min={10}
                max={32}
                step={2}
                value={customConfig.padding}
                onChange={(e) => onUpdateConfig({ padding: Number(e.target.value) })}
                className="w-full sukhan-range"
              />
            </div>

            <div className="space-y-1 col-span-2">
              <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Shadow Strength</span>
                <span className="tabular-nums">{customConfig.shadowStrength}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={customConfig.shadowStrength}
                onChange={(e) => onUpdateConfig({ shadowStrength: Number(e.target.value) })}
                className="w-full sukhan-range"
              />
            </div>
          </div>

          {/* Text Controls */}
          <div className="pt-2 border-t border-[var(--divider)] space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>Urdu Size</span>
                  <span className="tabular-nums">{customConfig.urduFontSize}px</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={36}
                  step={1}
                  value={customConfig.urduFontSize}
                  onChange={(e) => onUpdateConfig({ urduFontSize: Number(e.target.value) })}
                  className="w-full sukhan-range"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                  <span>English Size</span>
                  <span className="tabular-nums">{customConfig.englishFontSize}px</span>
                </div>
                <input
                  type="range"
                  min={11}
                  max={20}
                  step={0.5}
                  value={customConfig.englishFontSize}
                  onChange={(e) => onUpdateConfig({ englishFontSize: Number(e.target.value) })}
                  className="w-full sukhan-range"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1">
                {(['auto', 'light', 'gold', 'custom'] as TextColorMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateConfig({ textColorMode: mode })}
                    className={`min-h-[28px] px-2.5 rounded-full text-[11px] capitalize border ${
                      customConfig.textColorMode === mode
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)] font-semibold'
                        : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
                {customConfig.textColorMode === 'custom' && (
                  <input
                    type="color"
                    value={customConfig.customTextColor}
                    onChange={(e) => onUpdateConfig({ customTextColor: e.target.value })}
                    className="w-6 h-6 bg-transparent border-0 cursor-pointer"
                  />
                )}
              </div>

              <div className="flex items-center gap-1">
                {(['left', 'center', 'right'] as TextAlignment[]).map((al) => (
                  <button
                    key={al}
                    type="button"
                    onClick={() => onUpdateConfig({ alignment: al })}
                    className={`min-h-[28px] px-2.5 rounded-full text-[11px] capitalize border ${
                      customConfig.alignment === al
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)] font-semibold'
                        : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {al}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Save as My Style */}
          <div className="pt-2 border-t border-[var(--divider)] flex items-center gap-2">
            <input
              type="text"
              value={styleNameInput}
              onChange={(e) => setStyleNameInput(e.target.value)}
              placeholder="Name this custom style..."
              className="flex-1 h-10 px-3.5 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[40px] px-4 rounded-full text-[12px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save as My Style</span>
            </button>
          </div>
        </section>
      )}

      {/* My Saved Styles Row */}
      {myStyles.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">My Styles</h2>
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {myStyles.length}
            </span>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {myStyles.map((st) => {
              const selected = st.id === selectedStyleId;
              return (
                <div
                  key={st.id}
                  className={`shrink-0 w-[142px] rounded-2xl border p-2.5 transition-colors ${
                    selected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'sukhan-glass'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTemplate(st)}
                    className="w-full text-left"
                  >
                    <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                      {st.name}
                    </div>
                    <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                      {st.config.bgEffect}
                    </div>
                  </button>
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onDeleteMyStyle(st.id)}
                      aria-label={`Delete ${st.name}`}
                      className="p-1 text-[var(--text-muted)] hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* A) 20 Card Styles */}
      {renderSectionGrid('A · Card Styles', cardStyles)}

      {/* B) 20 Bubble Styles */}
      {renderSectionGrid('B · Bubble Styles', bubbleStyles)}

      {/* C) 10 Text-Layout Styles */}
      {renderSectionGrid('C · Text-Layout Styles', layoutStyles)}
    </div>
  );
};
