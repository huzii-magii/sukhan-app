import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Check,
  Edit3,
  FolderHeart,
  GripVertical,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
  SkipForward,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  CollectionItem,
  CustomStyleConfig,
  EntryType,
  MoodTag,
  SukhanEntry,
  WallpaperItem,
} from '../types/sukhan';
import { BilingualCard } from './BilingualCard';
import { WallpaperSurface } from './WallpaperSurface';

interface MoodStudioTabProps {
  entries: SukhanEntry[];
  activeEntryId: string;
  settings: AppSettings;
  collections: CollectionItem[];
  styleConfig: CustomStyleConfig;
  wallpaper: WallpaperItem;
  accentHex: string;
  onToggleEntry: (id: string) => void;
  onChangeDuration: (id: string, durationSec: number, isCustom?: boolean) => void;
  onChangeFrequency: (id: string, frequencyPerDay: number, isCustom?: boolean) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onJumpToEntry: (id: string) => void;
  onAddCustomItem: (item: Omit<SukhanEntry, 'id' | 'enabled' | 'pinned' | 'durationSec' | 'frequencyPerDay'>) => void;
  onEditCustomItem: (id: string, patch: Partial<SukhanEntry>) => void;
  onDeleteCustomItem: (id: string) => void;
  onReorderEntry: (dragId: string, targetId: string) => void;
  onMoveEntryDirection: (id: string, direction: 'up' | 'down') => void;
  onApplyCollection: (collection: CollectionItem) => void;
  onSaveCollection: (name: string) => void;
}

const TYPE_FILTERS: { id: 'all' | 'my-items' | EntryType; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'my-items', label: 'My Items' },
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'couplet', label: 'Shers/Couplets' },
  { id: 'quote', label: 'Quotes' },
  { id: 'idiom', label: 'Idioms' },
  { id: 'slang', label: 'Slang' },
];

const MOOD_FILTERS: ('All' | MoodTag)[] = [
  'All',
  'Motivation',
  'Love',
  'Sadness',
  'Wisdom',
  'Calm',
  'Humor',
  'Patriotism',
  'Spirituality',
];

const DURATION_PRESETS = [5, 10, 15, 30];

