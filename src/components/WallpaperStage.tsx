import React, {useEffect, useLayoutEffect, useRef} from 'react';
import {createPortal} from 'react-dom';
import {
  AppSettings,
  CustomStyleConfig,
  LockPosition,
  SukhanEntry,
  WallpaperItem,
} from '../types/sukhan';
import {BilingualCard} from './BilingualCard';
import {WallpaperSurface} from './WallpaperSurface';

export interface StageJob {
  id: number;
  entry: SukhanEntry;
  wallpaper: WallpaperItem;
}

export interface StageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface WallpaperStageProps {
  job: StageJob | null;
  /** Full phone screen size in CSS pixels. The picture gets exactly this shape. */
  screenWidth: number;
  screenHeight: number;
  styleConfig: CustomStyleConfig;
  settings: AppSettings;
  accentHex: string;
  autoTextColor: '#F8FAFC' | '#0E1116';
  position: LockPosition;
  cssVars: React.CSSProperties;
  onReady: (jobId: number, rect: StageRect) => void;
}

const FONT_CHECKS = [
  '400 28px "Noto Nastaliq Urdu"',
  '500 28px "Noto Nastaliq Urdu"',
  '600 28px "Noto Nastaliq Urdu"',
  '700 28px "Noto Nastaliq Urdu"',
  '400 16px "Plus Jakarta Sans"',
  '500 16px "Plus Jakarta Sans"',
  '600 16px "Plus Jakarta Sans"',
  '600 22px "Cormorant Garamond"',
  'italic 400 18px "Cormorant Garamond"',
];

async function waitUntilPainted(root: HTMLElement, sampleText: string): Promise<void> {
  try {
    await Promise.all(FONT_CHECKS.map((font) => document.fonts.load(font, sampleText)));
    await document.fonts.ready;
  } catch {
    // Fonts are already on the page. Carry on.
  }
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    images.map((img) =>
      img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : img.decode().catch(() => undefined),
    ),
  );
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  );
  // Give the screen one more moment to show the finished frame.
  await new Promise<void>((resolve) => window.setTimeout(resolve, 140));
}

/**
 * Draws the wallpaper and the card at the exact shape of the phone screen.
 * The native side copies these pixels, so the glass blur and fonts match the app preview.
 */
export const WallpaperStage: React.FC<WallpaperStageProps> = ({
  job,
  screenWidth,
  screenHeight,
  styleConfig,
  settings,
  accentHex,
  autoTextColor,
  position,
  cssVars,
  onReady,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useLayoutEffect(() => {
    if (!job) return undefined;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [job]);

  useEffect(() => {
    if (!job || !stageRef.current) return undefined;
    let cancelled = false;
    const root = stageRef.current;
    waitUntilPainted(root, `${job.entry.urdu} ${job.entry.english}`).then(() => {
      if (cancelled) return;
      const box = root.getBoundingClientRect();
      onReadyRef.current(job.id, {x: box.left, y: box.top, width: box.width, height: box.height});
    });
    return () => {
      cancelled = true;
    };
  }, [job]);

  if (!job) return null;

  const scale = Math.min(window.innerWidth / screenWidth, window.innerHeight / screenHeight);

  const justify =
    position === 'top' ? 'flex-start' : position === 'bottom' ? 'flex-end' : 'center';
  const paddingTop = position === 'top' ? screenHeight * 0.27 : position === 'center' ? screenHeight * 0.06 : 0;
  const paddingBottom = position === 'bottom' ? screenHeight * 0.17 : position === 'center' ? screenHeight * 0.04 : 0;

  return createPortal(
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: '#000',
        overflow: 'hidden',
        ...cssVars,
      }}
    >
      <div
        ref={stageRef}
        style={{
          position: 'absolute',
          top: 0,
          left: '50%',
          width: screenWidth,
          height: screenHeight,
          transform: `translateX(-50%) scale(${scale})`,
          transformOrigin: 'top center',
          overflow: 'hidden',
        }}
      >
        <WallpaperSurface
          wallpaper={job.wallpaper}
          globalAutoContrast={settings.autoContrast}
          contrastStrength={settings.contrastStrength}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: justify,
            padding: `${paddingTop}px 20px ${paddingBottom}px`,
          }}
        >
          <BilingualCard
            entry={job.entry}
            config={styleConfig}
            contentLayout={settings.contentLayout}
            entranceAnimation="none"
            reduceMotion
            accentColor={accentHex}
            autoTextColor={autoTextColor}
            urduScale={settings.globalUrduScale}
            englishScale={settings.globalEnglishScale}
            highContrast={settings.highContrast}
            showPinBadge={false}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
};
