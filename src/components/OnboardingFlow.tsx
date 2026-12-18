import React, { useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import {
  BUILTIN_WALLPAPERS,
  CURATED_ONBOARDING_COMBOS,
} from '../data/wallpapersData';
import { TEMPLATE_STYLES } from '../data/stylesData';
import {
  ContentLayoutType,
  OnboardingGoal,
  OnboardingLevel,
} from '../types/sukhan';

interface OnboardingFlowProps {
  open: boolean;
  initialGoal: OnboardingGoal;
  initialLevel: OnboardingLevel;
  onComplete: (result: {
    goal: OnboardingGoal;
    level: OnboardingLevel;
    wallpaperId: string;
    styleId: string;
    contentLayout: ContentLayoutType;
  }) => void;
  onSkip: () => void;
}

const GOALS: { id: OnboardingGoal; desc: string }[] = [
  { id: 'Urdu fluency', desc: 'Daily Urdu words, Nastaliq reading, and everyday phrases' },
  { id: 'English fluency', desc: 'Clear natural English expressions paired with Urdu' },
  { id: 'Both', desc: 'Balanced Urdu & English bilingual fluency path' },
  { id: 'Adab & Rekhta', desc: 'Classical shers, ghazal diction, and literary idioms' },
  { id: 'Slang', desc: 'Gen-Z English, chat shortcuts, and Roman-Urdu terms' },
];

const LEVELS: { id: OnboardingLevel; desc: string }[] = [
  { id: 'Beginner', desc: 'Short 3–5 word sentences & core everyday vocabulary' },
  { id: 'Intermediate', desc: 'Compound sentences, connectors, and daily idioms' },
  { id: 'Advanced', desc: 'Literary couplets, nuanced metaphors, and tone shifts' },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  open,
  initialGoal,
  initialLevel,
  onComplete,
  onSkip,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [goal, setGoal] = useState<OnboardingGoal>(initialGoal);
  const [level, setLevel] = useState<OnboardingLevel>(initialLevel);
  const [comboId, setComboId] = useState<string>(CURATED_ONBOARDING_COMBOS[0].id);

  if (!open) return null;

  const selectedCombo =
    CURATED_ONBOARDING_COMBOS.find((c) => c.id === comboId) ?? CURATED_ONBOARDING_COMBOS[0];

  const handleFinish = () => {
    onComplete({
      goal,
      level,
      wallpaperId: selectedCombo.wallpaperId,
      styleId: selectedCombo.styleId,
      contentLayout: selectedCombo.contentLayout,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Sukhan onboarding"
      className="absolute inset-0 z-50 bg-[var(--bg-shell)] flex flex-col justify-between p-5"
    >
      {/* Top Progress & Skip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-urdu text-[22px] leading-none" style={{ color: 'var(--accent)' }}>
              سُخن
            </span>
            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
              Step {step} of 3
            </span>
          </div>
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[36px] px-3 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Skip
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className="h-1.5 rounded-full transition-colors"
              style={{
                backgroundColor: s <= step ? 'var(--accent)' : 'var(--chip-bg)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Step Body */}
      <div className="flex-1 overflow-y-auto sukhan-scroll py-5 space-y-4">
        {step === 1 && (
          <>
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
                What brings you to Sukhan?
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] mt-1">
                We’ll tailor your first lock screen rotation and learning path. Everything stays on your device.
              </p>
            </div>

            <div className="space-y-2">
              {GOALS.map((g) => {
                const active = goal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGoal(g.id)}
                    className={`w-full rounded-[20px] border p-3.5 text-left flex items-center justify-between gap-3 transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                        : 'sukhan-glass'
                    }`}
                  >
                    <div>
                      <div className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                        {g.id}
                      </div>
                      <div className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                        {g.desc}
                      </div>
                    </div>
                    {active && (
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
                Pick your comfort level
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] mt-1">
                You can switch lessons or explore any level anytime in Learn.
              </p>
            </div>

            <div className="space-y-2.5">
              {LEVELS.map((lv) => {
                const active = level === lv.id;
                return (
                  <button
                    key={lv.id}
                    type="button"
                    onClick={() => setLevel(lv.id)}
                    className={`w-full rounded-[22px] border p-4 text-left flex items-center justify-between gap-3 transition-colors ${
                      active
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                        : 'sukhan-glass'
                    }`}
                  >
                    <div>
                      <div className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {lv.id}
                      </div>
                      <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                        {lv.desc}
                      </div>
                    </div>
                    {active && (
                      <span
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-contrast)',
                        }}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div>
              <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)]">
                Choose your lock screen look
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)] mt-1">
                Pick 1 of 6 curated wallpaper + card combos. Customizable anytime in Design.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {CURATED_ONBOARDING_COMBOS.map((combo) => {
                const active = comboId === combo.id;
                const wp = BUILTIN_WALLPAPERS.find((w) => w.id === combo.wallpaperId);
                const tpl = TEMPLATE_STYLES.find((t) => t.id === combo.styleId);
                return (
                  <button
                    key={combo.id}
                    type="button"
                    onClick={() => setComboId(combo.id)}
                    className={`rounded-[20px] overflow-hidden border text-left transition-all ${
                      active
                        ? 'border-[var(--accent)] ring-2 ring-[var(--accent-soft)]'
                        : 'border-[var(--glass-border)] sukhan-glass'
                    }`}
                  >
                    <div
                      className="h-[88px] p-2.5 flex items-center justify-center relative"
                      style={{ background: wp?.backgroundCss ?? '#0E1116' }}
                    >
                      <div
                        className="w-full px-2.5 py-2 rounded-xl border text-center"
                        style={{
                          backgroundColor: tpl?.config.bgColor ?? 'rgba(18,22,32,0.8)',
                          borderColor: tpl?.config.borderColor ?? 'rgba(212,175,55,0.5)',
                        }}
                      >
                        <div dir="rtl" lang="ur" className="font-urdu text-[13px] text-white leading-none">
                          سُخن
                        </div>
                        <div className="text-[9.5px] text-white/75 mt-1 truncate">
                          Poetry & fluency
                        </div>
                      </div>
                    </div>
                    <div className="px-2.5 py-2 bg-[var(--bg-elevated)]">
                      <div className="text-[12px] font-semibold text-[var(--text-primary)] truncate">
                        {combo.label}
                      </div>
                      <div className="text-[10px] text-[var(--text-secondary)] truncate">
                        {combo.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex items-center gap-2.5 pt-2 border-t border-[var(--divider)]">
        {step > 1 && (
          <button
            type="button"
            onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
            className="min-h-[46px] px-5 rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-primary)]"
          >
            Back
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (step < 3) {
              setStep((s) => (s === 1 ? 2 : 3));
            } else {
              handleFinish();
            }
          }}
          className="flex-1 min-h-[46px] rounded-full text-[13.5px] font-semibold flex items-center justify-center gap-1.5"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
        >
          {step < 3 ? (
            <>
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Start with Sukhan</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
