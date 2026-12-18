import React from 'react';
import { WallpaperItem } from '../types/sukhan';

interface WallpaperSurfaceProps {
  wallpaper: WallpaperItem;
  globalAutoContrast?: boolean;
  contrastStrength?: number;
  className?: string;
}

export const WallpaperSurface: React.FC<WallpaperSurfaceProps> = ({
  wallpaper,
  globalAutoContrast = true,
  contrastStrength = 55,
  className = '',
}) => {
  const effectiveAutoContrast = wallpaper.autoContrast && globalAutoContrast;
  const dimAlpha = Math.min(0.88, Math.max(0, wallpaper.dim / 100));
  const scrimAlpha = effectiveAutoContrast ? (contrastStrength / 100) * 0.55 : 0;

  return (
    <div className={`absolute inset-0 overflow-hidden select-none ${className}`}>
      {/* Base Wallpaper Layer (CSS Gradient or Uploaded Image) */}
      <div
        className="absolute inset-0 transition-all duration-300"
        style={{
          background: wallpaper.imageUrl ? '#0B0D12' : wallpaper.backgroundCss,
          filter: wallpaper.blur > 0 ? `blur(${wallpaper.blur}px)` : undefined,
          transform: wallpaper.blur > 0 ? 'scale(1.06)' : undefined,
        }}
      >
        {wallpaper.imageUrl && (
          <img
            src={wallpaper.imageUrl}
            alt={wallpaper.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
            style={{
              objectPosition: `${wallpaper.posX}% ${wallpaper.posY}%`,
            }}
          />
        )}
      </div>

      {/* Procedural Vector Pattern Overlay */}
      {!wallpaper.imageUrl && wallpaper.patternType && wallpaper.patternType !== 'none' && (
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            transform: `translate(${(wallpaper.posX - 50) * 0.35}px, ${(wallpaper.posY - 50) * 0.35}px)`,
            filter: wallpaper.blur > 0 ? `blur(${Math.min(8, wallpaper.blur * 0.5)}px)` : undefined,
          }}
        >
          {wallpaper.patternType === 'lattice' && (
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id={`jaali-${wallpaper.id}`} width="48" height="48" patternUnits="userSpaceOnUse">
                  <path
                    d="M24 0 L48 24 L24 48 L0 24 Z M24 8 L40 24 L24 40 L8 24 Z"
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="0.8"
                  />
                  <circle cx="24" cy="24" r="2.2" fill="rgba(212,175,55,0.22)" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#jaali-${wallpaper.id})`} />
            </svg>
          )}

          {wallpaper.patternType === 'arch' && (
            <svg
              className="w-full h-full"
              viewBox="0 0 390 760"
              preserveAspectRatio="xMidYMid slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M55 760 V300 C55 150 195 95 195 95 C195 95 335 150 335 300 V760"
                fill="none"
                stroke="rgba(212,175,55,0.28)"
                strokeWidth="1.2"
              />
              <path
                d="M85 760 V315 C85 185 195 140 195 140 C195 140 305 185 305 315 V760"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="0.9"
              />
            </svg>
          )}

          {wallpaper.patternType === 'dots' && (
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id={`dots-${wallpaper.id}`} width="22" height="22" patternUnits="userSpaceOnUse">
                  <circle cx="3" cy="3" r="1" fill="rgba(255,255,255,0.2)" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#dots-${wallpaper.id})`} />
            </svg>
          )}

          {wallpaper.patternType === 'grid' && (
            <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id={`grid-${wallpaper.id}`} width="32" height="32" patternUnits="userSpaceOnUse">
                  <path
                    d="M 32 0 L 0 0 0 32"
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="0.8"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill={`url(#grid-${wallpaper.id})`} />
            </svg>
          )}

          {wallpaper.patternType === 'waves' && (
            <svg
              className="w-full h-full"
              viewBox="0 0 390 760"
              preserveAspectRatio="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M0 520 Q 110 475 210 525 T 390 505 L 390 760 L 0 760 Z"
                fill="rgba(255,255,255,0.06)"
              />
              <path
                d="M0 585 Q 130 545 245 590 T 390 565 L 390 760 L 0 760 Z"
                fill="rgba(0,0,0,0.32)"
              />
              <path
                d="M0 645 Q 100 615 215 655 T 390 630 L 390 760 L 0 760 Z"
                fill="rgba(0,0,0,0.45)"
              />
            </svg>
          )}

          {wallpaper.patternType === 'calligraphy' && (
            <svg
              className="w-full h-full"
              viewBox="0 0 390 760"
              preserveAspectRatio="xMidYMid slice"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M40 180 C120 120 260 240 350 160 M30 350 C140 280 230 430 360 320 M45 540 C130 480 265 595 345 510"
                fill="none"
                stroke="rgba(212,175,55,0.22)"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="195" cy="240" r="3" fill="rgba(212,175,55,0.25)" />
              <circle cx="290" cy="410" r="2.5" fill="rgba(255,255,255,0.2)" />
            </svg>
          )}
        </div>
      )}

      {/* Per-Wallpaper Dim Overlay + Auto-Contrast Scrim */}
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-200"
        style={{
          background:
            scrimAlpha > 0
              ? `linear-gradient(180deg, rgba(0,0,0,${Math.min(0.9, dimAlpha + scrimAlpha * 0.55)}) 0%, rgba(0,0,0,${Math.min(0.9, dimAlpha + scrimAlpha * 0.35)}) 50%, rgba(0,0,0,${Math.min(0.92, dimAlpha + scrimAlpha * 0.85)}) 100%)`
              : `rgba(0,0,0,${dimAlpha})`,
        }}
      />
    </div>
  );
};
