import {
  AccentId,
  AppSettings,
  ContentLayoutType,
  DevicePreset,
  EntranceAnimationType,
  WallpaperItem,
  WallpaperPack,
} from '../types/sukhan';

export const ACCENT_THEMES: {
  id: AccentId;
  name: string;
  hex: string;
  lightHex: string;
  contrastHex: string;
  lightContrastHex: string;
  soft: string;
  border: string;
}[] = [
  {
    id: 'gold',
    name: 'Muted Gold',
    hex: '#D4AF37',
    lightHex: '#B48A1E',
    contrastHex: '#0E1116',
    lightContrastHex: '#FFFFFF',
    soft: 'rgba(212, 175, 55, 0.16)',
    border: 'rgba(212, 175, 55, 0.48)',
  },
  {
    id: 'lavender',
    name: 'Soft Lavender',
    hex: '#C4B5FD',
    lightHex: '#7C3AED',
    contrastHex: '#0E1116',
    lightContrastHex: '#FFFFFF',
    soft: 'rgba(196, 181, 253, 0.16)',
    border: 'rgba(196, 181, 253, 0.48)',
  },
  {
    id: 'ice',
    name: 'Ice Blue',
    hex: '#93C5FD',
    lightHex: '#2563EB',
    contrastHex: '#0E1116',
    lightContrastHex: '#FFFFFF',
    soft: 'rgba(147, 197, 253, 0.16)',
    border: 'rgba(147, 197, 253, 0.48)',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    hex: '#34D399',
    lightHex: '#059669',
    contrastHex: '#0E1116',
    lightContrastHex: '#FFFFFF',
    soft: 'rgba(52, 211, 153, 0.16)',
    border: 'rgba(52, 211, 153, 0.48)',
  },
  {
    id: 'rose',
    name: 'Dusty Rose',
    hex: '#FB7185',
    lightHex: '#E11D48',
    contrastHex: '#0E1116',
    lightContrastHex: '#FFFFFF',
    soft: 'rgba(251, 113, 133, 0.16)',
    border: 'rgba(251, 113, 133, 0.48)',
  },
];

export const DEVICE_PRESETS: DevicePreset[] = [
  { id: 'small', label: 'Small (360×640)', width: 320, height: 420 },
  { id: 'standard', label: 'Standard (390×844)', width: 358, height: 468 },
  { id: 'tall', label: 'Tall (412×915)', width: 364, height: 506 },
  { id: 'tablet', label: 'Tablet Narrow (600w)', width: 374, height: 440 },
];

export const CONTENT_LAYOUT_OPTIONS: {
  id: ContentLayoutType;
  label: string;
  desc: string;
}[] = [
  { id: 'word-focus', label: 'Word focus', desc: 'Big Urdu word, English below, 1 short sentence' },
  { id: 'full-lesson', label: 'Full lesson', desc: 'Word → Urdu sentence → English → translation tiers' },
  { id: 'sher-focus', label: 'Sher focus', desc: 'Two-line sher with a small meaning line' },
  { id: 'quote-focus', label: 'Quote focus', desc: 'Quote + author, minimal' },
  { id: 'slang-focus', label: 'Slang focus', desc: 'Term + meaning + one example chat bubble' },
];

export const ENTRANCE_ANIMATION_OPTIONS: {
  id: EntranceAnimationType;
  label: string;
}[] = [
  { id: 'fade-up', label: 'Fade-up' },
  { id: 'blur-in', label: 'Soft blur-in' },
  { id: 'word-reveal', label: 'Word-by-word reveal' },
  { id: 'glow-pulse', label: 'Gentle glow pulse' },
  { id: 'ink-spread', label: 'Ink-spread reveal' },
  { id: 'none', label: 'None' },
];

const mkWp = (
  id: string,
  name: string,
  category: WallpaperItem['category'],
  backgroundCss: string,
  patternType: WallpaperItem['patternType'] = 'none',
  dim = 20
): WallpaperItem => ({
  id,
  name,
  category,
  backgroundCss,
  patternType,
  dim,
  blur: 0,
  autoContrast: true,
  posX: 50,
  posY: 50,
});

