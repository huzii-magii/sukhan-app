import React from 'react';
import { BookOpen, Home, ListChecks, Palette, SlidersHorizontal } from 'lucide-react';
import { TabId } from '../types/sukhan';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'studio', label: 'Studio', icon: ListChecks },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'settings', label: 'Settings', icon: SlidersHorizontal },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav aria-label="Primary navigation" className="mx-3 mb-3 flex items-center justify-center">
      <div className="inline-flex items-center p-1.5 rounded-full bg-[var(--bg-elevated)]/92 backdrop-blur-2xl border border-[var(--glass-border)] shadow-[0_18px_45px_rgba(0,0,0,0.28)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.82)]">
        {NAV_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              className={`group relative flex items-center rounded-full transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                idx > 0 ? '-ml-1' : ''
              } ${
                isActive
                  ? 'z-20 h-[44px] pl-1 pr-3.5 bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[var(--text-primary)] shadow-sm'
                  : 'z-10 w-[44px] h-[44px] justify-center bg-[var(--chip-bg)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:z-20'
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-full transition-all duration-300 shrink-0 ${
                  isActive ? 'w-[34px] h-[34px]' : 'w-full h-full'
                }`}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-contrast)',
                        boxShadow: '0 0 18px var(--accent-soft)',
                      }
                    : undefined
                }
              >
                <Icon className="w-[16px] h-[16px]" />
              </span>

              {isActive && (
                <span className="ml-1.5 text-[12px] font-semibold tracking-tight whitespace-nowrap text-[var(--text-primary)]">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
