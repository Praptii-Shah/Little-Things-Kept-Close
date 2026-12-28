import { useEffect, useMemo, useState } from 'react';
import { Lock, Sparkles } from 'lucide-react';
import { getRitualCountdown } from '@/src/lib/ritualSchedule';
import type { PickMode } from './PickChitPage';
import type { AppView, DecryptedMemory, JarType } from '@/src/types';

interface MyMemoriesPageProps {
  memories: DecryptedMemory[];
  onAddMemory: (jarType?: JarType) => void;
  onStartPick: (mode: PickMode) => void;
  onNavigate: (view: AppView) => void;
}

export function MyMemoriesPage({
  memories,
  onAddMemory,
  onStartPick,
  onNavigate,
}: MyMemoriesPageProps) {
  const [countdown, setCountdown] = useState(() => getRitualCountdown());

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getRitualCountdown());
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  const gratitudeCount = useMemo(
    () => memories.filter((m) => m.jarType === 'gratitude').length,
    [memories],
  );
  const reflectionCount = useMemo(
    () => memories.filter((m) => m.jarType === 'reflection').length,
    [memories],
  );
  const keepsakeCount = useMemo(
    () => memories.filter((m) => m.memorable).length,
    [memories],
  );

  const yearTimeline = useMemo(() => {
    const map = new Map<number, { gratitude: number; reflection: number }>();
    for (const m of memories) {
      const entry = map.get(m.memoryYear) ?? { gratitude: 0, reflection: 0 };
      if (m.jarType === 'gratitude') entry.gratitude += 1;
      else entry.reflection += 1;
      map.set(m.memoryYear, entry);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [memories]);

  return (
    <main className="max-w-4xl mx-auto px-5 sm:px-8 py-10 sm:py-16 space-y-12">
      {/* Header */}
      <section className="max-w-2xl mx-auto text-center space-y-3">
        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
          My Memories
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[#655d54] dark:text-[#aba195]">
          Your jars hold every note quietly—never as a list to scroll through.
        </p>
      </section>

      {/* Primary Action: Pick a Random Chit + Heartfelt Reason Why */}
      <section className="rounded-3xl p-8 sm:p-12 stationery-card border border-[#26211c]/8 dark:border-[#f1ebe1]/10 text-center space-y-7">
        <div className="max-w-xl mx-auto space-y-3">
          <p className="font-serif italic text-2xl sm:text-3xl text-[#26211c] dark:text-[#f1ebe1]">
            Why only one random chit at a time?
          </p>
          <p className="text-sm sm:text-[15px] leading-[1.85] text-[#574f47] dark:text-[#c7bdb0]">
            When we keep going back to reread every single memory day after day, they blur into
            ordinary notes. Keeping your jars sealed lets you live forward—and opening all your
            memories together at the end of the year in December is when you truly get to see how
            much you have grown. Until then, trust a single random chit to find you.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
          <button
            type="button"
            onClick={() => onStartPick('surprise')}
            className="inline-flex items-center gap-2.5 px-7 py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] shadow-[0_10px_28px_rgba(38,33,28,0.12)] hover:opacity-92 hover:-translate-y-0.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            Pick a random chit
          </button>
          <button
            type="button"
            onClick={() => onStartPick('gratitude')}
            className="px-5 py-2.5 text-xs font-medium rounded-full border border-[#b0893b]/38 text-[#7d5e21] dark:text-[#e7c97e] bg-[#fdfaf1]/80 dark:bg-[#b0893b]/12 hover:bg-[#fcf2d6] dark:hover:bg-[#b0893b]/20 transition-colors cursor-pointer whitespace-nowrap"
          >
            A little light
          </button>
          <button
            type="button"
            onClick={() => onStartPick('reflection')}
            className="px-5 py-2.5 text-xs font-medium rounded-full border border-[#74648f]/38 text-[#594b71] dark:text-[#cbc0de] bg-[#f8f5fc]/80 dark:bg-[#74648f]/14 hover:bg-[#eee8f6] dark:hover:bg-[#74648f]/24 transition-colors cursor-pointer whitespace-nowrap"
          >
            A quiet reflection
          </button>
        </div>
      </section>

      {/* Calm Real Counts (No individual chits exposed) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-6 rounded-3xl p-7 sm:p-9 stationery-card border border-[#26211c]/8 dark:border-[#f1ebe1]/10 text-center">
        <div className="space-y-1">
          <div className="font-serif text-4xl sm:text-5xl font-normal text-[#26211c] dark:text-[#f1ebe1] tabular-nums">
            {memories.length}
          </div>
          <div className="text-xs text-[#655d54] dark:text-[#aba195]">Total kept</div>
        </div>
        <div className="space-y-1">
          <div className="font-serif text-4xl sm:text-5xl font-normal text-[#9e7830] dark:text-[#e7c97e] tabular-nums">
            {gratitudeCount}
          </div>
          <div className="text-xs text-[#655d54] dark:text-[#aba195]">Gratitude</div>
        </div>
        <div className="space-y-1">
          <div className="font-serif text-4xl sm:text-5xl font-normal text-[#6c5c86] dark:text-[#cbc0de] tabular-nums">
            {reflectionCount}
          </div>
          <div className="text-xs text-[#655d54] dark:text-[#aba195]">Reflection</div>
        </div>
        <div className="space-y-1">
          <div className="font-serif text-4xl sm:text-5xl font-normal text-[#6c7f67] dark:text-[#a8bca2] tabular-nums">
            {keepsakeCount}
          </div>
          <div className="text-xs text-[#655d54] dark:text-[#aba195]">Saved keepsakes</div>
        </div>
      </section>

      {/* Years Collected (Counts only — zero snippets) */}
      <section className="space-y-5">
        <h2 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
          Years resting in your jars
        </h2>
        {yearTimeline.length === 0 ? (
          <div className="py-10 text-center rounded-2xl border border-dashed border-[#26211c]/15 dark:border-[#f1ebe1]/15 space-y-3">
            <p className="font-serif italic text-2xl text-[#26211c] dark:text-[#f1ebe1]">
              Your first year is waiting to begin.
            </p>
            <button
              type="button"
              onClick={() => onAddMemory('gratitude')}
              className="px-5 py-2 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] cursor-pointer"
            >
              Write your first chit
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#26211c]/8 dark:divide-[#f1ebe1]/8 border-t border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8">
            {yearTimeline.map(([year, counts]) => {
              const total = counts.gratitude + counts.reflection;
              return (
                <div
                  key={year}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1] tabular-nums">
                    {year}
                  </div>
                  <div className="text-xs sm:text-sm text-[#655d54] dark:text-[#aba195] tabular-nums flex items-center gap-3">
                    <span>
                      {total} {total === 1 ? 'memory' : 'memories'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9e7830] dark:text-[#e7c97e]">
                      {counts.gratitude} gratitude
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#6c5c86] dark:text-[#cbc0de]">
                      {counts.reflection} reflection
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* December Ritual Sanctuary Note */}
      <section className="rounded-3xl p-7 sm:p-9 stationery-card border border-[#26211c]/8 dark:border-[#f1ebe1]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-lg">
          <p className="inline-flex items-center gap-1.5 text-xs text-[#655d54] dark:text-[#aba195]">
            {!countdown.isUnlocked && <Lock className="w-3 h-3 text-[#b0893b] dark:text-[#e7c97e]" />}
            <span>
              {countdown.isUnlocked
                ? `December ${countdown.year} is here`
                : `Opens December 1, ${countdown.year}`}
            </span>
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#26211c] dark:text-[#f1ebe1]">
            {countdown.isUnlocked
              ? 'Open all your memories together.'
              : `Your full collection opens in ${countdown.days} ${countdown.days === 1 ? 'day' : 'days'}.`}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('ritual')}
          className="px-5 py-2.5 text-xs font-medium rounded-full border border-[#26211c]/16 dark:border-[#f1ebe1]/18 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/4 dark:hover:bg-[#f1ebe1]/6 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {countdown.isUnlocked ? 'Enter the Ritual' : 'View countdown'}
        </button>
      </section>
    </main>
  );
}
