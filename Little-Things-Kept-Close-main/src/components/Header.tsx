import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Menu, X } from 'lucide-react';
import { AtmosphereButton } from '@/src/components/AtmosphereButton';
import { BrandLogo } from '@/src/components/BrandLogo';
import type { AtmosphereId } from '@/src/lib/atmosphere';
import { isRitualUnlocked } from '@/src/lib/ritualSchedule';
import type { AppView } from '@/src/types';

interface HeaderProps {
  currentView: AppView;
  atmosphere: AtmosphereId;
  onAtmosphereChange: (next: AtmosphereId, originEl: HTMLElement | null) => void;
  onNavigate: (view: AppView) => void;
  onAddMemory: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'jars', label: 'The Jars' },
  { id: 'pick', label: 'Pick a Chit' },
  { id: 'scrapbook', label: 'Scrapbook' },
  { id: 'ritual', label: 'The Ritual' },
  { id: 'settings', label: 'Settings' },
];

export function Header({
  currentView,
  atmosphere,
  onAtmosphereChange,
  onNavigate,
  onAddMemory,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const ritualOpen = isRitualUnlocked();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const handleNav = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#26211c]/8 dark:border-[#f1ebe1]/10 bg-[#f8f4ec]/90 dark:bg-[#161311]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Mobile & portrait tablet navigation button on the LEFT */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className="order-1 lg:hidden -ml-1.5 inline-flex items-center justify-center w-10 h-10 rounded-full text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/6 dark:hover:bg-[#f1ebe1]/10 transition-colors cursor-pointer shrink-0 focus-keepsake"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Brand mark + wordmark: CENTER on mobile/tablet, LEFT on laptop/desktop */}
        <button
          type="button"
          onClick={() => handleNav('jars')}
          className="order-2 lg:order-1 group inline-flex items-center gap-1.5 sm:gap-2.5 font-serif italic text-[1.15rem] sm:text-[1.45rem] lg:text-[1.6rem] tracking-tight text-[#26211c] dark:text-[#f1ebe1] whitespace-nowrap shrink-0 cursor-pointer focus-keepsake rounded-sm"
        >
          <BrandLogo className="w-6 h-6 sm:w-8 sm:h-8 lg:w-9 lg:h-9 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3" />
          <span>little things, kept close</span>
        </button>

        {/* Mobile single round atmosphere switcher button on the RIGHT */}
        <div className="order-3 lg:hidden flex items-center shrink-0">
          <AtmosphereButton atmosphere={atmosphere} onSelect={onAtmosphereChange} />
        </div>

        {/* Desktop inline navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex lg:order-2 items-center gap-6 text-sm text-[#655d54] dark:text-[#aba195]"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'jars' && currentView === 'jar-detail');
            const showLock = item.id === 'ritual' && !ritualOpen;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-keepsake rounded-sm ${
                  active
                    ? 'text-[#26211c] dark:text-[#f1ebe1] font-medium'
                    : 'hover:text-[#26211c] dark:hover:text-[#f1ebe1]'
                }`}
              >
                {item.label}
                {showLock && (
                  <Lock className="w-3 h-3 opacity-60" aria-label="Opens in December" />
                )}
                {active && (
                  <motion.span
                    layoutId="active-nav-underline"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-px bg-[#b0893b] dark:bg-[#e7c97e]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop atmosphere switcher + primary action */}
        <div className="hidden lg:flex lg:order-3 items-center gap-3 shrink-0">
          <AtmosphereButton atmosphere={atmosphere} onSelect={onAtmosphereChange} />
          <button
            type="button"
            onClick={onAddMemory}
            className="inline-flex items-center px-4 py-2 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-keepsake"
          >
            Add a Memory
          </button>
        </div>
      </div>

      {/* Smooth mobile & portrait tablet navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden border-t border-[#26211c]/8 dark:border-[#f1ebe1]/10 bg-[#fdfbf7]/98 dark:bg-[#1e1a17]/98 backdrop-blur-md px-5 py-4 space-y-1 shadow-[0_14px_32px_rgba(38,33,28,0.10)]"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                currentView === item.id ||
                (item.id === 'jars' && currentView === 'jar-detail');
              const showLock = item.id === 'ritual' && !ritualOpen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative w-full text-left px-3.5 py-2.5 rounded-xl text-sm flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#faf2de]/75 dark:bg-[#b0893b]/14 text-[#26211c] dark:text-[#f1ebe1] font-medium'
                      : 'text-[#655d54] dark:text-[#aba195] hover:bg-[#26211c]/4 dark:hover:bg-[#f1ebe1]/6'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    {active && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#b0893b] dark:bg-[#e7c97e]"
                      />
                    )}
                    {item.label}
                  </span>
                  {showLock && (
                    <Lock className="w-3.5 h-3.5 opacity-60" aria-label="Opens in December" />
                  )}
                </button>
              );
            })}
            <div className="pt-2.5">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onAddMemory();
                }}
                className="w-full py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
              >
                Add a Memory
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
