import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Close popup"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 dark:bg-black/70 backdrop-blur-[3px] transition-opacity"
      />

      {/* Sheet Container */}
      <div className="relative z-10 max-h-[86%] flex flex-col rounded-t-[28px] bg-[var(--bg-elevated)] border-t border-x border-[var(--glass-border)] shadow-[0_-20px_50px_rgba(0,0,0,0.35)] dark:shadow-[0_-20px_50px_rgba(0,0,0,0.75)] animate-sheet-up">
        {/* Grab Handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[var(--text-muted)] opacity-45" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-start justify-between gap-3 px-5 pt-2 pb-3 border-b border-[var(--divider)] shrink-0">
          <div>
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)] tracking-tight">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sheet"
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--chip-bg)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto sukhan-scroll px-5 py-4 space-y-5">
          {children}
        </div>

        {/* Pinned Footer */}
        {footer && (
          <div className="px-5 py-3.5 border-t border-[var(--divider)] bg-[var(--bg-elevated)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
