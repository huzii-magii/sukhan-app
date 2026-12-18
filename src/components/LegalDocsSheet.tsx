import React from 'react';
import { Bell, Image as ImageIcon, ShieldCheck, Trash2 } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

export type LegalDocKind =
  | null
  | 'privacy'
  | 'terms'
  | 'licenses'
  | 'perm-photos'
  | 'perm-notifications'
  | 'confirm-wipe-data';

interface LegalDocsSheetProps {
  kind: LegalDocKind;
  onClose: () => void;
  onAllowPhotos?: () => void;
  onAllowNotifications?: () => void;
  onConfirmWipeData?: () => void;
}

export const LegalDocsSheet: React.FC<LegalDocsSheetProps> = ({
  kind,
  onClose,
  onAllowPhotos,
  onAllowNotifications,
  onConfirmWipeData,
}) => {
  if (!kind) return null;

  if (kind === 'perm-photos') {
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Wallpaper Photo Access"
        subtitle="Why Sukhan asks before picking an image"
        footer={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-primary)]"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onAllowPhotos?.();
              }}
              className="flex-1 min-h-[44px] rounded-full text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              Choose Photo
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <span
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <ImageIcon className="w-5 h-5" />
          </span>
          <div className="space-y-2 text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
            <p className="text-[var(--text-primary)] font-medium">
              Your photos stay 100% on your device.
            </p>
            <p>
              Sukhan only reads the specific image(s) you pick so it can preview your bilingual card and analyze contrast behind the text. Nothing is uploaded to any server.
            </p>
          </div>
        </div>
      </BottomSheet>
    );
  }

  if (kind === 'perm-notifications') {
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Notification Permission"
        subtitle="Used only for quiet verse reminders"
        footer={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-primary)]"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onAllowNotifications?.();
              }}
              className="flex-1 min-h-[44px] rounded-full text-[13px] font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-contrast)' }}
            >
              Enable Quietly
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-3">
          <span
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            <Bell className="w-5 h-5" />
          </span>
          <div className="space-y-2 text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
            <p className="text-[var(--text-primary)] font-medium">
              No marketing or tracking notifications.
            </p>
            <p>
              Notification Fallback simply displays a quiet scheduled bilingual card if your phone OS pauses live lock-screen wallpaper updates. You can turn it off anytime.
            </p>
          </div>
        </div>
      </BottomSheet>
    );
  }

  if (kind === 'confirm-wipe-data') {
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Delete All Local Data"
        subtitle="Resets your device preferences, custom items, and streak"
        footer={
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[44px] rounded-full bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[13px] font-medium text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirmWipeData?.();
                onClose();
              }}
              className="flex-1 min-h-[44px] rounded-full bg-rose-500 text-white text-[13px] font-semibold flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Everything</span>
            </button>
          </div>
        }
      >
        <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">
          This removes your custom Urdu/English items, saved styles, uploaded wallpapers, collections, learning progress, and streak stored locally on this device. Built-in stock content remains available offline.
        </p>
      </BottomSheet>
    );
  }

  if (kind === 'privacy') {
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Privacy Policy"
        subtitle="Effective December 2026 · Offline-first design"
      >
        <div className="space-y-4 text-[12px] text-[var(--text-secondary)] leading-relaxed">
          <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
            <p className="text-[var(--text-primary)] font-medium">
              Sukhan does not require an account, does not track you, and does not sell or share personal data.
            </p>
          </div>

          <section className="space-y-1">
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              1. Information Stored Locally on Your Device
            </h4>
            <p>
              Your custom Urdu/English items, saved card styles, collections, learning progress, self-rated review queue, streak counter, and display preferences are stored strictly locally on your device. You can export them as JSON or delete all local data anytime in Settings.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              2. Photos & Custom Wallpapers
            </h4>
            <p>
              When you choose an image from your gallery for a wallpaper preview, Sukhan accesses only the selected file locally in memory to render your card and calculate contrast readability. Images are never uploaded to external servers.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              3. Pronunciation & Speak-It Practice
            </h4>
            <p>
              “Listen” uses your browser/device’s built-in SpeechSynthesis engine locally. “Speak It” practice is strictly self-rated with an on-screen guide — Sukhan never records, stores, or transmits voice audio.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              4. Optional Content Updates & Network Usage
            </h4>
            <p>
              All core lessons, vocabulary, couplets, idioms, and slang entries work 100% offline. Optional content packs or Google Fonts assets, when loaded online, only fetch static files without user identifiers.
            </p>
          </section>

          <section className="space-y-1">
            <h4 className="text-[13px] font-semibold text-[var(--text-primary)]">
              5. Children’s Privacy & Contact
            </h4>
            <p>
              Sukhan collects zero personal information from any user, including children under 13. Questions about privacy? Reach us via the store support page.
            </p>
          </section>
        </div>
      </BottomSheet>
    );
  }

  if (kind === 'terms') {
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Terms of Use"
        subtitle="Simple, fair terms for personal study"
      >
        <div className="space-y-3 text-[12px] text-[var(--text-secondary)] leading-relaxed">
          <p>
            <strong className="text-[var(--text-primary)]">Personal Learning Use: </strong>
            Sukhan is provided for personal Urdu & English learning, literary appreciation, and custom lock-screen card previews.
          </p>
          <p>
            <strong className="text-[var(--text-primary)]">Literary Attributions: </strong>
            Classical Urdu couplets by Ghalib, Mir Taqi Mir, Allama Iqbal, Momin, Zauq, Dagh Dehlvi, and Faiz are included as public-domain cultural heritage or clearly credited; general proverbs and reflections are marked Anonymous.
          </p>
          <p>
            <strong className="text-[var(--text-primary)]">User-Created Content: </strong>
            Any custom words, notes, or wallpapers you add remain yours on your device. Please ensure you have rights to any personal wallpaper images you import.
          </p>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      open
      onClose={onClose}
      title="About & Licenses"
      subtitle="Typography, iconography & open-source notices"
    >
      <div className="space-y-3 text-[12px] text-[var(--text-secondary)] leading-relaxed">
        <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 space-y-1">
          <div className="font-semibold text-[var(--text-primary)]">Noto Nastaliq Urdu & Fonts</div>
          <p>
            Urdu typography uses Noto Nastaliq Urdu (SIL Open Font License 1.1) alongside Plus Jakarta Sans and Cormorant Garamond.
          </p>
        </div>
        <div className="rounded-2xl bg-[var(--chip-bg)] border border-[var(--glass-border)] p-3 space-y-1">
          <div className="font-semibold text-[var(--text-primary)]">Lucide Icons & React</div>
          <p>
            Interface icons provided by Lucide (ISC License). Built with React & Tailwind CSS.
          </p>
        </div>
      </div>
    </BottomSheet>
  );
};
