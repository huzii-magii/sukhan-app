import {AppSettings, SukhanEntry} from '../types/sukhan';

export interface PlannedSlot {
  /** When this card becomes the wallpaper, in milliseconds since 1970. */
  at: number;
  entryId: string;
}

export interface PlanOptions {
  /** Cards that are switched on in the Mood Studio, in the user's order. */
  deck: SukhanEntry[];
  settings: AppSettings;
  now: number;
  /** The card on screen right now. It becomes the first slot. */
  firstEntryId?: string;
  maxSlots?: number;
  horizonHours?: number;
}

const MIN_AUTO_INTERVAL_MIN = 60;
const MAX_INTERVAL_MIN = 24 * 60;
const MIN_MANUAL_INTERVAL_MIN = 15;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function timesPerDay(entry: SukhanEntry): number {
  return clamp(Math.round(entry.frequencyPerDay || 1), 1, 12);
}

/** Minutes between two wallpaper changes. */
export function planIntervalMin(deck: SukhanEntry[], settings: AppSettings): number {
  if (settings.changeEveryMin > 0) {
    return clamp(settings.changeEveryMin, MIN_MANUAL_INTERVAL_MIN, MAX_INTERVAL_MIN);
  }
  const tokens = deck.reduce((sum, entry) => sum + timesPerDay(entry), 0);
  if (tokens === 0) return MAX_INTERVAL_MIN;
  return clamp(Math.floor((24 * 60) / tokens), MIN_AUTO_INTERVAL_MIN, MAX_INTERVAL_MIN);
}

function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds the list of cards for the next day or two.
 * Each card appears about `frequencyPerDay` times per 24 hours and is not repeated
 * before the minimum gap has passed (when Smart Rotation is on).
 */
export function planSchedule(options: PlanOptions): PlannedSlot[] {
  const {deck, settings, now, firstEntryId} = options;
  const maxSlots = options.maxSlots ?? 24;
  const horizonHours = options.horizonHours ?? 36;
  if (deck.length === 0) return [];

  // A pinned card stays on the wallpaper. There is nothing to rotate.
  const pinned = deck.find((entry) => entry.pinned);
  if (pinned) return [{at: now, entryId: pinned.id}];

  const intervalMin = planIntervalMin(deck, settings);
  const intervalMs = intervalMin * 60_000;
  const slotCount = clamp(Math.floor((horizonHours * 60) / intervalMin) + 1, 1, maxSlots);
  const gapMs = settings.smartRotation ? settings.minRepeatGapHours * 3_600_000 : 0;
  const random = seededRandom(Math.floor(now / 86_400_000));

  const quota = new Map<string, number>();
  const refill = () => deck.forEach((entry) => quota.set(entry.id, timesPerDay(entry)));
  refill();
  const lastShown = new Map<string, number>();
  let pointer = 0;

  const chooseNext = (at: number): SukhanEntry => {
    let candidates = deck.filter((entry) => (quota.get(entry.id) ?? 0) > 0);
    if (candidates.length === 0) {
      refill();
      candidates = deck.slice();
    }
    const gapOk = (entry: SukhanEntry) => {
      const shown = lastShown.get(entry.id);
      return shown === undefined || at - shown >= gapMs;
    };
    let eligible = candidates.filter(gapOk);
    if (eligible.length === 0) {
      // Everything left for today was shown recently. Start the next round early.
      eligible = deck.filter(gapOk);
    }
    if (eligible.length === 0) {
      // Not enough cards to keep the gap. Use the one that waited the longest.
      const oldest = Math.min(...deck.map((entry) => lastShown.get(entry.id) ?? -Infinity));
      eligible = deck.filter((entry) => (lastShown.get(entry.id) ?? -Infinity) === oldest);
    }
    if (settings.shuffleRotation) {
      return eligible[Math.floor(random() * eligible.length)];
    }
    for (let step = 0; step < deck.length; step += 1) {
      const index = (pointer + step) % deck.length;
      if (eligible.includes(deck[index])) {
        pointer = index + 1;
        return deck[index];
      }
    }
    return eligible[0];
  };

  const slots: PlannedSlot[] = [];
  for (let i = 0; i < slotCount; i += 1) {
    const at = now + i * intervalMs;
    let entry: SukhanEntry | undefined;
    if (i === 0 && firstEntryId) {
      entry = deck.find((candidate) => candidate.id === firstEntryId);
      if (entry) pointer = deck.indexOf(entry) + 1;
    }
    if (!entry) entry = chooseNext(at);
    quota.set(entry.id, Math.max(0, (quota.get(entry.id) ?? 1) - 1));
    lastShown.set(entry.id, at);
    slots.push({at, entryId: entry.id});
  }
  return slots;
}

/** Plain words for the Settings screen, for example "every 1h 20m". */
export function describeInterval(minutes: number): string {
  if (minutes >= 1440) return 'once a day';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `every ${m}m`;
  return m === 0 ? `every ${h}h` : `every ${h}h ${m}m`;
}

/** How many hours the prepared cards last if the app is not opened again. */
export function coverageHours(slots: PlannedSlot[], intervalMin: number): number {
  if (slots.length <= 1) return 0;
  return Math.round(((slots.length - 1) * intervalMin) / 60);
}
