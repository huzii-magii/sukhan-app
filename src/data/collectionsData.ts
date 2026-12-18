import { CollectionItem, SlangEntry, SukhanEntry } from '../types/sukhan';
import { SLANG_DATA } from './slangData';

export function slangToSukhanEntry(s: SlangEntry, index: number): SukhanEntry {
  return {
    id: `entry-${s.id}`,
    type: 'slang',
    urdu: s.meaningUrdu,
    romanized: s.term,
    english: s.meaningEnglish,
    exampleUrdu: s.formalAlternative,
    exampleEnglish: s.chats[0]?.messages.map((m) => m.text).join(' — '),
    note: `Tone: ${s.tone} · Formal: ${s.formalAlternative}`,
    author: `Slang (${s.safetyBadge})`,
    mood: s.tone === 'playful' || s.tone === 'sarcastic' ? 'Humor' : 'Calm',
    durationSec: 10,
    frequencyPerDay: 3,
    enabled: index < 6,
    pinned: false,
    slangChatPreview: s.chats[0]?.messages,
  };
}

export const SLANG_ROTATION_ENTRIES: SukhanEntry[] = SLANG_DATA.slice(0, 16).map(slangToSukhanEntry);

export const STARTER_COLLECTIONS: CollectionItem[] = [
  {
    id: 'col-morning-calm',
    name: 'Morning calm',
    description: 'Gentle words & peaceful reflections to start the day unhurried.',
    entryIds: ['v05', 'v11', 'v19', 'v27', 'v33', 'v41', 'q13', 'q25', 'q69', 'q75'],
    isStarter: true,
  },
  {
    id: 'col-daily-english',
    name: 'Daily English boost',
    description: 'Practical Urdu-to-English vocabulary & fluent everyday idioms.',
    entryIds: ['v01', 'v18', 'v22', 'v40', 'v55', 'v63', 'i03', 'i06', 'i13', 'i20'],
    isStarter: true,
  },
  {
    id: 'col-rekhta-classics',
    name: 'Rekhta classics',
    description: 'Timeless couplets from Ghalib, Mir, Iqbal, Momin, and Zauq.',
    entryIds: ['q01', 'q02', 'q03', 'q04', 'q05', 'q06', 'q07', 'q16', 'q23', 'q30'],
    isStarter: true,
  },
  {
    id: 'col-slang-decoder',
    name: 'Slang decoder',
    description: 'Modern English & Roman-Urdu youth terms with clear formal alternatives.',
    entryIds: ['entry-sl-01', 'entry-sl-03', 'entry-sl-05', 'entry-sl-27', 'entry-sl-28', 'entry-sl-41', 'entry-sl-42', 'entry-sl-45'],
    isStarter: true,
  },
  {
    id: 'col-confidence',
    name: 'Confidence & motivation',
    description: 'Uplifting resolve, perseverance, and soaring Iqbal & Adabi lines.',
    entryIds: ['v03', 'v10', 'v12', 'v24', 'v36', 'v44', 'v84', 'q02', 'q22', 'q27'],
    isStarter: true,
  },
];