export const BUILTIN_WALLPAPERS: WallpaperItem[] = [
  // DARK (5)
  mkWp(
    'w-dark-obsidian',
    'Obsidian Arch',
    'Dark',
    'radial-gradient(circle at 50% 18%, rgba(212,175,55,0.16), transparent 45%), linear-gradient(175deg, #161922 0%, #0E1116 60%, #191612 100%)',
    'arch'
  ),
  mkWp(
    'w-dark-ink',
    'Midnight Ink',
    'Dark',
    'radial-gradient(circle at 75% 28%, rgba(147,197,253,0.14), transparent 50%), linear-gradient(160deg, #10141E 0%, #0B0D12 72%, #191710 100%)',
    'waves'
  ),
  mkWp(
    'w-dark-slate',
    'Basalt Shadow',
    'Dark',
    'radial-gradient(circle at 25% 75%, rgba(196,181,253,0.12), transparent 50%), linear-gradient(180deg, #171A21 0%, #0E1015 100%)',
    'none'
  ),
  mkWp(
    'w-dark-nocturne',
    'Charcoal Velvet',
    'Dark',
    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.08), transparent 55%), linear-gradient(180deg, #14171E 0%, #090B0F 100%)',
    'dots'
  ),
  mkWp(
    'w-dark-bronze',
    'Smoked Bronze',
    'Dark',
    'radial-gradient(circle at 60% 35%, rgba(212,175,55,0.18), transparent 52%), linear-gradient(170deg, #1B1610 0%, #0E1014 75%)',
    'none'
  ),

  // GRADIENT (5)
  mkWp(
    'w-grad-aurora',
    'Twilight Mesh',
    'Gradient',
    'radial-gradient(at 18% 20%, rgba(196,181,253,0.28) 0px, transparent 52%), radial-gradient(at 82% 72%, rgba(147,197,253,0.22) 0px, transparent 55%), linear-gradient(165deg, #131626 0%, #0E1116 100%)'
  ),
  mkWp(
    'w-grad-amber',
    'Saffron Dusk',
    'Gradient',
    'radial-gradient(at 78% 18%, rgba(212,175,55,0.26) 0px, transparent 52%), radial-gradient(at 20% 80%, rgba(251,113,133,0.14) 0px, transparent 50%), linear-gradient(180deg, #181316 0%, #0E1116 100%)'
  ),
  mkWp(
    'w-grad-indigo',
    'Deep Indigo',
    'Gradient',
    'linear-gradient(155deg, #1C2541 0%, #111629 48%, #0A0D14 100%)'
  ),
  mkWp(
    'w-grad-emerald',
    'Mughal Jade',
    'Gradient',
    'radial-gradient(at 30% 25%, rgba(52,211,153,0.18) 0px, transparent 50%), linear-gradient(170deg, #0E1C1A 0%, #0B0F13 75%)'
  ),
  mkWp(
    'w-grad-plum',
    'Kashmir Plum',
    'Gradient',
    'radial-gradient(at 65% 30%, rgba(196,181,253,0.2) 0px, transparent 55%), linear-gradient(165deg, #211628 0%, #0E1116 80%)'
  ),

  // NATURE-INSPIRED (5)
  mkWp(
    'w-nat-horizon',
    'Dusk Ridge',
    'Nature-inspired',
    'linear-gradient(180deg, #131628 0%, #26223A 42%, #19202D 68%, #0B0E14 100%)',
    'waves'
  ),
  mkWp(
    'w-nat-moonlit',
    'Moonlit Lake',
    'Nature-inspired',
    'radial-gradient(circle at 72% 18%, rgba(226,232,240,0.22) 0%, rgba(147,197,253,0.08) 18%, transparent 45%), linear-gradient(180deg, #0F1724 0%, #0B1119 100%)',
    'waves'
  ),
  mkWp(
    'w-nat-forest',
    'Pine Mist',
    'Nature-inspired',
    'radial-gradient(circle at 50% 25%, rgba(52,211,153,0.12), transparent 55%), linear-gradient(180deg, #0F1A17 0%, #0B1012 100%)',
    'none'
  ),
  mkWp(
    'w-nat-desert',
    'Thar Night',
    'Nature-inspired',
    'radial-gradient(circle at 30% 22%, rgba(212,175,55,0.16), transparent 48%), linear-gradient(180deg, #1C1712 0%, #101116 70%, #0A0B0E 100%)',
    'waves'
  ),
  mkWp(
    'w-nat-rain',
    'Monsoon Slate',
    'Nature-inspired',
    'radial-gradient(circle at 50% 10%, rgba(147,197,253,0.18), transparent 50%), linear-gradient(180deg, #141D29 0%, #0C1016 100%)',
    'dots'
  ),

  // MINIMAL (4)
  mkWp(
    'w-min-studio',
    'Studio Slate',
    'Minimal',
    'radial-gradient(circle at 50% 30%, #1B202B 0%, #0E1116 75%)',
    'none'
  ),
  mkWp(
    'w-min-grid',
    'Drafting Grid',
    'Minimal',
    'linear-gradient(180deg, #12161E 0%, #0D1016 100%)',
    'grid'
  ),
  mkWp(
    'w-min-dots',
    'Folio Dots',
    'Minimal',
    'linear-gradient(175deg, #14171F 0%, #0E1116 100%)',
    'dots'
  ),
  mkWp(
    'w-min-horizon',
    'Quiet Line',
    'Minimal',
    'linear-gradient(180deg, #161A22 0%, #101319 50%, #0D1015 50.5%, #0E1116 100%)',
    'none'
  ),

  // CALLIGRAPHY-PATTERN (5)
  mkWp(
    'w-cal-jaali',
    'Mughal Jaali',
    'Calligraphy-pattern',
    'radial-gradient(circle at 50% 30%, rgba(212,175,55,0.12), transparent 55%), linear-gradient(180deg, #14161D 0%, #0C0E13 100%)',
    'lattice'
  ),
  mkWp(
    'w-cal-nastaliq',
    'Diwan Script',
    'Calligraphy-pattern',
    'radial-gradient(circle at 50% 50%, rgba(212,175,55,0.09), transparent 60%), linear-gradient(170deg, #13151B 0%, #0B0D11 100%)',
    'calligraphy'
  ),
  mkWp(
    'w-cal-mihrab',
    'Arch & Lattice',
    'Calligraphy-pattern',
    'linear-gradient(180deg, #111622 0%, #0B0E15 100%)',
    'arch'
  ),
  mkWp(
    'w-cal-goldleaf',
    'Gold Manuscript',
    'Calligraphy-pattern',
    'radial-gradient(circle at 50% 25%, rgba(212,175,55,0.16), transparent 52%), linear-gradient(180deg, #18140E 0%, #0D0E12 100%)',
    'calligraphy'
  ),
  mkWp(
    'w-cal-courtyard',
    'Silver Lattice',
    'Calligraphy-pattern',
    'radial-gradient(circle at 70% 20%, rgba(147,197,253,0.14), transparent 52%), linear-gradient(180deg, #111722 0%, #0C0F14 100%)',
    'lattice'
  ),

  // AMOLED BLACK (4)
  mkWp('w-amoled-pure', 'Pure Pitch Black', 'Amoled Black', '#000000', 'none', 0),
  mkWp(
    'w-amoled-gold-rim',
    'OLED Gold Halo',
    'Amoled Black',
    'radial-gradient(circle at 50% 15%, rgba(212,175,55,0.12), transparent 45%), #000000',
    'none',
    0
  ),
  mkWp(
    'w-amoled-ice-rim',
    'OLED Moonlight',
    'Amoled Black',
    'radial-gradient(circle at 50% 85%, rgba(147,197,253,0.1), transparent 45%), #000000',
    'none',
    0
  ),
  mkWp('w-amoled-lattice', 'OLED Geometry', 'Amoled Black', '#000000', 'lattice', 0),

  // BRIGHT TEST (2) — for quick contrast/readability testing
  mkWp(
    'w-bright-pastel',
    'Morning Cream (Bright Test)',
    'Bright Test',
    'radial-gradient(at 20% 20%, #E7F5EA 0%, transparent 55%), radial-gradient(at 80% 80%, #EAE5FA 0%, transparent 55%), linear-gradient(180deg, #F8FAFC 0%, #EEF2F6 100%)',
    'none',
    0
  ),
  mkWp(
    'w-busy-pattern',
    'Busy Courtyard (Pattern Test)',
    'Bright Test',
    'radial-gradient(circle at 50% 40%, #D99B52 0%, #5F4B8B 55%, #1E293B 100%)',
    'lattice',
    5
  ),
];

