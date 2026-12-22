export type TabId = 'home' | 'learn' | 'studio' | 'design' | 'settings';

export type ThemeMode = 'dark' | 'light';

export type AccentId = 'gold' | 'lavender' | 'ice' | 'emerald' | 'rose';

export type EntryType = 'vocabulary' | 'couplet' | 'quote' | 'idiom' | 'slang';

export type MoodTag =
  | 'Motivation'
  | 'Love'
  | 'Sadness'
  | 'Wisdom'
  | 'Calm'
  | 'Humor'
  | 'Patriotism'
  | 'Spirituality';

export interface SukhanEntry {
  id: string;
  type: EntryType;
  urdu: string;
  romanized: string;
  english: string;
  exampleUrdu?: string;
  exampleEnglish?: string;
  note: string;
  author: string;
  mood: MoodTag;
  durationSec: number;
  customDuration?: boolean;
  frequencyPerDay: number;
  customFrequency?: boolean;
  enabled: boolean;
  pinned?: boolean;
  isCustomUserItem?: boolean;
  slangChatPreview?: { sender: 'A' | 'B'; text: string }[];
}

export type TemplateCategory = 'card' | 'bubble' | 'layout';

export type BackgroundEffect =
  | 'frosted-glass'
  | 'clear-glass'
  | 'solid-color'
  | 'linear-gradient'
  | 'radial-glow'
  | 'aurora-mesh'
  | 'noise-grain'
  | 'neon-glow'
  | 'soft-shadow'
  | 'outline-only'
  | 'paper-texture';

export type BorderStyleType = 'solid' | 'dashed' | 'double' | 'gradient';

export type TextColorMode = 'auto' | 'light' | 'gold' | 'custom';

export type TextAlignment = 'left' | 'center' | 'right';

export type CardShape =
  | 'card'
  | 'bubble-left'
  | 'bubble-right'
  | 'bubble-cloud'
  | 'ticket'
  | 'ribbon'
  | 'orb';

export type TextLayoutVariant =
  | 'standard'
  | 'centered'
  | 'split'
  | 'large-urdu'
  | 'vertical-accent'
  | 'marginalia'
  | 'stacked-minimal'
  | 'dual-column'
  | 'flush-right'
  | 'lexicon'
  | 'footnote';

export type ContentLayoutType =
  | 'word-focus'
  | 'full-lesson'
  | 'sher-focus'
  | 'quote-focus'
  | 'slang-focus';

export type EntranceAnimationType =
  | 'fade-up'
  | 'blur-in'
  | 'word-reveal'
  | 'glow-pulse'
  | 'ink-spread'
  | 'none';

export interface CustomStyleConfig {
  borderColor: string;
  borderWidth: number;
  borderStyle: BorderStyleType;
  bgEffect: BackgroundEffect;
  bgColor: string;
  bgOpacity: number;
  blurIntensity: number;
  cornerRadius: number;
  padding: number;
  shadowStrength: number;
  urduFontSize: number;
  englishFontSize: number;
  textColorMode: TextColorMode;
  customTextColor: string;
  alignment: TextAlignment;
  layoutVariant: TextLayoutVariant;
  cardShape: CardShape;
  fontVariant: 'sans' | 'editorial';
}

export interface TemplateStyle {
  id: string;
  name: string;
  category: TemplateCategory;
  subtitle: string;
  accentColor: string;
  config: CustomStyleConfig;
  isUserSaved?: boolean;
}

export type WallpaperCategory =
  | 'Dark'
  | 'Gradient'
  | 'Nature-inspired'
  | 'Minimal'
  | 'Calligraphy-pattern'
  | 'Amoled Black'
  | 'Bright Test'
  | 'My Wallpapers';

export type WallpaperOrigin = 'original-home' | 'original-lock';

