import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  Flame,
  Lock,
  MessageSquare,
  Mic,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { LEVEL_METADATA } from '../data/lessonsData';
import { LessonItem, LessonLevel, SlangEntry, SlangType, SukhanEntry } from '../types/sukhan';

interface LearnTabProps {
  lessons: LessonItem[];
  slangList: SlangEntry[];
  completedLessonIds: string[];
  reviewQueueIds: string[];
  streakDays: number;
  onCompleteLesson: (lessonId: string) => void;
  onSelfRateLesson: (lessonId: string, rating: 'got-it' | 'almost' | 'again') => void;
  onAddLessonToRotation: (lesson: LessonItem) => void;
  onAddSlangToRotation: (slang: SlangEntry) => void;
  rotationEntryIds: string[];
  onToast: (msg: string) => void;
}

type LearnSubView = 'path' | 'lesson' | 'review' | 'slang';

export const LearnTab: React.FC<LearnTabProps> = ({
  lessons,
  slangList,
  completedLessonIds,
  reviewQueueIds,
  streakDays,
  onCompleteLesson,
  onSelfRateLesson,
  onAddLessonToRotation,
  onAddSlangToRotation,
  rotationEntryIds,
  onToast,
}) => {
  const [subView, setSubView] = useState<LearnSubView>('path');
  const [expandedLevel, setExpandedLevel] = useState<LessonLevel>(1);
  const [activeLessonId, setActiveLessonId] = useState<string>(lessons[0].id);

  // Listen & Speak state
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [isRecordingSim, setIsRecordingSim] = useState(false);
  const [hasRecordedOnce, setHasRecordedOnce] = useState(false);
  const [lastSelfRating, setLastSelfRating] = useState<'got-it' | 'almost' | 'again' | null>(null);

  // Mini Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedMcq, setSelectedMcq] = useState<string | null>(null);
  const [arrangePicked, setArrangePicked] = useState<string[]>([]);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<'correct' | 'wrong' | null>(null);

  // Slang & Text Shortcuts state
  const [slangQuery, setSlangQuery] = useState('');
  const [slangTypeFilter, setSlangTypeFilter] = useState<'all' | SlangType>('all');
  const [decoderInput, setDecoderInput] = useState('ngl that was lowkey fire fr');
  const [slangVisibleLimit, setSlangVisibleLimit] = useState(14);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === activeLessonId) ?? lessons[0],
    [lessons, activeLessonId]
  );

  const todaysMiniLesson = useMemo(() => {
    const nextUnfinished = lessons.find((l) => !completedLessonIds.includes(l.id));
    return nextUnfinished ?? lessons[0];
  }, [lessons, completedLessonIds]);

  const reviewLessons = useMemo(
    () => lessons.filter((l) => reviewQueueIds.includes(l.id)),
    [lessons, reviewQueueIds]
  );

  const openLesson = (lesson: LessonItem) => {
    setActiveLessonId(lesson.id);
    setSpeechNotice(null);
    setIsRecordingSim(false);
    setHasRecordedOnce(false);
    setLastSelfRating(null);
    setQuizIndex(0);
    setSelectedMcq(null);
    setArrangePicked([]);
    setQuizScore(0);
    setQuizFinished(false);
    setQuizFeedback(null);
    setSubView('lesson');
  };

  const handleListen = (text: string, lang: 'ur-PK' | 'en-US') => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = lang;
        utter.rate = 0.9;
        window.speechSynthesis.speak(utter);
        setSpeechNotice(
          lang === 'ur-PK'
            ? 'Playing pronunciation (device Urdu voice or fallback)…'
            : 'Playing English pronunciation…'
        );
      } catch {
        setSpeechNotice('Audio playback unavailable in this preview browser — read the romanized guide below.');
      }
    } else {
      setSpeechNotice('Speech synthesis not supported in this browser — use the romanized guide.');
    }
  };

  const handleStartSpeakPractice = () => {
    setIsRecordingSim(true);
    setLastSelfRating(null);
    window.setTimeout(() => {
      setIsRecordingSim(false);
      setHasRecordedOnce(true);
    }, 1800);
  };

  // Shuffled tokens for arrange question
  const currentQuizQ = activeLesson.quiz[quizIndex];
  const shuffledArrangePool = useMemo(() => {
    if (!currentQuizQ || currentQuizQ.kind !== 'arrange' || !currentQuizQ.tokens) return [];
    const copy = [...currentQuizQ.tokens];
    return copy.sort((a, b) => a.localeCompare(b));
  }, [currentQuizQ]);

  const handleCheckQuizAnswer = () => {
    if (!currentQuizQ) return;
    const answer =
      currentQuizQ.kind === 'mcq' ? selectedMcq : arrangePicked.join(' ');
    if (!answer) return;

    const isCorrect = answer.trim() === currentQuizQ.correctAnswer.trim();
    setQuizFeedback(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) setQuizScore((s) => s + 1);

    window.setTimeout(() => {
      setQuizFeedback(null);
      setSelectedMcq(null);
      setArrangePicked([]);
      if (quizIndex + 1 < activeLesson.quiz.length) {
        setQuizIndex((i) => i + 1);
      } else {
        setQuizFinished(true);
        onCompleteLesson(activeLesson.id);
      }
    }, 850);
  };

  // Slang Decoder Logic
  const decodedSlangResult = useMemo(() => {
    const raw = decoderInput.trim();
    if (!raw) return { segments: [] as { text: string; match?: SlangEntry }[], matches: [] as SlangEntry[] };

    const sortedTerms = [...slangList].sort((a, b) => b.term.length - a.term.length);
    const matchedEntries: SlangEntry[] = [];
    const lower = raw.toLowerCase();

    // Find non-overlapping matches
    const spans: { start: number; end: number; entry: SlangEntry }[] = [];
    for (const entry of sortedTerms) {
      const termLower = entry.term.toLowerCase();
      let idx = lower.indexOf(termLower);
      while (idx !== -1) {
        const beforeOk = idx === 0 || !/[a-z0-9]/i.test(lower[idx - 1]);
        const afterOk =
          idx + termLower.length === lower.length ||
          !/[a-z0-9]/i.test(lower[idx + termLower.length]);
        const overlaps = spans.some((s) => !(idx + termLower.length <= s.start || idx >= s.end));
        if (beforeOk && afterOk && !overlaps) {
          spans.push({ start: idx, end: idx + termLower.length, entry });
          if (!matchedEntries.some((m) => m.id === entry.id)) {
            matchedEntries.push(entry);
          }
        }
        idx = lower.indexOf(termLower, idx + termLower.length);
      }
    }

    spans.sort((a, b) => a.start - b.start);
    const segments: { text: string; match?: SlangEntry }[] = [];
    let cursor = 0;
    for (const sp of spans) {
      if (sp.start > cursor) {
        segments.push({ text: raw.slice(cursor, sp.start) });
      }
      segments.push({ text: raw.slice(sp.start, sp.end), match: sp.entry });
      cursor = sp.end;
    }
    if (cursor < raw.length) {
      segments.push({ text: raw.slice(cursor) });
    }
    return { segments, matches: matchedEntries };
  }, [decoderInput, slangList]);

  const filteredSlang = useMemo(() => {
    const q = slangQuery.trim().toLowerCase();
    return slangList.filter((s) => {
      if (slangTypeFilter !== 'all' && s.type !== slangTypeFilter) return false;
      if (!q) return true;
      return (
        s.term.toLowerCase().includes(q) ||
        s.meaningEnglish.toLowerCase().includes(q) ||
        s.meaningUrdu.toLowerCase().includes(q)
      );
    });
  }, [slangList, slangQuery, slangTypeFilter]);

  const safetyColor = (badge: SlangEntry['safetyBadge']) => {
    if (badge === 'Everyday') return 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-300 border-emerald-500/35';
    if (badge === 'Friends only') return 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/35';
    return 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/35';
  };

  // ==============================================================
  // VIEW 1: LESSON PLAYER
  // ==============================================================
  if (subView === 'lesson') {
    const isAdded = rotationEntryIds.includes(`les-rot-${activeLesson.id}`);
    return (
      <div className="flex flex-col gap-3.5 px-4 pt-1 pb-6">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSubView('path')}
            className="min-h-[40px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] font-medium text-[var(--text-primary)] flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Path</span>
          </button>
          <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">
            Level {activeLesson.level} · {activeLesson.title}
          </span>
        </div>

        {/* Dual-Tier Lesson Card (inspired by reference right screen) */}
        <div className="rounded-[24px] sukhan-glass p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Urdu (Nastaliq) → Romanized → English
            </span>
            <button
              type="button"
              onClick={() => handleListen(activeLesson.urdu, 'ur-PK')}
              className="min-h-[36px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-medium text-[var(--text-primary)] flex items-center gap-1.5"
            >
              <Volume2 className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>Listen</span>
            </button>
          </div>

          <div
            dir="rtl"
            lang="ur"
            className="font-urdu text-right text-[24px] text-[var(--text-primary)] leading-[2.1]"
          >
            {activeLesson.urdu}
          </div>

          <p className="text-[12.5px] italic text-[var(--text-secondary)]">
            {activeLesson.romanized}
          </p>

          <div className="border-t border-[var(--divider)] pt-2.5 flex items-center justify-between gap-2">
            <p className="text-[15px] font-semibold text-[var(--text-primary)]">
              {activeLesson.english}
            </p>
            <button
              type="button"
              onClick={() => handleListen(activeLesson.english, 'en-US')}
              aria-label="Listen in English"
              className="min-h-[34px] min-w-[34px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--text-primary)] shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {speechNotice && (
            <p className="text-[11px] text-[var(--text-secondary)] bg-[var(--chip-bg)] rounded-xl px-3 py-2">
              {speechNotice}
            </p>
          )}

          {/* Natural Usage Sentence in Both Languages */}
          <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 space-y-1.5">
            <div className="text-[10.5px] font-semibold text-[var(--text-muted)]">
              Natural Usage
            </div>
            <div
              dir="rtl"
              lang="ur"
              className="font-urdu text-right text-[15px] text-[var(--text-primary)]"
            >
              {activeLesson.usageUrdu}
            </div>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {activeLesson.usageEnglish}
            </p>
          </div>

          {/* Why / When to Use Tip */}
          <div className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
            <span className="font-semibold text-[var(--text-primary)]">Why & when: </span>
            {activeLesson.tip}
          </div>

          <button
            type="button"
            onClick={() => onAddLessonToRotation(activeLesson)}
            className="w-full min-h-[42px] rounded-full border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
            style={
              isAdded
                ? {
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent-border)',
                    color: 'var(--accent)',
                  }
                : {
                    backgroundColor: 'var(--accent)',
                    borderColor: 'var(--accent)',
                    color: 'var(--accent-contrast)',
                  }
            }
          >
            {isAdded ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{isAdded ? 'Added to Lock Screen Rotation' : 'Add to my lock screen rotation'}</span>
          </button>
        </div>

        {/* Speak It Self-Rated Practice Card (inspired by reference floating mic dock) */}
        <div className="rounded-[24px] sukhan-glass p-4 space-y-3 text-center">
          <div className="flex items-center justify-between text-left">
            <div>
              <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                Speak It Practice
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Self-rated pronunciation practice (no audio is recorded or sent)
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2.5 py-2">
            <button
              type="button"
              onClick={handleStartSpeakPractice}
              aria-label="Practice speaking aloud"
              className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-transform active:scale-95"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              <Mic className="w-6 h-6" />
            </button>

            {isRecordingSim ? (
              <div className="flex items-center gap-1 h-7">
                {[0, 1, 2, 3, 4, 5, 6].map((b) => (
                  <span
                    key={b}
                    className="w-1 h-6 rounded-full wave-bar"
                    style={{
                      backgroundColor: 'var(--accent)',
                      animationDelay: `${b * 90}ms`,
                    }}
                  />
                ))}
              </div>
            ) : (
              <span className="text-[11.5px] text-[var(--text-secondary)]">
                {hasRecordedOnce
                  ? 'Tap below to self-rate how it felt:'
                  : 'Tap mic, say it aloud, then self-rate'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'got-it', label: 'Got it' },
                { id: 'almost', label: 'Almost' },
                { id: 'again', label: 'Again' },
              ] as const
            ).map((btn) => {
              const selected = lastSelfRating === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => {
                    setLastSelfRating(btn.id);
                    onSelfRateLesson(activeLesson.id, btn.id);
                  }}
                  className={`min-h-[38px] rounded-full text-[12px] font-medium border transition-colors ${
                    selected
                      ? 'font-semibold'
                      : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-primary)]'
                  }`}
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent-border)',
                          color: 'var(--accent)',
                        }
                      : undefined
                  }
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Question Mini Quiz */}
        <div className="rounded-[24px] sukhan-glass p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              3-Question Mini Quiz
            </h3>
            <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              {quizFinished ? 'Complete' : `${quizIndex + 1} / ${activeLesson.quiz.length}`}
            </span>
          </div>

          {quizFinished ? (
            <div className="text-center py-3 space-y-2.5">
              <div
                className="w-11 h-11 rounded-full mx-auto flex items-center justify-center"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <Award className="w-5 h-5" />
              </div>
              <div className="text-[15px] font-semibold text-[var(--text-primary)]">
                Score: {quizScore} / {activeLesson.quiz.length}
              </div>
              <p className="text-[12px] text-[var(--text-secondary)]">
                Lesson marked complete on your local learning path.
              </p>
              <div className="flex gap-2 justify-center pt-1">
                <button
                  type="button"
                  onClick={() => openLesson(activeLesson)}
                  className="min-h-[38px] px-4 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] font-medium text-[var(--text-primary)]"
                >
                  Retry Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setSubView('path')}
                  className="min-h-[38px] px-4 rounded-full text-[12px] font-semibold"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  Next Lesson
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[13px] font-medium text-[var(--text-primary)]">
                {currentQuizQ.prompt}
              </p>

              {currentQuizQ.kind === 'mcq' && currentQuizQ.options ? (
                <div className="space-y-2">
                  {currentQuizQ.options.map((opt) => {
                    const picked = selectedMcq === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedMcq(opt)}
                        className={`w-full min-h-[42px] px-3.5 py-2 rounded-2xl border text-left text-[12.5px] transition-colors ${
                          picked
                            ? 'font-semibold'
                            : 'bg-[var(--chip-bg)] border-[var(--glass-border)] text-[var(--text-primary)]'
                        }`}
                        style={
                          picked
                            ? {
                                backgroundColor: 'var(--accent-soft)',
                                borderColor: 'var(--accent-border)',
                                color: 'var(--accent)',
                              }
                            : undefined
                        }
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* Arrange Words into a Sentence */
                <div className="space-y-2.5">
                  <div className="min-h-[44px] rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-2 flex flex-wrap gap-1.5">
                    {arrangePicked.length === 0 ? (
                      <span className="text-[11.5px] text-[var(--text-muted)] px-1 py-1">
                        Tap words below in order…
                      </span>
                    ) : (
                      arrangePicked.map((tok, idx) => (
                        <button
                          key={`${tok}-${idx}`}
                          type="button"
                          onClick={() =>
                            setArrangePicked((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="px-2.5 py-1 rounded-full text-[12px] font-medium"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-contrast)',
                          }}
                        >
                          {tok}
                        </button>
                      ))
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {shuffledArrangePool.map((tok, idx) => {
                      const usedCount = arrangePicked.filter((p) => p === tok).length;
                      const totalCount = shuffledArrangePool.filter((p) => p === tok).length;
                      const disabled = usedCount >= totalCount;
                      return (
                        <button
                          key={`${tok}-pool-${idx}`}
                          type="button"
                          disabled={disabled}
                          onClick={() => setArrangePicked((prev) => [...prev, tok])}
                          className="min-h-[34px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] text-[var(--text-primary)] disabled:opacity-30"
                        >
                          {tok}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {quizFeedback && (
                <div
                  className={`rounded-xl px-3 py-2 text-[12px] font-medium ${
                    quizFeedback === 'correct'
                      ? 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-500 dark:text-rose-300'
                  }`}
                >
                  {quizFeedback === 'correct'
                    ? 'Well done! Moving to next…'
                    : `Answer: ${currentQuizQ.correctAnswer}`}
                </div>
              )}

              <button
                type="button"
                disabled={
                  quizFeedback !== null ||
                  (currentQuizQ.kind === 'mcq' ? !selectedMcq : arrangePicked.length === 0)
                }
                onClick={handleCheckQuizAnswer}
                className="w-full min-h-[42px] rounded-full text-[12.5px] font-semibold disabled:opacity-45"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Check Answer
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==============================================================
  // VIEW 2: SPACED REPETITION REVIEW QUEUE
  // ==============================================================
  if (subView === 'review') {
    return (
      <div className="flex flex-col gap-3.5 px-4 pt-1 pb-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSubView('path')}
            className="min-h-[40px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] font-medium text-[var(--text-primary)] flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <span className="text-[12px] font-semibold text-[var(--text-primary)]">
            Spaced Review ({reviewLessons.length})
          </span>
        </div>

        <p className="text-[12px] text-[var(--text-secondary)]">
          Items you marked “Again” or “Almost” return sooner for calm reinforcement.
        </p>

        {reviewLessons.length === 0 ? (
          <div className="rounded-[24px] sukhan-glass p-6 text-center space-y-2">
            <p className="text-[13.5px] font-medium text-[var(--text-primary)]">
              Review queue is clear
            </p>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Mark any Speak It card as “Again” inside a lesson to bring it back here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {reviewLessons.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openLesson(item)}
                className="w-full rounded-[22px] sukhan-glass p-3.5 text-left flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Level {item.level} · {item.title}
                  </div>
                  <div
                    dir="rtl"
                    lang="ur"
                    className="font-urdu text-right text-[18px] text-[var(--text-primary)] mt-1"
                  >
                    {item.urdu}
                  </div>
                  <div className="text-[12.5px] text-[var(--text-secondary)] truncate">
                    {item.english}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ==============================================================
  // VIEW 3: SLANG & GEN-Z MODULE
  // ==============================================================
  if (subView === 'slang') {
    return (
      <div className="flex flex-col gap-3.5 px-4 pt-1 pb-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSubView('path')}
            className="min-h-[40px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12px] font-medium text-[var(--text-primary)] flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Learn Path</span>
          </button>
          <span className="text-[12px] font-semibold text-[var(--text-primary)]">
            Slang & Shortcuts ({slangList.length})
          </span>
        </div>

        {/* Decode This Message Tool */}
        <section className="rounded-[24px] sukhan-glass p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Decode this message
            </h2>
            <button
              type="button"
              onClick={() => setDecoderInput('ngl yaar that chai was lowkey fire fr')}
              className="text-[11px] font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Sample
            </button>
          </div>

          <textarea
            rows={2}
            value={decoderInput}
            onChange={(e) => setDecoderInput(e.target.value)}
            placeholder="Paste a text like: ngl that was lowkey fire fr"
            className="w-full rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />

          {/* Highlighted Message Output */}
          {decoderInput.trim() && (
            <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 space-y-2">
              <div className="text-[12.5px] leading-relaxed text-[var(--text-primary)]">
                {decodedSlangResult.segments.map((seg, idx) =>
                  seg.match ? (
                    <span
                      key={idx}
                      className="inline-block px-1.5 py-0.5 mx-0.5 rounded-md font-semibold"
                      style={{
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent)',
                      }}
                    >
                      {seg.text}
                    </span>
                  ) : (
                    <span key={idx}>{seg.text}</span>
                  )
                )}
              </div>

              {decodedSlangResult.matches.length === 0 ? (
                <p className="text-[11.5px] text-[var(--text-secondary)]">
                  No slang terms detected from the local dictionary.
                </p>
              ) : (
                <div className="pt-2 border-t border-[var(--divider)] space-y-1.5">
                  {decodedSlangResult.matches.map((m) => (
                    <div key={m.id} className="text-[11.5px]">
                      <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                        {m.term}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {' '}
                        — {m.meaningEnglish} · Formal: <em>{m.formalAlternative}</em>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Search & Type Filter */}
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={slangQuery}
            onChange={(e) => {
              setSlangQuery(e.target.value);
              setSlangVisibleLimit(14);
            }}
            placeholder="Search slang, chat shortcuts, Roman Urdu..."
            className="w-full h-11 pl-10 pr-9 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {slangQuery && (
            <button
              type="button"
              onClick={() => setSlangQuery('')}
              aria-label="Clear slang search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[var(--text-muted)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: `All (${slangList.length})` },
              { id: 'slang', label: 'English Slang' },
              { id: 'abbreviation', label: 'Abbreviations' },
              { id: 'roman-urdu', label: 'Roman-Urdu' },
            ] as const
          ).map((tab) => {
            const active = slangTypeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSlangTypeFilter(tab.id);
                  setSlangVisibleLimit(14);
                }}
                className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-medium whitespace-nowrap shrink-0 ${
                  active
                    ? 'font-semibold'
                    : 'bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[var(--text-secondary)]'
                }`}
                style={
                  active
                    ? { backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }
                    : undefined
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Slang Cards */}
        <div className="space-y-3">
          {filteredSlang.length === 0 ? (
            <div className="rounded-[22px] sukhan-glass p-6 text-center text-[13px] text-[var(--text-secondary)]">
              No slang entries match "{slangQuery}".
            </div>
          ) : (
            filteredSlang.slice(0, slangVisibleLimit).map((item) => {
              const added = rotationEntryIds.includes(`entry-${item.id}`);
              return (
                <article key={item.id} className="rounded-[24px] sukhan-glass p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-[16px] font-bold text-[var(--text-primary)]">
                          {item.term}
                        </h3>
                        <span className="text-[11px] text-[var(--text-muted)] capitalize">
                          {item.type} · {item.tone}
                        </span>
                      </div>
                      <p className="text-[12.5px] font-medium text-[var(--text-primary)] mt-1">
                        {item.meaningEnglish}
                      </p>
                      <div
                        dir="rtl"
                        lang="ur"
                        className="font-urdu text-right text-[14.5px] text-[var(--text-secondary)] mt-0.5"
                      >
                        {item.meaningUrdu}
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border whitespace-nowrap shrink-0 ${safetyColor(
                        item.safetyBadge
                      )}`}
                    >
                      Safe? {item.safetyBadge}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 text-[11.5px] text-[var(--text-secondary)] bg-[var(--chip-bg)] rounded-2xl p-3">
                    <div>
                      <strong className="text-[var(--text-primary)]">Use it when: </strong>
                      {item.useWhen}
                    </div>
                    <div>
                      <strong className="text-[var(--text-primary)]">Don’t use when: </strong>
                      {item.dontUseWhen}
                    </div>
                    <div>
                      <strong className="text-[var(--text-primary)]">Formal alternative: </strong>
                      {item.formalAlternative}
                    </div>
                  </div>

                  {/* 2 Example Chat Bubble Conversations */}
                  <div className="space-y-2">
                    {item.chats.map((ch, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-2.5 space-y-1.5"
                      >
                        {ch.messages.map((msg, mIdx) => (
                          <div
                            key={mIdx}
                            className={`flex ${msg.sender === 'B' ? 'justify-end' : 'justify-start'}`}
                          >
                            <span
                              className={`max-w-[85%] px-3 py-1.5 rounded-2xl text-[11.5px] ${
                                msg.sender === 'B'
                                  ? 'rounded-br-sm font-medium'
                                  : 'rounded-bl-sm bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-[var(--text-primary)]'
                              }`}
                              style={
                                msg.sender === 'B'
                                  ? {
                                      backgroundColor: 'var(--accent-soft)',
                                      color: 'var(--text-primary)',
                                    }
                                  : undefined
                              }
                            >
                              {msg.text}
                            </span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>

                  <p className="text-[11px] text-[var(--text-muted)]">
                    Note: {item.misunderstanding}
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      onAddSlangToRotation(item);
                      onToast(`Added "${item.term}" to rotation`);
                    }}
                    className="w-full min-h-[38px] rounded-full border text-[12px] font-medium flex items-center justify-center gap-1.5"
                    style={
                      added
                        ? {
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--accent-border)',
                            color: 'var(--accent)',
                          }
                        : {
                            backgroundColor: 'var(--chip-bg)',
                            borderColor: 'var(--glass-border)',
                            color: 'var(--text-primary)',
                          }
                    }
                  >
                    {added ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    <span>{added ? 'In Lock Screen Rotation' : 'Add to lock screen rotation'}</span>
                  </button>
                </article>
              );
            })
          )}

          {filteredSlang.length > slangVisibleLimit && (
            <button
              type="button"
              onClick={() => setSlangVisibleLimit((v) => v + 14)}
              className="w-full min-h-[44px] rounded-full sukhan-glass text-[12.5px] font-medium text-[var(--text-primary)]"
            >
              Show more ({filteredSlang.length - slangVisibleLimit} left)
            </button>
          )}
        </div>
      </div>
    );
  }

  // ==============================================================
  // VIEW 4: LEARNING PATH HOME (Bento Tiles + 6 Levels Vertical Path)
  // ==============================================================
  return (
    <div className="flex flex-col gap-3.5 px-4 pt-1 pb-4">
      {/* Header + Local Streak */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
            Learn
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
            Calm 3–5 min fluency sessions
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] flex items-center gap-1.5 text-[12px] font-semibold text-[var(--text-primary)] tabular-nums">
          <Flame className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
          <span>{streakDays}d streak</span>
        </div>
      </div>

      {/* Today's Mini Lesson Card */}
      <button
        type="button"
        onClick={() => openLesson(todaysMiniLesson)}
        className="rounded-[24px] sukhan-glass p-4 text-left space-y-2 transition-transform active:scale-[0.99] border border-[var(--accent-border)]"
      >
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold" style={{ color: 'var(--accent)' }}>
            Today’s Mini Lesson · Level {todaysMiniLesson.level}
          </span>
          <span className="text-[var(--text-secondary)]">3 min</span>
        </div>
        <div
          dir="rtl"
          lang="ur"
          className="font-urdu text-right text-[20px] text-[var(--text-primary)]"
        >
          {todaysMiniLesson.urdu}
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
            {todaysMiniLesson.english}
          </span>
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </button>

      {/* 2x2 Pastel Bento Quick-Action Tiles (inspired directly by reference images__2__b29d1c6e.jpg) */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setSubView('slang')}
          className="rounded-[24px] rounded-tr-[8px] p-3.5 text-left border transition-transform active:scale-[0.98] bg-emerald-500/12 border-emerald-500/25 dark:bg-emerald-500/10"
        >
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-300 mb-2">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="text-[13px] font-semibold text-[var(--text-primary)]">
            Slang & Gen-Z
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            {slangList.length} terms + Decoder
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSubView('review')}
          className="rounded-[24px] rounded-tl-[8px] p-3.5 text-left border transition-transform active:scale-[0.98] bg-violet-500/12 border-violet-500/25 dark:bg-violet-500/10"
        >
          <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center text-violet-600 dark:text-violet-300 mb-2">
            <RotateCcw className="w-4 h-4" />
          </div>
          <div className="text-[13px] font-semibold text-[var(--text-primary)]">
            Spaced Review
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
            {reviewLessons.length} due items
          </div>
        </button>

        <button
          type="button"
          onClick={() => openLesson(lessons.find((l) => l.level === 6) ?? lessons[0])}
          className="rounded-[24px] rounded-br-[8px] p-3.5 text-left border transition-transform active:scale-[0.98] bg-amber-500/12 border-amber-500/25 dark:bg-amber-500/10"
        >
          <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-600 dark:text-amber-300 mb-2">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-[13px] font-semibold text-[var(--text-primary)]">
            Adabi & Rekhta
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Level 6 shers
          </div>
        </button>

        <button
          type="button"
          onClick={() => openLesson(todaysMiniLesson)}
          className="rounded-[24px] rounded-bl-[8px] p-3.5 text-left border transition-transform active:scale-[0.98] bg-rose-500/12 border-rose-500/25 dark:bg-rose-500/10"
        >
          <div className="w-8 h-8 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-300 mb-2">
            <Mic className="w-4 h-4" />
          </div>
          <div className="text-[13px] font-semibold text-[var(--text-primary)]">
            Speak Practice
          </div>
          <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
            Self-rated aloud
          </div>
        </button>
      </div>

      {/* 6-Level Vertical Progressive Path with Progress Rings */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
            Progressive Path (6 Levels)
          </h2>
          <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            {completedLessonIds.length} / {lessons.length} done
          </span>
        </div>

        <div className="relative pl-4 space-y-2.5">
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-6 bottom-6 w-[2px] bg-[var(--divider)]"
          />

          {LEVEL_METADATA.map((lvl) => {
            const lvlLessons = lessons.filter((l) => l.level === lvl.level);
            const doneCount = lvlLessons.filter((l) => completedLessonIds.includes(l.id)).length;
            const pct = Math.round((doneCount / Math.max(1, lvlLessons.length)) * 100);
            const prevLvlLessons =
              lvl.level > 1 ? lessons.filter((l) => l.level === lvl.level - 1) : [];
            const prevDone = prevLvlLessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;
            // Level 1-2 unlocked by default, higher levels unlock as you progress (or can still preview)
            const unlocked = lvl.level <= 2 || prevDone >= 1 || doneCount > 0;
            const isExpanded = expandedLevel === lvl.level;

            return (
              <div key={lvl.level} className="relative">
                {/* Node Circle */}
                <span
                  aria-hidden="true"
                  className="absolute -left-[12px] top-5 w-4 h-4 rounded-full border-2 flex items-center justify-center"
                  style={{
                    backgroundColor: unlocked ? 'var(--accent)' : 'var(--bg-elevated)',
                    borderColor: unlocked ? 'var(--accent)' : 'var(--glass-border)',
                  }}
                />

                <div className="rounded-[22px] sukhan-glass overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedLevel(lvl.level)}
                    className="w-full p-3.5 flex items-center justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                          {lvl.title}
                        </span>
                        {!unlocked && (
                          <Lock className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {lvl.subtitle} · {lvl.durationLabel}
                      </p>
                    </div>

                    {/* SVG Progress Ring */}
                    <div className="relative w-10 h-10 shrink-0 flex items-center justify-center">
                      <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke="var(--divider)"
                          strokeWidth="3"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r="15"
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="3"
                          strokeDasharray={`${(pct * 94.2) / 100} 94.2`}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-[9.5px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {doneCount}/{lvlLessons.length}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-1 border-t border-[var(--divider)] space-y-1.5">
                      {!unlocked && (
                        <p className="text-[11px] text-[var(--text-muted)] pb-1">
                          Complete 1 lesson in Level {lvl.level - 1} to unlock officially—or tap any card below to preview freely.
                        </p>
                      )}
                      {lvlLessons.map((les) => {
                        const completed = completedLessonIds.includes(les.id);
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() => openLesson(les)}
                            className="w-full min-h-[44px] rounded-2xl bg-[var(--chip-bg)] hover:opacity-90 border border-[var(--glass-border)] px-3 py-2 flex items-center justify-between gap-2 text-left"
                          >
                            <div className="min-w-0">
                              <div className="text-[12px] font-medium text-[var(--text-primary)] truncate">
                                {les.title}
                              </div>
                              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                                {les.romanized}
                              </div>
                            </div>
                            {completed ? (
                              <span
                                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: 'var(--accent)',
                                  color: 'var(--accent-contrast)',
                                }}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            ) : (
                              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