export const CURATED_ONBOARDING_COMBOS: {
  id: string;
  label: string;
  subtitle: string;
  wallpaperId: string;
  styleId: string;
  contentLayout: ContentLayoutType;
}[] = [
  {
    id: 'combo-1',
    label: 'Obsidian Gold',
    subtitle: 'Gold Border · Obsidian Arch',
    wallpaperId: 'w-dark-obsidian',
    styleId: 'c02-gold-border',
    contentLayout: 'word-focus',
  },
  {
    id: 'combo-2',
    label: 'Twilight Bubble',
    subtitle: 'Lavender Whisper · Twilight Mesh',
    wallpaperId: 'w-grad-aurora',
    styleId: 'b13-lavender-whisper',
    contentLayout: 'full-lesson',
  },
  {
    id: 'combo-3',
    label: 'Diwan Editorial',
    subtitle: 'Vintage Parchment · Diwan Script',
    wallpaperId: 'w-cal-nastaliq',
    styleId: 'c11-vintage-parchment',
    contentLayout: 'sher-focus',
  },
  {
    id: 'combo-4',
    label: 'Midnight Minimal',
    subtitle: 'Minimal Glass · Midnight Ink',
    wallpaperId: 'w-dark-ink',
    styleId: 'c01-minimal-glass',
    contentLayout: 'quote-focus',
  },
  {
    id: 'combo-5',
    label: 'OLED Serenity',
    subtitle: 'Neon Edge · Pure Pitch Black',
    wallpaperId: 'w-amoled-pure',
    styleId: 'c07-neon-edge',
    contentLayout: 'word-focus',
  },
  {
    id: 'combo-6',
    label: 'Gen-Z Chat',
    subtitle: 'Ice Mist Bubble · Monsoon Slate',
    wallpaperId: 'w-nat-rain',
    styleId: 'b12-ice-mist',
    contentLayout: 'slang-focus',
  },
];

