import { CustomStyleConfig, WallpaperItem } from '../types/sukhan';

export interface ReadabilityReport {
  luminance: number; // 0..1 behind card
  contrastRatio: number;
  readability: 'Good' | 'Fair' | 'Low';
  recommendedTextColor: '#F8FAFC' | '#0E1116';
}

function relativeLuminance(r: number, g: number, b: number): number {
  const srgb = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(l1: number, l2: number): number {
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function parseCssColors(css: string): [number, number, number][] {
  const matches = css.match(/#[0-9a-fA-F]{6}/g) || [];
  const rgbList: [number, number, number][] = [];
  for (const hex of matches) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    if (!Number.isNaN(num)) {
      rgbList.push([(num >> 16) & 255, (num >> 8) & 255, num & 255]);
    }
  }
  return rgbList.length > 0 ? rgbList : [[14, 17, 22]];
}

export async function analyzeWallpaperReadability(
  wallpaper: WallpaperItem,
  cardConfig: CustomStyleConfig,
  globalAutoContrast: boolean,
  contrastStrength: number
): Promise<ReadabilityReport> {
  let avgLum = 0.04;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      if (wallpaper.imageUrl) {
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            ctx.drawImage(img, 0, 0, 48, 48);
            resolve();
          };
          img.onerror = () => {
            ctx.fillStyle = '#0E1116';
            ctx.fillRect(0, 0, 48, 48);
            resolve();
          };
          img.src = wallpaper.imageUrl!;
        });
      } else {
        const colors = parseCssColors(wallpaper.backgroundCss);
        const grad = ctx.createLinearGradient(0, 0, 0, 48);
        colors.forEach((rgb, idx) => {
          const stop = colors.length === 1 ? 0 : idx / (colors.length - 1);
          grad.addColorStop(stop, `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`);
        });
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 48, 48);
      }

      // Apply dim + autoContrast scrim onto canvas sample
      const effectiveDim = Math.min(0.88, wallpaper.dim / 100);
      const scrim =
        wallpaper.autoContrast && globalAutoContrast ? (contrastStrength / 100) * 0.45 : 0;
      const darkCover = Math.min(0.92, effectiveDim + scrim);
      if (darkCover > 0) {
        ctx.fillStyle = `rgba(0,0,0,${darkCover})`;
        ctx.fillRect(0, 0, 48, 48);
      }

      // Blend card background tint onto center zone
      const cardAlpha =
        cardConfig.bgEffect === 'outline-only'
          ? 0.12
          : cardConfig.bgEffect === 'clear-glass'
          ? cardConfig.bgOpacity * 0.18
          : cardConfig.bgOpacity * 0.65;
      const cardColors = parseCssColors(cardConfig.bgColor);
      const c = cardColors[0];
      ctx.fillStyle = `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${cardAlpha})`;
      ctx.fillRect(6, 12, 36, 24);

      const data = ctx.getImageData(8, 14, 32, 20).data;
      let totalLum = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        totalLum += relativeLuminance(data[i], data[i + 1], data[i + 2]);
      }
      avgLum = totalLum / Math.max(1, pixels);
    }
  } catch {
    avgLum = 0.05;
  }

  // Pattern penalty if bright busy pattern without strong card opacity
  const busyPenalty =
    wallpaper.patternType && wallpaper.patternType !== 'none' && cardConfig.bgOpacity < 0.45
      ? 0.75
      : 1;

  const lightContrast = contrastRatio(1.0, avgLum) * busyPenalty;
  const darkContrast = contrastRatio(avgLum, 0.01) * busyPenalty;

  const useDarkText =
    cardConfig.textColorMode === 'auto' && darkContrast > lightContrast && avgLum > 0.36;

  const activeContrast = useDarkText ? darkContrast : lightContrast;
  const rounded = Math.round(activeContrast * 10) / 10;

  const readability: ReadabilityReport['readability'] =
    rounded >= 5.2 ? 'Good' : rounded >= 3.4 ? 'Fair' : 'Low';

  return {
    luminance: avgLum,
    contrastRatio: rounded,
    readability,
    recommendedTextColor: useDarkText ? '#0E1116' : '#F8FAFC',
  };
}