export interface WallpaperItem {
  id: string;
  name: string;
  category: WallpaperCategory;
  backgroundCss: string;
  patternType?: 'lattice' | 'arch' | 'dots' | 'waves' | 'calligraphy' | 'grid' | 'none';
  imageUrl?: string;
  isUserUploaded?: boolean;
  /** Set for the copy of the phone's own wallpaper that Sukhan keeps. */
  origin?: WallpaperOrigin;
  packId?: string;
  dim: number;
  blur: number;
  autoContrast: boolean;
  posX: number;
  posY: number;
}

export interface WallpaperPack {
  id: string;
  name: string;
  subtitle: string;
  count: number;
  sizeLabel: string;
  downloaded: boolean;
  wallpapers: Omit<WallpaperItem, 'dim' | 'blur' | 'autoContrast' | 'posX' | 'posY'>[];
}

export type LockPosition = 'top' | 'center' | 'bottom';

export type ApplyTarget = 'home' | 'lock' | 'both';

export type DevicePresetId = 'small' | 'standard' | 'tall' | 'tablet';

export interface DevicePreset {
  id: DevicePresetId;
  label: string;
  width: number;
  height: number;
}

// ==========================================
// LEARN TAB & SLANG TYPES
// ==========================================
export type LessonLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface QuizQuestion {
  id: string;
  kind: 'mcq' | 'arrange';
  prompt: string;
  options?: string[];
  correctAnswer: string;
  tokens?: string[];
}

export interface LessonItem {
  id: string;
  level: LessonLevel;
  title: string;
  urdu: string;
  romanized: string;
  english: string;
  usageUrdu: string;
  usageEnglish: string;
  tip: string;
  mood: MoodTag;
  quiz: QuizQuestion[];
}

export type SlangType = 'slang' | 'abbreviation' | 'roman-urdu';
export type SlangTone = 'casual' | 'playful' | 'sarcastic' | 'rude';
export type SafetyBadge = 'Everyday' | 'Friends only' | 'Avoid in formal';

export interface SlangEntry {
  id: string;
  term: string;
  type: SlangType;
  meaningEnglish: string;
  meaningUrdu: string;
  tone: SlangTone;
  useWhen: string;
  dontUseWhen: string;
  chats: {
    title: string;
    messages: { sender: 'A' | 'B'; text: string }[];
  }[];
  misunderstanding: string;
  formalAlternative: string;
  safetyBadge: SafetyBadge;
}

export interface CollectionItem {
  id: string;
  name: string;
  description: string;
  entryIds: string[];
  isStarter?: boolean;
}

export type OnboardingGoal =
  | 'Urdu fluency'
  | 'English fluency'
  | 'Both'
  | 'Adab & Rekhta'
  | 'Slang';

export type OnboardingLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AppSettings {
  themeMode: ThemeMode;
  accentId: AccentId;
  rotationMode: 'active-only' | 'always';
  autoContrast: boolean;
  notificationFallback: boolean;
  smartRotation: boolean;
  shuffleRotation: boolean;
  minRepeatGapHours: number;
  defaultDurationSec: number;
  defaultFrequencyPerDay: number;
  contrastStrength: number;
  highContrast: boolean;
  globalUrduScale: number;
  globalEnglishScale: number;
  contentLayout: ContentLayoutType;
  entranceAnimation: EntranceAnimationType;
  reduceMotion: boolean;
  showSafeZones: boolean;
  devicePreset: DevicePresetId;
  autoUpdateContent: boolean;
  updateNetwork: 'wifi-only' | 'wifi-mobile';
  lastUpdatedLabel: string;
  newPackAvailable: boolean;
  newPackDownloaded: boolean;
  autoUpdateWallpapers: boolean;
  lockPosition: LockPosition;
  showOnLockScreen: boolean;
  refreshLockAutomatically: boolean;
  /** Which screen Sukhan changes when you tap Apply and during auto-change. */
  applyTarget: ApplyTarget;
  /** 0 = Sukhan picks the gap from your cards. Otherwise minutes between changes. */
  changeEveryMin: number;
  onboardingCompleted: boolean;
  userGoal: OnboardingGoal;
  userLevel: OnboardingLevel;
}