export const DOWNLOADABLE_PACKS: WallpaperPack[] = [
  {
    id: 'pack-deccan',
    name: 'Deccan Dusk Pack',
    subtitle: 'Charcoal arches & warm twilight tones',
    count: 3,
    sizeLabel: '4.2 MB',
    downloaded: false,
    wallpapers: [
      {
        id: 'w-pack-deccan-1',
        name: 'Golconda Dusk',
        category: 'Dark',
        backgroundCss:
          'radial-gradient(circle at 40% 20%, rgba(251,113,133,0.2), transparent 50%), linear-gradient(175deg, #1B141A 0%, #0C0E13 100%)',
        patternType: 'arch',
        packId: 'pack-deccan',
      },
      {
        id: 'w-pack-deccan-2',
        name: 'Bidar Silver',
        category: 'Calligraphy-pattern',
        backgroundCss:
          'radial-gradient(circle at 60% 35%, rgba(147,197,253,0.16), transparent 52%), linear-gradient(180deg, #101520 0%, #090C11 100%)',
        patternType: 'lattice',
        packId: 'pack-deccan',
      },
      {
        id: 'w-pack-deccan-3',
        name: 'Nizam Gold',
        category: 'Gradient',
        backgroundCss:
          'radial-gradient(circle at 50% 15%, rgba(212,175,55,0.24), transparent 48%), linear-gradient(180deg, #18140C 0%, #0B0D11 100%)',
        patternType: 'calligraphy',
        packId: 'pack-deccan',
      },
    ],
  },
  {
    id: 'pack-lahore',
    name: 'Lahore Marble Pack',
    subtitle: 'Carved stone lattices & cool moonlight',
    count: 3,
    sizeLabel: '3.8 MB',
    downloaded: false,
    wallpapers: [
      {
        id: 'w-pack-lahore-1',
        name: 'Shahi Courtyard',
        category: 'Calligraphy-pattern',
        backgroundCss:
          'radial-gradient(circle at 50% 25%, rgba(226,232,240,0.14), transparent 50%), linear-gradient(180deg, #151922 0%, #0B0D12 100%)',
        patternType: 'lattice',
        packId: 'pack-lahore',
      },
      {
        id: 'w-pack-lahore-2',
        name: 'Ravi Mist',
        category: 'Nature-inspired',
        backgroundCss:
          'radial-gradient(circle at 30% 30%, rgba(147,197,253,0.2), transparent 52%), linear-gradient(180deg, #111A24 0%, #0A0D12 100%)',
        patternType: 'waves',
        packId: 'pack-lahore',
      },
      {
        id: 'w-pack-lahore-3',
        name: 'Badshahi Night',
        category: 'Amoled Black',
        backgroundCss:
          'radial-gradient(circle at 50% 22%, rgba(212,175,55,0.14), transparent 45%), #020305',
        patternType: 'arch',
        packId: 'pack-lahore',
      },
    ],
  },
  {
    id: 'pack-sufi',
    name: 'Sufi Stillness Pack',
    subtitle: 'Deep contemplative gradients & quiet ink',
    count: 3,
    sizeLabel: '3.1 MB',
    downloaded: false,
    wallpapers: [
      {
        id: 'w-pack-sufi-1',
        name: 'Sama Indigo',
        category: 'Gradient',
        backgroundCss:
          'radial-gradient(at 40% 20%, rgba(196,181,253,0.24), transparent 50%), linear-gradient(175deg, #151329 0%, #0B0D13 100%)',
        patternType: 'dots',
        packId: 'pack-sufi',
      },
      {
        id: 'w-pack-sufi-2',
        name: 'Khwaja Emerald',
        category: 'Nature-inspired',
        backgroundCss:
          'radial-gradient(at 60% 28%, rgba(52,211,153,0.18), transparent 50%), linear-gradient(180deg, #0D1916 0%, #090C10 100%)',
        patternType: 'none',
        packId: 'pack-sufi',
      },
      {
        id: 'w-pack-sufi-3',
        name: 'Silent Ink',
        category: 'Minimal',
        backgroundCss: 'linear-gradient(180deg, #111319 0%, #090B0F 100%)',
        patternType: 'calligraphy',
        packId: 'pack-sufi',
      },
    ],
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'dark',
  accentId: 'gold',
  rotationMode: 'active-only',
  autoContrast: true,
  notificationFallback: true,
  smartRotation: true,
  shuffleRotation: false,
  minRepeatGapHours: 4,
  defaultDurationSec: 10,
  defaultFrequencyPerDay: 3,
  contrastStrength: 55,
  highContrast: false,
  globalUrduScale: 1,
  globalEnglishScale: 1,
  contentLayout: 'word-focus',
  entranceAnimation: 'fade-up',
  reduceMotion: false,
  showSafeZones: false,
  devicePreset: 'standard',
  autoUpdateContent: true,
  updateNetwork: 'wifi-only',
  lastUpdatedLabel: 'Updated 3 days ago',
  newPackAvailable: true,
  newPackDownloaded: false,
  autoUpdateWallpapers: true,
  lockPosition: 'center',
  showOnLockScreen: true,
  refreshLockAutomatically: true,
  applyTarget: 'lock',
  changeEveryMin: 0,
  onboardingCompleted: false,
  userGoal: 'Both',
  userLevel: 'Beginner',
};