export const MoodStudioTab: React.FC<MoodStudioTabProps> = ({
  entries,
  activeEntryId,
  settings,
  collections,
  styleConfig,
  wallpaper,
  accentHex,
  onToggleEntry,
  onChangeDuration,
  onChangeFrequency,
  onUpdateSettings,
  onJumpToEntry,
  onAddCustomItem,
  onEditCustomItem,
  onDeleteCustomItem,
  onReorderEntry,
  onMoveEntryDirection,
  onApplyCollection,
  onSaveCollection,
}) => {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'my-items' | EntryType>('all');
  const [moodFilter, setMoodFilter] = useState<'All' | MoodTag>('All');
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [customDurationItem, setCustomDurationItem] = useState<string | null>(null);
  const [customFreqItem, setCustomFreqItem] = useState<string | null>(null);

  // Studio Panels: Collections & Custom Item Form & Queue Order
  const [showCollections, setShowCollections] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [showQueuePanel, setShowQueuePanel] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Add / Edit Custom Item Form
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState<EntryType>('vocabulary');
  const [formUrdu, setFormUrdu] = useState('');
  const [formRoman, setFormRoman] = useState('');
  const [formEnglish, setFormEnglish] = useState('');
  const [formNote, setFormNote] = useState('');
  const [formMood, setFormMood] = useState<MoodTag>('Wisdom');

  // Preview All Fullscreen Auto-Play State
  const [previewAllOpen, setPreviewAllOpen] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewPaused, setPreviewPaused] = useState(false);
  const [previewElapsedMs, setPreviewElapsedMs] = useState(0);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (typeFilter === 'my-items' && !item.isCustomUserItem) return false;
      if (typeFilter !== 'all' && typeFilter !== 'my-items' && item.type !== typeFilter) return false;
      if (moodFilter !== 'All' && item.mood !== moodFilter) return false;
      if (!q) return true;
      return (
        item.urdu.toLowerCase().includes(q) ||
        item.romanized.toLowerCase().includes(q) ||
        item.english.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.mood.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
      );
    });
  }, [entries, typeFilter, moodFilter, query]);

  const enabledEntries = useMemo(() => entries.filter((e) => e.enabled), [entries]);

  // Preview All Timer
  const previewDeck = enabledEntries.length > 0 ? enabledEntries : entries.slice(0, 6);
  const currentPreviewItem = previewDeck[previewIdx % Math.max(1, previewDeck.length)] ?? entries[0];
  const currentPreviewDurationMs = Math.max(3, currentPreviewItem?.durationSec ?? 10) * 1000;

  useEffect(() => {
    if (!previewAllOpen || previewPaused || previewDeck.length === 0) return;
    const timer = window.setInterval(() => {
      setPreviewElapsedMs((prev) => {
        const next = prev + 100;
        if (next >= currentPreviewDurationMs) {
          setPreviewIdx((i) => (i + 1) % previewDeck.length);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [previewAllOpen, previewPaused, previewDeck.length, currentPreviewDurationMs]);

  const openAddForm = () => {
    setEditingId(null);
    setFormType('vocabulary');
    setFormUrdu('');
    setFormRoman('');
    setFormEnglish('');
    setFormNote('');
    setFormMood('Wisdom');
    setComposerOpen(true);
  };

  const openEditForm = (item: SukhanEntry) => {
    setEditingId(item.id);
    setFormType(item.type);
    setFormUrdu(item.urdu);
    setFormRoman(item.romanized);
    setFormEnglish(item.english);
    setFormNote(item.note);
    setFormMood(item.mood);
    setComposerOpen(true);
  };

  const handleSubmitCustomForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formUrdu.trim() || !formEnglish.trim()) return;
    if (editingId) {
      onEditCustomItem(editingId, {
        type: formType,
        urdu: formUrdu.trim(),
        romanized: formRoman.trim() || 'Custom Urdu',
        english: formEnglish.trim(),
        note: formNote.trim() || 'Personal note',
        mood: formMood,
      });
    } else {
      onAddCustomItem({
        type: formType,
        urdu: formUrdu.trim(),
        romanized: formRoman.trim() || 'Custom Urdu',
        english: formEnglish.trim(),
        note: formNote.trim() || 'Personal note',
        author: 'My Collection',
        mood: formMood,
        isCustomUserItem: true,
      });
    }
    setComposerOpen(false);
  };

  // Build 24-hour preview slots respecting minRepeatGapHours
  const timelineSlots = useMemo(() => {
    if (enabledEntries.length === 0) return [];
    const slots: { hour: number; entry: SukhanEntry }[] = [];
    const gap = settings.smartRotation ? settings.minRepeatGapHours : 1;
    const lastSeenHour: Record<string, number> = {};
    let cursor = 0;

    for (let hour = 0; hour < 24; hour += 2) {
      let picked: SukhanEntry | null = null;
      for (let attempt = 0; attempt < enabledEntries.length; attempt++) {
        const candidate = enabledEntries[(cursor + attempt) % enabledEntries.length];
        const prevHour = lastSeenHour[candidate.id];
        if (prevHour === undefined || hour - prevHour >= gap) {
          picked = candidate;
          cursor = (cursor + attempt + 1) % enabledEntries.length;
          break;
        }
      }
      if (!picked) {
        picked = enabledEntries[cursor % enabledEntries.length];
        cursor = (cursor + 1) % enabledEntries.length;
      }
      lastSeenHour[picked.id] = hour;
      slots.push({ hour, entry: picked });
    }
    return slots;
  }, [enabledEntries, settings.smartRotation, settings.minRepeatGapHours]);

  const displayedEntries = filteredEntries.slice(0, visibleLimit);

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-1 pb-4">
      {/* Header + Action Buttons */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
            Mood Studio
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {enabledEntries.length} selected
            <span className="mx-1.5 opacity-60">·</span>
            {entries.length} total items
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPreviewIdx(0);
              setPreviewElapsedMs(0);
              setPreviewPaused(false);
              setPreviewAllOpen(true);
            }}
            className="min-h-[36px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-medium text-[var(--text-primary)] flex items-center gap-1 whitespace-nowrap"
          >
            <Play className="w-3 h-3 fill-current" style={{ color: 'var(--accent)' }} />
            <span>Preview all</span>
          </button>

          <button
            type="button"
            onClick={openAddForm}
            className="min-h-[36px] px-3 rounded-full text-[11.5px] font-semibold flex items-center gap-1 whitespace-nowrap"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add my own</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Personal Item Composer */}
      {composerOpen && (
        <form
          onSubmit={handleSubmitCustomForm}
          className="rounded-[24px] sukhan-glass p-4 space-y-3 border border-[var(--accent-border)]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              {editingId ? 'Edit My Item' : 'Add Your Own Urdu / English Item'}
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Close composer"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(['vocabulary', 'couplet', 'quote', 'slang'] as EntryType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFormType(t)}
                className={`min-h-[30px] rounded-full text-[10.5px] font-medium capitalize border ${
                  formType === t
                    ? 'font-semibold'
                    : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)]'
                }`}
                style={
                  formType === t
                    ? {
                        backgroundColor: 'var(--accent-soft)',
                        borderColor: 'var(--accent-border)',
                        color: 'var(--accent)',
                      }
                    : undefined
                }
              >
                {t === 'couplet' ? 'Sher' : t}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-[var(--text-secondary)]">Urdu text (RTL)</label>
            <textarea
              required
              dir="rtl"
              lang="ur"
              rows={2}
              value={formUrdu}
              onChange={(e) => setFormUrdu(e.target.value)}
              placeholder="یہاں اردو لکھیں..."
              className="w-full rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] px-3 py-2 font-urdu text-right text-[18px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={formRoman}
              onChange={(e) => setFormRoman(e.target.value)}
              placeholder="Romanized (optional)"
              className="h-10 px-3 rounded-xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <select
              aria-label="Select mood tag"
              value={formMood}
              onChange={(e) => setFormMood(e.target.value as MoodTag)}
              className="h-10 px-3 rounded-xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] focus:outline-none"
            >
              {MOOD_FILTERS.filter((m) => m !== 'All').map((m) => (
                <option key={m} value={m} className="bg-[var(--bg-elevated)]">
                  {m}
                </option>
              ))}
            </select>
          </div>

          <input
            required
            type="text"
            value={formEnglish}
            onChange={(e) => setFormEnglish(e.target.value)}
            placeholder="English meaning or translation..."
            className="w-full h-10 px-3 rounded-xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />

          <input
            type="text"
            value={formNote}
            onChange={(e) => setFormNote(e.target.value)}
            placeholder="Short usage note (optional)..."
            className="w-full h-10 px-3 rounded-xl bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />

          <button
            type="submit"
            className="w-full min-h-[42px] rounded-full text-[12.5px] font-semibold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            {editingId ? 'Save Changes' : 'Save & Add to Rotation'}
          </button>
        </form>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setVisibleLimit(24);
          }}
          placeholder="Search Urdu, romanized, meaning, mood, or poet..."
          className="w-full h-11 pl-10 pr-9 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)] transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Type Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {TYPE_FILTERS.map((tf) => {
          const active = typeFilter === tf.id;
          return (
            <button
              key={tf.id}
              type="button"
              onClick={() => {
                setTypeFilter(tf.id);
                setVisibleLimit(24);
              }}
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
              {tf.label}
            </button>
          );
        })}
      </div>

      {/* Mood Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {MOOD_FILTERS.map((mood) => {
          const active = moodFilter === mood;
          return (
            <button
              key={mood}
              type="button"
              onClick={() => {
                setMoodFilter(mood);
                setVisibleLimit(24);
              }}
              className={`min-h-[32px] px-2.5 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'font-semibold'
                  : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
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
              {mood === 'All' ? 'All Moods' : mood}
            </button>
          );
        })}
      </div>

      {/* Collections & Queue Order Action Pills */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setShowCollections((v) => !v)}
          className={`min-h-[40px] px-3 rounded-2xl border text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
            showCollections
              ? 'font-semibold'
              : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-primary)]'
          }`}
          style={
            showCollections
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent)',
                }
              : undefined
          }
        >
          <FolderHeart className="w-3.5 h-3.5" />
          <span>Collections ({collections.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setShowQueuePanel((v) => !v)}
          className={`min-h-[40px] px-3 rounded-2xl border text-[12px] font-medium flex items-center justify-center gap-1.5 transition-colors ${
            showQueuePanel
              ? 'font-semibold'
              : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-primary)]'
          }`}
          style={
            showQueuePanel
              ? {
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent)',
                }
              : undefined
          }
        >
          <GripVertical className="w-3.5 h-3.5" />
          <span>Order & Shuffle</span>
        </button>
      </div>

      {/* Collections Drawer */}
      {showCollections && (
        <section className="rounded-[22px] sukhan-glass p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
              1-Tap Collections
            </h2>
            <span className="text-[11px] text-[var(--text-secondary)]">Applies pack to rotation</span>
          </div>

          <div className="space-y-2">
            {collections.map((col) => (
              <div
                key={col.id}
                className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 flex items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
                    {col.name}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] truncate">
                    {col.entryIds.length} items · {col.description}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyCollection(col)}
                  className="min-h-[32px] px-3 rounded-full text-[11px] font-semibold shrink-0"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  Apply
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-[var(--divider)]">
            <input
              type="text"
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="Save active items as collection..."
              className="flex-1 h-9 px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const name = newColName.trim() || `My Pack ${collections.length + 1}`;
                onSaveCollection(name);
                setNewColName('');
              }}
              className="min-h-[36px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-semibold text-[var(--text-primary)] flex items-center gap-1"
            >
              <BookmarkPlus className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>Save</span>
            </button>
          </div>
        </section>
      )}

      {/* Drag & Drop Order + Shuffle Panel */}
      {showQueuePanel && (
        <section className="rounded-[22px] sukhan-glass p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-semibold text-[var(--text-primary)]">
                Rotation Order
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Drag handles or use arrows to arrange active queue
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ shuffleRotation: !settings.shuffleRotation })
              }
              className={`min-h-[32px] px-3 rounded-full text-[11px] font-semibold border flex items-center gap-1 ${
                settings.shuffleRotation
                  ? ''
                  : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-primary)]'
              }`}
              style={
                settings.shuffleRotation
                  ? {
                      backgroundColor: 'var(--accent)',
                      borderColor: 'var(--accent)',
                      color: 'var(--accent-contrast)',
                    }
                  : undefined
              }
            >
              <Shuffle className="w-3 h-3" />
              <span>{settings.shuffleRotation ? 'Shuffled' : 'Keep my order'}</span>
            </button>
          </div>

          <div className="space-y-1.5 max-h-[210px] overflow-y-auto sukhan-scroll pr-1">
            {enabledEntries.slice(0, 14).map((item, idx) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDraggedId(item.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId && draggedId !== item.id) {
                    onReorderEntry(draggedId, item.id);
                  }
                  setDraggedId(null);
                }}
                className="rounded-xl bg-[var(--chip-bg)] border border-[var(--glass-border)] px-2.5 py-2 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  <span className="text-[11px] text-[var(--text-muted)] tabular-nums w-4">
                    {idx + 1}.
                  </span>
                  <span className="text-[12px] font-medium text-[var(--text-primary)] truncate">
                    {item.romanized} — {item.english}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${item.romanized} up`}
                    onClick={() => onMoveEntryDirection(item.id, 'up')}
                    className="w-6 h-6 rounded-full bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)]"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.romanized} down`}
                    onClick={() => onMoveEntryDirection(item.id, 'down')}
                    className="w-6 h-6 rounded-full bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)]"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Smart Rotation Control Card */}
      <div className="rounded-[22px] sukhan-glass p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                Smart Rotation
              </div>
              <div className="text-[11px] text-[var(--text-secondary)]">
                Never repeats last 20 items · {settings.minRepeatGapHours}h min gap
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.smartRotation}
            aria-label="Toggle Smart Rotation"
            onClick={() => onUpdateSettings({ smartRotation: !settings.smartRotation })}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
              settings.smartRotation
                ? ''
                : 'bg-[var(--chip-bg)] border-[var(--glass-border)]'
            }`}
            style={
              settings.smartRotation
                ? { backgroundColor: 'var(--accent)', borderColor: 'var(--accent)' }
                : undefined
            }
          >
            <span
              className={`inline-block h-4 w-4 rounded-full transition-transform ${
                settings.smartRotation
                  ? 'translate-x-6 bg-[var(--accent-contrast)]'
                  : 'translate-x-1 bg-[var(--text-secondary)]'
              }`}
            />
          </button>
        </div>

        {settings.smartRotation && (
          <div className="pt-2 border-t border-[var(--divider)] flex items-center justify-between gap-2 text-[11.5px]">
            <span className="text-[var(--text-secondary)]">Minimum gap between repeats</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease minimum repeat gap"
                onClick={() =>
                  onUpdateSettings({
                    minRepeatGapHours: Math.max(1, settings.minRepeatGapHours - 1),
                  })
                }
                className="w-7 h-7 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-10 text-center font-semibold text-[var(--text-primary)] tabular-nums">
                {settings.minRepeatGapHours}h
              </span>
              <button
                type="button"
                aria-label="Increase minimum repeat gap"
                onClick={() =>
                  onUpdateSettings({
                    minRepeatGapHours: Math.min(12, settings.minRepeatGapHours + 1),
                  })
                }
                className="w-7 h-7 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 24-Hour Rotation Timeline Preview Graphic */}
      <div className="rounded-[22px] sukhan-glass p-3.5">
        <div className="flex items-center justify-between text-[11px] mb-2">
          <span className="font-medium text-[var(--text-primary)]">
            24-Hour Lock Screen Preview
          </span>
          <span className="text-[var(--text-muted)]">Preview graphic</span>
        </div>

        {timelineSlots.length === 0 ? (
          <p className="text-[11.5px] text-[var(--text-secondary)] py-2 text-center">
            Select items below to preview 24h rotation slots.
          </p>
        ) : (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {timelineSlots.map(({ hour, entry }) => {
              const isCurrent = entry.id === activeEntryId;
              const hourLabel = `${hour.toString().padStart(2, '0')}:00`;
              return (
                <button
                  key={`${hour}-${entry.id}`}
                  type="button"
                  onClick={() => onJumpToEntry(entry.id)}
                  className={`shrink-0 min-w-[74px] rounded-2xl px-2 py-2 flex flex-col items-center gap-1 border transition-colors ${
                    isCurrent
                      ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                      : 'bg-[var(--chip-bg)] border-[var(--glass-border)]'
                  }`}
                >
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums"
                    style={
                      isCurrent
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                        : { backgroundColor: 'var(--chip-bg)', color: 'var(--text-secondary)' }
                    }
                  >
                    {hourLabel}
                  </span>
                  <span className="text-[10.5px] font-medium text-[var(--text-primary)] max-w-[66px] truncate">
                    {entry.romanized.split(' ')[0]}
                  </span>
                  <span className="text-[9.5px] text-[var(--text-muted)] tabular-nums">
                    {entry.frequencyPerDay}×/day
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Checklist of Stock + Personal Items */}
      <div className="space-y-2.5">
        {displayedEntries.length === 0 ? (
          <div className="rounded-[22px] sukhan-glass p-6 text-center space-y-2">
            <p className="text-[13px] font-medium text-[var(--text-primary)]">
              No items match your current filter.
            </p>
            <p className="text-[11.5px] text-[var(--text-secondary)]">
              Try another keyword or reset your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setTypeFilter('all');
                setMoodFilter('All');
              }}
              className="mt-1 text-[12px] font-semibold hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          displayedEntries.map((item) => {
            const isCurrent = item.id === activeEntryId;
            const isCustomDurOpen = customDurationItem === item.id;
            const isCustomFreqOpen = customFreqItem === item.id;

            return (
              <div
                key={item.id}
                className={`rounded-[22px] border p-3.5 transition-colors ${
                  item.enabled
                    ? isCurrent
                      ? 'sukhan-glass border-[var(--accent-border)]'
                      : 'sukhan-glass'
                    : 'bg-[var(--chip-bg)] border-[var(--glass-border)] opacity-70'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => onToggleEntry(item.id)}
                    aria-label={item.enabled ? `Uncheck ${item.romanized}` : `Check ${item.romanized}`}
                    aria-pressed={item.enabled}
                    className="-ml-1.5 -mt-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                  >
                    <span
                      className="w-5 h-5 rounded-full border flex items-center justify-center transition-colors"
                      style={
                        item.enabled
                          ? {
                              backgroundColor: 'var(--accent)',
                              borderColor: 'var(--accent)',
                              color: 'var(--accent-contrast)',
                            }
                          : { borderColor: 'var(--text-muted)', color: 'transparent' }
                      }
                    >
                      <Check className="w-3 h-3 stroke-[2.6]" />
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToEntry(item.id)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-[10.5px] text-[var(--text-secondary)] truncate">
                      {item.type === 'vocabulary'
                        ? 'Vocabulary'
                        : item.type === 'couplet'
                        ? 'Sher / Couplet'
                        : item.type === 'quote'
                        ? 'Quote'
                        : item.type === 'slang'
                        ? 'Slang'
                        : 'Idiom'}
                      <span className="mx-1.5 opacity-60">·</span>
                      {item.mood}
                      <span className="mx-1.5 opacity-60">·</span>
                      {item.author}
                    </div>

                    <div
                      dir="rtl"
                      lang="ur"
                      className="font-urdu text-right text-[18px] text-[var(--text-primary)] mt-1 leading-[1.95] whitespace-pre-line"
                    >
                      {item.urdu}
                    </div>

                    <p className="text-[12.5px] font-medium text-[var(--text-primary)] mt-1 leading-snug">
                      {item.english}
                    </p>
                  </button>

                  {item.isCustomUserItem && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Edit ${item.romanized}`}
                        onClick={() => openEditForm(item)}
                        className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.romanized}`}
                        onClick={() => onDeleteCustomItem(item.id)}
                        className="w-8 h-8 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-secondary)] hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Per-Item Controls: a) Display Duration Pills + b) Lock-Screen Frequency Stepper */}
                <div className="mt-3 pt-2.5 border-t border-[var(--divider)] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">Preview duration</span>
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      {DURATION_PRESETS.map((sec) => {
                        const active = !item.customDuration && item.durationSec === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              setCustomDurationItem(null);
                              onChangeDuration(item.id, sec, false);
                            }}
                            className={`min-h-[28px] px-2 rounded-full text-[11px] font-medium tabular-nums transition-colors ${
                              active
                                ? 'font-semibold'
                                : 'bg-[var(--chip-bg)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                            style={
                              active
                                ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                                : undefined
                            }
                          >
                            {sec}s
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          setCustomDurationItem(isCustomDurOpen ? null : item.id)
                        }
                        className={`min-h-[28px] px-2.5 rounded-full text-[11px] font-medium transition-colors ${
                          item.customDuration || isCustomDurOpen
                            ? 'font-semibold'
                            : 'bg-[var(--chip-bg)] text-[var(--text-secondary)]'
                        }`}
                        style={
                          item.customDuration || isCustomDurOpen
                            ? { backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }
                            : undefined
                        }
                      >
                        {item.customDuration ? `${item.durationSec}s` : 'Custom'}
                      </button>
                    </div>
                  </div>

                  {isCustomDurOpen && (
                    <div className="flex items-center justify-between gap-2 bg-[var(--chip-bg)] rounded-xl px-2.5 py-1.5">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Custom seconds (3–120s)
                      </span>
                      <input
                        type="number"
                        min={3}
                        max={120}
                        value={item.durationSec}
                        onChange={(e) => {
                          const val = Math.min(120, Math.max(3, Number(e.target.value) || 10));
                          onChangeDuration(item.id, val, true);
                        }}
                        className="w-16 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-center text-[12px] text-[var(--text-primary)] tabular-nums"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[var(--text-secondary)]">Times per 24h</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease daily frequency"
                        onClick={() =>
                          onChangeFrequency(
                            item.id,
                            Math.max(1, item.frequencyPerDay - 1),
                            false
                          )
                        }
                        className="w-7 h-7 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-[12px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {item.frequencyPerDay}×
                      </span>
                      <button
                        type="button"
                        aria-label="Increase daily frequency"
                        onClick={() =>
                          onChangeFrequency(
                            item.id,
                            Math.min(12, item.frequencyPerDay + 1),
                            false
                          )
                        }
                        className="w-7 h-7 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCustomFreqItem(isCustomFreqOpen ? null : item.id)}
                        className={`min-h-[28px] px-2 rounded-full text-[10.5px] font-medium ${
                          item.customFrequency || isCustomFreqOpen
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                            : 'bg-[var(--chip-bg)] text-[var(--text-secondary)]'
                        }`}
                      >
                        Custom
                      </button>
                    </div>
                  </div>

                  {isCustomFreqOpen && (
                    <div className="flex items-center justify-between gap-2 bg-[var(--chip-bg)] rounded-xl px-2.5 py-1.5">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Custom repeats / 24h (1–24)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={item.frequencyPerDay}
                        onChange={(e) => {
                          const val = Math.min(24, Math.max(1, Number(e.target.value) || 3));
                          onChangeFrequency(item.id, val, true);
                        }}
                        className="w-16 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-center text-[12px] text-[var(--text-primary)] tabular-nums"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {filteredEntries.length > visibleLimit && (
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + 30)}
            className="w-full min-h-[44px] rounded-full sukhan-glass text-[12.5px] font-medium text-[var(--text-primary)] transition-colors"
          >
            Load more ({filteredEntries.length - visibleLimit} remaining)
          </button>
        )}
      </div>

      {/* Full-Screen Preview All Auto-Play Overlay (bounded inside mobile frame) */}
      {previewAllOpen && currentPreviewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Preview all rotation items"
          className="absolute inset-0 z-50 flex flex-col justify-between bg-[#0E1116] text-white"
        >
          <WallpaperSurface
            wallpaper={wallpaper}
            globalAutoContrast={settings.autoContrast}
            contrastStrength={settings.contrastStrength}
          />

          <div className="relative z-10 p-4 space-y-2.5">
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.min(100, (previewElapsedMs / currentPreviewDurationMs) * 100)}%`,
                  backgroundColor: accentHex,
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11.5px] text-white/85">
              <span>
                Preview {(previewIdx % previewDeck.length) + 1} of {previewDeck.length} ·{' '}
                {currentPreviewItem.durationSec}s
              </span>
              <button
                type="button"
                onClick={() => setPreviewAllOpen(false)}
                className="min-h-[34px] px-3 rounded-full bg-black/50 border border-white/15 text-white flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="relative z-10 px-4 my-auto">
            <BilingualCard
              entry={currentPreviewItem}
              config={styleConfig}
              contentLayout={settings.contentLayout}
              entranceAnimation={settings.entranceAnimation}
              reduceMotion={settings.reduceMotion}
              accentColor={accentHex}
              urduScale={settings.globalUrduScale}
              englishScale={settings.globalEnglishScale}
              highContrast={settings.highContrast}
            />
          </div>

          <div className="relative z-10 p-4 space-y-2.5">
            <p className="text-[10.5px] text-center text-white/70 bg-black/45 rounded-xl px-3 py-1.5 backdrop-blur-md">
              In-app preview cycles at your item’s 5–10s duration. Real lock-screen changes follow your Settings interval.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setPreviewPaused((p) => !p)}
                className="min-h-[44px] px-5 rounded-full bg-black/55 border border-white/20 text-[12.5px] font-semibold flex items-center gap-1.5"
              >
                {previewPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                <span>{previewPaused ? 'Resume' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewElapsedMs(0);
                  setPreviewIdx((i) => (i + 1) % previewDeck.length);
                }}
                className="min-h-[44px] px-5 rounded-full text-[12.5px] font-semibold flex items-center gap-1.5"
                style={{ backgroundColor: accentHex, color: '#0E1116' }}
              >
                <SkipForward className="w-4 h-4" />
                <span>Next</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
