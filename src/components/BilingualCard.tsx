import React from 'react';
import { Pin } from 'lucide-react';
import {
  ContentLayoutType,
  CustomStyleConfig,
  EntranceAnimationType,
  SukhanEntry,
} from '../types/sukhan';

interface BilingualCardProps {
  entry: SukhanEntry;
  config: CustomStyleConfig;
  contentLayout?: ContentLayoutType;
  entranceAnimation?: EntranceAnimationType;
  reduceMotion?: boolean;
  accentColor?: string;
  autoTextColor?: '#F8FAFC' | '#0E1116';
  urduScale?: number;
  englishScale?: number;
  highContrast?: boolean;
  compact?: boolean;
  showPinBadge?: boolean;
}

function hexToRgba(hexOrColor: string, opacity: number): string {
  if (!hexOrColor.startsWith('#')) return hexOrColor;
  const clean = hexOrColor.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(18, 22, 32, ${opacity})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const BilingualCard: React.FC<BilingualCardProps> = ({
  entry,
  config,
  contentLayout = 'word-focus',
  entranceAnimation = 'fade-up',
  reduceMotion = false,
  accentColor = '#D4AF37',
  autoTextColor = '#F8FAFC',
  urduScale = 1,
  englishScale = 1,
  highContrast = false,
  compact = false,
  showPinBadge = true,
}) => {
  const effectiveScale = compact ? 0.78 : 1;
  const urduSize = Math.round(config.urduFontSize * effectiveScale * urduScale);
  const englishSize = Math.round(config.englishFontSize * effectiveScale * englishScale * 10) / 10;
  const pad = Math.round(config.padding * (compact ? 0.72 : 1));

  // Background style from bgEffect
  const effectiveOpacity = highContrast ? Math.max(0.88, config.bgOpacity) : config.bgOpacity;
  const baseBg = hexToRgba(config.bgColor, effectiveOpacity);
  let backgroundStyle: React.CSSProperties = {};

  switch (config.bgEffect) {
    case 'clear-glass':
      backgroundStyle = {
        background: hexToRgba('#FFFFFF', Math.max(0.04, effectiveOpacity * 0.18)),
        backdropFilter: `blur(${Math.min(10, config.blurIntensity)}px)`,
        WebkitBackdropFilter: `blur(${Math.min(10, config.blurIntensity)}px)`,
      };
      break;
    case 'solid-color':
      backgroundStyle = { background: hexToRgba(config.bgColor, Math.max(0.8, effectiveOpacity)) };
      break;
    case 'linear-gradient':
      backgroundStyle = {
        background: `linear-gradient(145deg, ${hexToRgba(config.bgColor, effectiveOpacity)} 0%, rgba(10,12,18,${Math.min(0.96, effectiveOpacity + 0.18)}) 100%)`,
        backdropFilter: `blur(${config.blurIntensity}px)`,
        WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
      };
      break;
    case 'radial-glow':
      backgroundStyle = {
        background: `radial-gradient(circle at 50% 15%, ${hexToRgba(
          config.borderColor.startsWith('#') ? config.borderColor : accentColor,
          0.22
        )}, transparent 65%), ${baseBg}`,
        backdropFilter: `blur(${config.blurIntensity}px)`,
        WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
      };
      break;
    case 'aurora-mesh':
      backgroundStyle = {
        background: `radial-gradient(at 15% 20%, rgba(196,181,253,0.24), transparent 55%), radial-gradient(at 85% 80%, rgba(147,197,253,0.2), transparent 55%), ${baseBg}`,
        backdropFilter: `blur(${config.blurIntensity}px)`,
        WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
      };
      break;
    case 'noise-grain':
      backgroundStyle = {
        backgroundColor: hexToRgba(config.bgColor, effectiveOpacity),
        backgroundImage:
          'repeating-radial-gradient(circle at 0 0, rgba(255,255,255,0.03) 0, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)',
        backdropFilter: `blur(${config.blurIntensity}px)`,
        WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
      };
      break;
    case 'neon-glow':
    case 'soft-shadow':
      backgroundStyle = {
        background: hexToRgba(config.bgColor, Math.max(0.75, effectiveOpacity)),
        backdropFilter: `blur(${config.blurIntensity}px)`,
        WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
      };
      break;
    case 'outline-only':
      backgroundStyle = {
        background: 'rgba(10, 12, 18, 0.2)',
        backdropFilter: `blur(${Math.min(8, config.blurIntensity)}px)`,
        WebkitBackdropFilter: `blur(${Math.min(8, config.blurIntensity)}px)`,
      };
      break;
    case 'paper-texture':
      backgroundStyle = {
        backgroundColor: hexToRgba(config.bgColor, Math.max(0.86, effectiveOpacity)),
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
        backgroundSize: '18px 18px',
      };
      break;
    case 'frosted-glass':
    default:
      backgroundStyle = {
        background: hexToRgba(config.bgColor, effectiveOpacity * 0.68),
        backdropFilter: `blur(${config.blurIntensity}px)`,
        WebkitBackdropFilter: `blur(${config.blurIntensity}px)`,
      };
      break;
  }

  const borderVisible = config.borderWidth > 0 && config.borderColor !== 'transparent';
  const isGradientBorder = config.borderStyle === 'gradient' && borderVisible;
  const glowColor = config.borderColor.startsWith('#') ? config.borderColor : accentColor;

  const shadowValue =
    config.bgEffect === 'neon-glow'
      ? `0 0 ${14 + config.shadowStrength * 0.2}px ${hexToRgba(glowColor, 0.45)}, 0 12px 30px rgba(0,0,0,0.5)`
      : config.bgEffect === 'soft-shadow'
      ? `inset 0 1px 0 rgba(255,255,255,0.14), 0 ${Math.round(config.shadowStrength * 0.28)}px ${Math.round(
          config.shadowStrength * 0.65
        )}px rgba(0,0,0,0.72)`
      : `0 ${Math.round(config.shadowStrength * 0.22)}px ${Math.round(
          config.shadowStrength * 0.55
        )}px rgba(0,0,0,${(config.shadowStrength / 100) * 0.65})`;

  let borderRadiusCss = `${config.cornerRadius}px`;
  if (config.cardShape === 'bubble-left') {
    borderRadiusCss = `${config.cornerRadius}px ${config.cornerRadius}px ${config.cornerRadius}px 6px`;
  } else if (config.cardShape === 'bubble-right') {
    borderRadiusCss = `${config.cornerRadius}px ${config.cornerRadius}px 6px ${config.cornerRadius}px`;
  } else if (config.cardShape === 'bubble-cloud') {
    borderRadiusCss = `${config.cornerRadius + 8}px ${Math.max(12, config.cornerRadius - 6)}px ${
      config.cornerRadius + 8
    }px ${Math.max(12, config.cornerRadius - 6)}px`;
  } else if (config.cardShape === 'orb' || config.cardShape === 'ribbon') {
    borderRadiusCss = `${Math.max(28, config.cornerRadius)}px`;
  }

  // Adaptive Text Color
  const primaryTextColor =
    highContrast
      ? '#FFFFFF'
      : config.textColorMode === 'gold'
      ? '#F4DFA0'
      : config.textColorMode === 'custom'
      ? config.customTextColor
      : config.textColorMode === 'light'
      ? '#F8FAFC'
      : autoTextColor;

  const isDarkInkOnBright = primaryTextColor === '#0E1116';

  const secondaryTextColor =
    config.textColorMode === 'gold'
      ? 'rgba(212, 175, 55, 0.9)'
      : config.textColorMode === 'custom'
      ? hexToRgba(config.customTextColor, 0.78)
      : isDarkInkOnBright
      ? 'rgba(14, 17, 22, 0.68)'
      : 'rgba(255, 255, 255, 0.72)';

  const englishFontClass =
    config.fontVariant === 'editorial' ? 'font-editorial font-semibold' : 'font-sans-ui font-medium';

  const alignClass =
    config.alignment === 'center' ||
    config.layoutVariant === 'centered' ||
    config.layoutVariant === 'large-urdu' ||
    contentLayout === 'sher-focus'
      ? 'text-center items-center'
      : config.alignment === 'right' || config.layoutVariant === 'flush-right'
      ? 'text-right items-end'
      : 'text-left items-start';

  const urduAlignClass =
    config.alignment === 'center' ||
    config.layoutVariant === 'centered' ||
    config.layoutVariant === 'large-urdu' ||
    contentLayout === 'sher-focus'
      ? 'text-center'
      : config.alignment === 'left'
      ? 'text-left'
      : 'text-right';

  const animClass = reduceMotion
    ? ''
    : entranceAnimation === 'fade-up'
    ? 'card-anim-fade-up'
    : entranceAnimation === 'blur-in'
    ? 'card-anim-blur-in'
    : entranceAnimation === 'word-reveal'
    ? 'card-anim-word-reveal'
    : entranceAnimation === 'glow-pulse'
    ? 'card-anim-glow-pulse'
    : entranceAnimation === 'ink-spread'
    ? 'card-anim-ink-spread'
    : '';

  const outerWrapperStyle: React.CSSProperties = isGradientBorder
    ? {
        padding: `${config.borderWidth}px`,
        borderRadius: borderRadiusCss,
        background: `linear-gradient(135deg, ${glowColor}, rgba(255,255,255,0.22), ${accentColor})`,
        boxShadow: shadowValue,
      }
    : {};

  const cardSurfaceStyle: React.CSSProperties = {
    ...backgroundStyle,
    borderRadius: isGradientBorder ? `${Math.max(4, config.cornerRadius - config.borderWidth)}px` : borderRadiusCss,
    padding: `${pad}px`,
    boxShadow: isGradientBorder ? undefined : shadowValue,
    borderWidth: !isGradientBorder && borderVisible ? `${config.borderWidth}px` : '0px',
    borderStyle: !isGradientBorder && borderVisible ? config.borderStyle : 'none',
    borderColor: !isGradientBorder && borderVisible ? config.borderColor : 'transparent',
  };

  const renderAnimatedUrdu = (text: string, size: number) => {
    if (!reduceMotion && entranceAnimation === 'word-reveal') {
      const words = text.split(' ');
      return (
        <div
          dir="rtl"
          lang="ur"
          className={`font-urdu w-full whitespace-pre-line ${urduAlignClass}`}
          style={{ fontSize: `${size}px`, color: primaryTextColor }}
        >
          {words.map((w, i) => (
            <span
              key={`${w}-${i}`}
              className="word-reveal-token ml-1.5"
              style={{ animationDelay: `${i * 75}ms` }}
            >
              {w}
            </span>
          ))}
        </div>
      );
    }

    return (
      <div
        dir="rtl"
        lang="ur"
        className={`font-urdu w-full whitespace-pre-line ${
          entranceAnimation === 'glow-pulse' && !reduceMotion ? 'key-glow-word' : ''
        } ${urduAlignClass}`}
        style={{ fontSize: `${size}px`, color: primaryTextColor }}
      >
        {text}
      </div>
    );
  };

  const renderAnimatedEnglish = (text: string, size: number) => {
    if (!reduceMotion && entranceAnimation === 'word-reveal') {
      const words = text.split(' ');
      return (
        <p
          className={`${englishFontClass} w-full leading-[1.4]`}
          style={{ fontSize: `${size}px`, color: primaryTextColor }}
        >
          {words.map((w, i) => (
            <span
              key={`${w}-${i}`}
              className="word-reveal-token mr-1"
              style={{ animationDelay: `${i * 55}ms` }}
            >
              {w}
            </span>
          ))}
        </p>
      );
    }

    return (
      <p
        className={`${englishFontClass} w-full leading-[1.42]`}
        style={{ fontSize: `${size}px`, color: primaryTextColor }}
      >
        {text}
      </p>
    );
  };

  const isDualColumn = config.layoutVariant === 'dual-column';
  const isVerticalAccent = config.layoutVariant === 'vertical-accent';
  const isSplit = config.layoutVariant === 'split';

  return (
    <div key={`${entry.id}-${contentLayout}-${entranceAnimation}`} className={`relative w-full ${animClass}`}>
      <div style={outerWrapperStyle} className="relative transition-all duration-200">
        <div style={cardSurfaceStyle} className="relative overflow-hidden transition-all duration-200">
          {config.cardShape === 'ticket' && (
            <>
              <span
                aria-hidden="true"
                className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#0E1116] border border-white/15"
              />
              <span
                aria-hidden="true"
                className="absolute -right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-[#0E1116] border border-white/15"
              />
            </>
          )}

          {/* Header Metadata */}
          <div
            className="flex items-center justify-between gap-2 text-[11px] mb-1.5"
            style={{ color: secondaryTextColor }}
          >
            <span className="truncate">
              {entry.author}
              <span className="mx-1.5 opacity-60">·</span>
              {entry.mood}
            </span>
            {showPinBadge && entry.pinned && (
              <span
                className="inline-flex items-center gap-1 font-medium shrink-0"
                style={{ color: accentColor }}
              >
                <Pin className="w-3 h-3 fill-current" />
                <span>Pinned</span>
              </span>
            )}
          </div>

          {/* 5 CONTENT LAYOUTS */}
          {contentLayout === 'full-lesson' ? (
            <div className="space-y-1.5">
              {/* Tier 1: Urdu Word/Line */}
              {renderAnimatedUrdu(entry.urdu, Math.max(18, urduSize - 2))}
              <div className="text-[11px] italic" style={{ color: secondaryTextColor }}>
                {entry.romanized}
              </div>
              {/* Tier 2: Urdu Usage Sentence */}
              {entry.exampleUrdu && (
                <div
                  dir="rtl"
                  lang="ur"
                  className="font-urdu text-right text-[13.5px] opacity-90 pt-1 border-t"
                  style={{
                    color: primaryTextColor,
                    borderColor: hexToRgba(primaryTextColor, 0.12),
                  }}
                >
                  {entry.exampleUrdu}
                </div>
              )}
              {/* Tier 3 & 4: English & Usage Translation */}
              <div
                className="pt-1 border-t space-y-1"
                style={{ borderColor: hexToRgba(primaryTextColor, 0.12) }}
              >
                {renderAnimatedEnglish(entry.english, englishSize)}
                {!compact && (
                  <p className="text-[11.5px]" style={{ color: secondaryTextColor }}>
                    {entry.exampleEnglish || entry.note}
                  </p>
                )}
              </div>
            </div>
          ) : contentLayout === 'sher-focus' ? (
            <div className="flex flex-col items-center text-center py-1">
              {renderAnimatedUrdu(entry.urdu, Math.max(18, urduSize - 2))}
              <div
                className="w-12 border-t my-2"
                style={{ borderColor: hexToRgba(accentColor, 0.5) }}
              />
              {renderAnimatedEnglish(entry.english, Math.max(12.5, englishSize - 0.5))}
            </div>
          ) : contentLayout === 'quote-focus' ? (
            <div className={`flex flex-col ${alignClass} py-0.5`}>
              {renderAnimatedEnglish(`“${entry.english}”`, englishSize + 1)}
              <div
                dir="rtl"
                lang="ur"
                className={`font-urdu text-[15px] mt-1.5 w-full ${urduAlignClass}`}
                style={{ color: secondaryTextColor }}
              >
                {entry.urdu}
              </div>
              <span className="text-[11px] mt-1.5 font-medium" style={{ color: accentColor }}>
                — {entry.author}
              </span>
            </div>
          ) : contentLayout === 'slang-focus' ? (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className="text-[20px] font-bold tracking-tight"
                  style={{ color: accentColor }}
                >
                  {entry.romanized}
                </span>
                <span
                  dir="rtl"
                  lang="ur"
                  className="font-urdu text-[14px]"
                  style={{ color: primaryTextColor }}
                >
                  {entry.urdu}
                </span>
              </div>
              {renderAnimatedEnglish(entry.english, englishSize)}
              {!compact && (
                <div
                  className="rounded-2xl rounded-bl-sm px-3 py-2 text-[11.5px] border"
                  style={{
                    backgroundColor: hexToRgba(primaryTextColor, 0.08),
                    borderColor: hexToRgba(primaryTextColor, 0.14),
                    color: primaryTextColor,
                  }}
                >
                  {entry.exampleEnglish || entry.note}
                </div>
              )}
            </div>
          ) : isDualColumn ? (
            <div className="grid grid-cols-2 gap-3 items-center pt-1">
              <div className="text-left">
                {renderAnimatedEnglish(entry.english, Math.max(12, englishSize - 1))}
                <p className="text-[11px] italic mt-1" style={{ color: secondaryTextColor }}>
                  {entry.romanized}
                </p>
              </div>
              {renderAnimatedUrdu(entry.urdu, Math.max(16, urduSize - 3))}
            </div>
          ) : (
            /* Word Focus / Default Layout */
            <div className={`flex flex-col ${alignClass}`}>
              <div
                className={`w-full ${isVerticalAccent ? 'pl-3 border-l-2' : ''}`}
                style={isVerticalAccent ? { borderColor: accentColor } : undefined}
              >
                {renderAnimatedUrdu(entry.urdu, urduSize)}
                <p
                  className={`text-[11.5px] italic mt-0.5 ${
                    config.layoutVariant === 'lexicon' ? 'tracking-wide font-medium' : ''
                  }`}
                  style={{ color: secondaryTextColor }}
                >
                  {entry.romanized}
                </p>
              </div>

              {config.layoutVariant !== 'stacked-minimal' && (
                <div
                  className={`w-full my-2 ${isSplit ? 'border-t-2' : 'border-t'}`}
                  style={{ borderColor: hexToRgba(primaryTextColor, isSplit ? 0.22 : 0.12) }}
                />
              )}

              {renderAnimatedEnglish(entry.english, englishSize)}

              {!compact && config.layoutVariant !== 'stacked-minimal' && (
                <p
                  className={`mt-1.5 w-full leading-[1.45] ${
                    config.layoutVariant === 'footnote' ? 'text-[11px] opacity-80' : 'text-[12px]'
                  }`}
                  style={{ color: secondaryTextColor }}
                >
                  {entry.exampleEnglish || entry.note}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Speech Bubble Tail */}
      {(config.cardShape === 'bubble-left' || config.cardShape === 'bubble-right') && (
        <div
          aria-hidden="true"
          className={`w-3.5 h-3.5 -mt-[7px] rotate-45 ${
            config.cardShape === 'bubble-left' ? 'ml-6' : 'ml-auto mr-6'
          }`}
          style={{
            backgroundColor: hexToRgba(config.bgColor, Math.max(0.5, effectiveOpacity * 0.72)),
            borderRight: borderVisible
              ? `${Math.min(2, config.borderWidth)}px ${config.borderStyle} ${glowColor}`
              : undefined,
            borderBottom: borderVisible
              ? `${Math.min(2, config.borderWidth)}px ${config.borderStyle} ${glowColor}`
              : undefined,
          }}
        />
      )}
    </div>
  );
};
