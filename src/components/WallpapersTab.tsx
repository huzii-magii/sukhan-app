import React, { useMemo, useRef, useState } from 'react';
import { Download, Move, RotateCcw, Trash2, Upload } from 'lucide-react';
import { WallpaperCategory, WallpaperItem } from '../types/sukhan';
import { WallpaperSurface } from './WallpaperSurface';

interface WallpapersTabProps {
  wallpapers: WallpaperItem[];
  selectedWallpaperId: string;
  onSelectWallpaper: (id: string) => void;
  onUpdateWallpaper: (id: string, patch: Partial<WallpaperItem>) => void;
  onUploadWallpapers: (files: FileList) => void;
  onRequestUploadPermission: (triggerPicker: () => void) => void;
  onRequestDeleteWallpaper: (wp: WallpaperItem) => void;
  onOpenDownloadSheet: () => void;
}

const CATEGORIES: ('All' | WallpaperCategory)[] = [
  'All',
  'Dark',
  'Gradient',
  'Nature-inspired',
  'Minimal',
  'Calligraphy-pattern',
  'Amoled Black',
  'Bright Test',
  'My Wallpapers',
];

export const WallpapersTab: React.FC<WallpapersTabProps> = ({
  wallpapers,
  selectedWallpaperId,
  onSelectWallpaper,
  onUpdateWallpaper,
  onUploadWallpapers,
  onRequestUploadPermission,
  onRequestDeleteWallpaper,
  onOpenDownloadSheet,
}) => {
  const [category, setCategory] = useState<'All' | WallpaperCategory>('All');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    initPosX: number;
    initPosY: number;
  }>({ dragging: false, startX: 0, startY: 0, initPosX: 50, initPosY: 50 });

  const selectedWallpaper = useMemo(
    () => wallpapers.find((w) => w.id === selectedWallpaperId) ?? wallpapers[0],
    [wallpapers, selectedWallpaperId]
  );

  const myWallpapers = useMemo(
    () => wallpapers.filter((w) => w.isUserUploaded),
    [wallpapers]
  );

  const filteredWallpapers = useMemo(() => {
    if (category === 'All') return wallpapers;
    if (category === 'My Wallpapers') return myWallpapers;
    return wallpapers.filter((w) => w.category === category);
  }, [wallpapers, myWallpapers, category]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      initPosX: selectedWallpaper.posX,
      initPosY: selectedWallpaper.posY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.dragging) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    const nextX = Math.max(0, Math.min(100, Math.round(dragStateRef.current.initPosX - dx * 0.45)));
    const nextY = Math.max(0, Math.min(100, Math.round(dragStateRef.current.initPosY - dy * 0.45)));
    onUpdateWallpaper(selectedWallpaper.id, { posX: nextX, posY: nextY });
  };

  const handlePointerUp = () => {
    dragStateRef.current.dragging = false;
  };

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-1 pb-4">
      {/* Header */}
      <div className="flex items-end justify-between gap-2">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
            Wallpapers
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {wallpapers.length} surfaces
            <span className="mx-1.5 opacity-60">·</span>
            {selectedWallpaper.name}
          </p>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          if (cat === 'My Wallpapers' && myWallpapers.length === 0) return null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'font-semibold'
                  : 'bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={
                active
                  ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                  : undefined
              }
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Per-Wallpaper Tools & Drag-to-Reposition Preview */}
      <section className="rounded-[24px] sukhan-glass p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
            {selectedWallpaper.name}
          </div>
          <button
            type="button"
            onClick={() =>
              onUpdateWallpaper(selectedWallpaper.id, {
                dim: 20,
                blur: 0,
                autoContrast: true,
                posX: 50,
                posY: 50,
              })
            }
            className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        </div>

        {/* Interactive Drag-to-Reposition Stage */}
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative h-[142px] rounded-2xl overflow-hidden border border-[var(--glass-border)] cursor-grab active:cursor-grabbing touch-none"
        >
          <WallpaperSurface wallpaper={selectedWallpaper} />
          <div className="relative z-10 h-full flex flex-col items-center justify-center pointer-events-none px-4 text-center">
            <div className="px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] text-white/90 flex items-center gap-1.5">
              <Move className="w-3.5 h-3.5" />
              <span>
                Drag to reposition ({selectedWallpaper.posX}%, {selectedWallpaper.posY}%)
              </span>
            </div>
          </div>
        </div>

        {/* Dim Overlay & Blur Sliders + Auto-Contrast */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Dim Overlay</span>
              <span className="tabular-nums">{selectedWallpaper.dim}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={85}
              step={5}
              value={selectedWallpaper.dim}
              onChange={(e) =>
                onUpdateWallpaper(selectedWallpaper.id, { dim: Number(e.target.value) })
              }
              className="w-full sukhan-range"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
              <span>Blur</span>
              <span className="tabular-nums">{selectedWallpaper.blur}px</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={selectedWallpaper.blur}
              onChange={(e) =>
                onUpdateWallpaper(selectedWallpaper.id, { blur: Number(e.target.value) })
              }
              className="w-full sukhan-range"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-[var(--divider)]">
          <div>
            <div className="text-[12.5px] font-medium text-[var(--text-primary)]">
              Auto-Contrast Scrim
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Enhance text readability behind card
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={selectedWallpaper.autoContrast}
            aria-label="Toggle wallpaper auto-contrast"
            onClick={() =>
              onUpdateWallpaper(selectedWallpaper.id, {
                autoContrast: !selectedWallpaper.autoContrast,
              })
            }
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
              selectedWallpaper.autoContrast
                ? ''
                : 'bg-[var(--chip-bg)] border-[var(--glass-border)]'
            }`}
            style={
              selectedWallpaper.autoContrast
                ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' }
                : undefined
            }
          >
            <span
              className={`inline-block h-4 w-4 rounded-full transition-transform ${
                selectedWallpaper.autoContrast
                  ? 'translate-x-6 bg-[var(--accent-contrast)]'
                  : 'translate-x-1 bg-[var(--text-secondary)]'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Action Tiles: Upload Your Own (Permission Explainer First) & Download More */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onUploadWallpapers(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => onRequestUploadPermission(() => fileInputRef.current?.click())}
          className="min-h-[54px] rounded-[20px] sukhan-glass hover:opacity-90 px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors"
        >
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Upload className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
              Upload your own
            </div>
            <div className="text-[10.5px] text-[var(--text-secondary)] truncate">
              Stays on device
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenDownloadSheet}
          className="min-h-[54px] rounded-[20px] sukhan-glass hover:opacity-90 px-3.5 py-2.5 flex items-center gap-2.5 text-left transition-colors"
        >
          <span className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
            <Download className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
              Download more
            </div>
            <div className="text-[10.5px] text-[var(--text-secondary)] truncate">
              Curated packs
            </div>
          </div>
        </button>
      </div>

      {/* My Wallpapers Section */}
      {myWallpapers.length > 0 && category !== 'My Wallpapers' && (
        <section className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              My Wallpapers
            </h2>
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {myWallpapers.length}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {myWallpapers.map((wp) => {
              const selected = wp.id === selectedWallpaper.id;
              return (
                <div
                  key={wp.id}
                  className={`relative h-[108px] rounded-2xl overflow-hidden border transition-all ${
                    selected
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                      : 'border-[var(--glass-border)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectWallpaper(wp.id)}
                    aria-label={`Select ${wp.name}`}
                    className="w-full h-full block"
                  >
                    <WallpaperSurface wallpaper={wp} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteWallpaper(wp)}
                    aria-label={`Delete ${wp.name}`}
                    className="absolute top-1.5 right-1.5 z-10 w-7 h-7 rounded-full bg-black/65 border border-white/15 flex items-center justify-center text-white/80 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Wallpaper Grid */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
            {category === 'All' ? 'All Wallpapers' : category}
          </h2>
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {filteredWallpapers.length}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {filteredWallpapers.map((wp) => {
            const selected = wp.id === selectedWallpaper.id;
            return (
              <div
                key={wp.id}
                className={`relative h-[126px] rounded-2xl overflow-hidden border transition-all ${
                  selected
                    ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] scale-[1.01]'
                    : 'border-[var(--glass-border)] hover:opacity-95'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectWallpaper(wp.id)}
                  className="w-full h-full relative text-left flex flex-col justify-end"
                >
                  <WallpaperSurface wallpaper={wp} />
                  <div className="relative z-10 px-2 py-1.5 bg-gradient-to-t from-black/85 via-black/45 to-transparent">
                    <div className="text-[10.5px] font-medium text-white truncate">{wp.name}</div>
                    <div className="text-[9px] text-white/60 truncate">{wp.category}</div>
                  </div>
                </button>
                {wp.isUserUploaded && (
                  <button
                    type="button"
                    onClick={() => onRequestDeleteWallpaper(wp)}
                    aria-label={`Delete ${wp.name}`}
                    className="absolute top-1.5 right-1.5 z-10 w-7 h-7 rounded-full bg-black/65 border border-white/15 flex items-center justify-center text-white/80 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
