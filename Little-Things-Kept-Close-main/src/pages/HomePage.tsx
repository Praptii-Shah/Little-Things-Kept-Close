import { useMemo, useState } from 'react';
import { BookOpen, Mail } from 'lucide-react';
import { MemoryJar } from '@/src/components/MemoryJar';
import { getDailyQuote } from '@/src/data/quotes';
import { getRitualCountdown } from '@/src/lib/ritualSchedule';
import { getCurrentSeason } from '@/src/lib/season';
import { playCorkPop, unlockAudio } from '@/src/lib/sound';
import type { AppView, DecryptedMemory, JarType } from '@/src/types';

interface HomePageProps {
  memories: DecryptedMemory[];
  shakingJar: JarType | null;
  rippleKeys: Record<JarType, number>;
  hasFutureLetter?: boolean;
  onAddMemory: (jarType: JarType) => void;
  onNavigate: (view: AppView) => void;
  onOpenLetter?: () => void;
  onOpenQuote?: () => void;
}

const GRATITUDE_BOTANICAL = '/src/assets/images/jar_gratitude_backdrop_1798367364872.jpg';
const REFLECTION_BOTANICAL = '/src/assets/images/jar_reflection_backdrop_1798367365036.jpg';

export function HomePage({
  memories,
  shakingJar,
  rippleKeys,
  hasFutureLetter = false,
  onAddMemory,
  onNavigate,
  onOpenLetter,
  onOpenQuote,
}: HomePageProps) {
  const ritualInfo = getRitualCountdown();
  const season = useMemo(() => getCurrentSeason(), []);
  const [clickedJar, setClickedJar] = useState<JarType | null>(null);
  const quote = useMemo(() => getDailyQuote(), []);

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

  const handleJarInteract = (jar: JarType) => {
    unlockAudio();
    playCorkPop();
    setClickedJar(jar);
    window.setTimeout(() => {
      setClickedJar(null);
      onAddMemory(jar);
    }, 340);
  };

  return (
    <main className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-5 sm:pt-6 pb-16">
      {/* Subtle seasonal ambient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-16 h-[520px] -z-10 opacity-85 dark:opacity-28"
        style={{ background: season.washGradient }}
      />

      {/* Airy Editorial Hero */}
      <section className="max-w-2xl mx-auto text-center space-y-2 sm:space-y-2.5">
        <p className="inline-flex items-center gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: season.accentDot }}
          />
          <span>
            {season.label} · {season.whisper}
          </span>
        </p>
        <h1 className="font-serif text-[2.25rem] sm:text-[2.85rem] lg:text-[3.15rem] font-normal tracking-tight text-[#26211c] dark:text-[#f1ebe1] leading-[1.06]">
          Little things, kept close.
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[#655d54] dark:text-[#aba195] max-w-xl mx-auto">
          Some moments deserve to be celebrated. Some deserve to be understood.
          Collect them gently, and let them find you when you need them most.
        </p>
      </section>

      {/* Open-Air Tabletop Showcase — Two Large Sculptural Glass Jars */}
      <section aria-label="Your two memory jars" className="relative mt-6 sm:mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-10 lg:gap-20 items-end">
          {/* Gratitude Jar resting openly on warm sunlit ivory */}
          <div className="relative flex flex-col items-center text-center">
            {/* Soft faded botanical paper whisper behind jar */}
            <div
              aria-hidden="true"
              className="absolute top-6 left-1/2 -translate-x-1/2 w-64 sm:w-72 h-72 sm:h-80 rounded-[3rem] overflow-hidden opacity-25 dark:opacity-12 pointer-events-none"
              style={{
                maskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                WebkitMaskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
              }}
            >
              <img
                src={GRATITUDE_BOTANICAL}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="relative z-10 w-full flex justify-center">
              <MemoryJar
                jarType="gratitude"
                count={gratitudeCount}
                isOpen={clickedJar === 'gratitude'}
                isShaking={shakingJar === 'gratitude' || clickedJar === 'gratitude'}
                rippleKey={rippleKeys.gratitude}
                size="xl"
                onClick={() => handleJarInteract('gratitude')}
              />
            </div>

            {/* Delicate shelf edge hairline directly beneath the jar */}
            <div
              aria-hidden="true"
              className="w-56 sm:w-72 h-px bg-gradient-to-r from-transparent via-[#b0893b]/35 to-transparent mt-1 mb-7"
            />

            <div className="max-w-xs space-y-2">
              <h2 className="font-serif text-[2.1rem] leading-tight font-normal text-[#26211c] dark:text-[#f1ebe1]">
                Gratitude Jar
              </h2>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                Small joys, quiet kindnesses, and light worth holding onto.
              </p>
              <p className="pt-1 text-xs text-[#9e7830] dark:text-[#e7c97e] tabular-nums">
                {gratitudeCount}{' '}
                {gratitudeCount === 1 ? 'memory kept' : 'memories kept'}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-center">
              <button
                type="button"
                onClick={() => onAddMemory('gratitude')}
                className="px-6 py-2.5 text-xs font-medium rounded-full border border-[#b0893b]/45 text-[#7d5e21] dark:text-[#e7c97e] bg-[#fdfaf1]/85 dark:bg-[#b0893b]/14 hover:bg-[#fcf2d6] dark:hover:bg-[#b0893b]/24 transition-colors cursor-pointer whitespace-nowrap"
              >
                Add a note
              </button>
            </div>
          </div>

          {/* Reflection Jar resting openly on warm sunlit ivory */}
          <div className="relative flex flex-col items-center text-center">
            {/* Soft faded botanical paper whisper behind jar */}
            <div
              aria-hidden="true"
              className="absolute top-6 left-1/2 -translate-x-1/2 w-64 sm:w-72 h-72 sm:h-80 rounded-[3rem] overflow-hidden opacity-25 dark:opacity-12 pointer-events-none"
              style={{
                maskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
                WebkitMaskImage: 'radial-gradient(circle, black 35%, transparent 72%)',
              }}
            >
              <img
                src={REFLECTION_BOTANICAL}
                alt=""
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="relative z-10 w-full flex justify-center">
              <MemoryJar
                jarType="reflection"
                count={reflectionCount}
                isOpen={clickedJar === 'reflection'}
                isShaking={shakingJar === 'reflection' || clickedJar === 'reflection'}
                rippleKey={rippleKeys.reflection}
                size="xl"
                onClick={() => handleJarInteract('reflection')}
              />
            </div>

            {/* Delicate shelf edge hairline directly beneath the jar */}
            <div
              aria-hidden="true"
              className="w-56 sm:w-72 h-px bg-gradient-to-r from-transparent via-[#74648f]/35 to-transparent mt-1 mb-7"
            />

            <div className="max-w-xs space-y-2">
              <h2 className="font-serif text-[2.1rem] leading-tight font-normal text-[#26211c] dark:text-[#f1ebe1]">
                Reflection Jar
              </h2>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                Challenges, honest moments, and lessons carried forward.
              </p>
              <p className="pt-1 text-xs text-[#6c5c86] dark:text-[#cbc0de] tabular-nums">
                {reflectionCount}{' '}
                {reflectionCount === 1 ? 'memory kept' : 'memories kept'}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-center">
              <button
                type="button"
                onClick={() => onAddMemory('reflection')}
                className="px-6 py-2.5 text-xs font-medium rounded-full border border-[#74648f]/45 text-[#594b71] dark:text-[#cbc0de] bg-[#f8f5fc]/85 dark:bg-[#74648f]/14 hover:bg-[#eee8f6] dark:hover:bg-[#74648f]/24 transition-colors cursor-pointer whitespace-nowrap"
              >
                Add a note
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Curated Daily Quote */}
      <section className="max-w-xl mx-auto text-center mt-14 sm:mt-20 pt-6 pb-2 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8">
        <figure className="pt-8 space-y-2.5">
          <blockquote className="font-serif italic text-2xl sm:text-[1.65rem] leading-relaxed text-[#3a332c] dark:text-[#dfd6c8]">
            “{quote.text}”
          </blockquote>
          <figcaption className="text-xs text-[#655d54] dark:text-[#aba195]">
            {quote.author ? `Today’s quote · ${quote.author}` : 'Today’s quiet quote'}
          </figcaption>
          {onOpenQuote && (
            <button
              type="button"
              onClick={onOpenQuote}
              className="mt-2 inline-block text-xs text-[#9e7830] dark:text-[#e7c97e] hover:underline underline-offset-4 cursor-pointer"
            >
              Open quote card
            </button>
          )}
        </figure>
      </section>

      {/* Quiet Invitations: Digital Scrapbook & Letter to Future Me */}
      <section className="max-w-3xl mx-auto mt-14 sm:mt-20 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('scrapbook')}
          className="text-left rounded-3xl p-6 sm:p-7 stationery-card border border-[#b0893b]/22 dark:border-[#e7c97e]/20 hover:border-[#b0893b]/50 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-300 ease-out cursor-pointer space-y-2.5"
        >
          <div className="inline-flex items-center gap-2 text-xs text-[#9e7830] dark:text-[#e7c97e] font-medium">
            <BookOpen className="w-4 h-4" />
            Digital Scrapbook
          </div>
          <h3 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
            A quiet book of days
          </h3>
          <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            Write freely or with prompts, add photos to your pages, draw with glow
            markers, stickers, and custom handwriting.
          </p>
        </button>

        <button
          type="button"
          onClick={() => (onOpenLetter ? onOpenLetter() : onNavigate('scrapbook'))}
          className="text-left rounded-3xl p-6 sm:p-7 stationery-card border border-[#74648f]/24 dark:border-[#cbc0de]/22 hover:border-[#74648f]/55 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-300 ease-out cursor-pointer space-y-2.5"
        >
          <div className="inline-flex items-center gap-2 text-xs text-[#6c5c86] dark:text-[#cbc0de] font-medium">
            <Mail className="w-4 h-4" />
            {hasFutureLetter ? 'Sealed beneath wax' : 'Time-capsule envelope'}
          </div>
          <h3 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
            Letter to Future Me
          </h3>
          <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195]">
            {hasFutureLetter
              ? 'Your sealed envelopes are resting safely encrypted until the dates you chose.'
              : 'Write to your future self and pick any date you want the wax seal to open.'}
          </p>
        </button>
      </section>

      {/* Minimal Collection Strip (counts only — never exposes individual chits) */}
      <section
        aria-label="Collection summary"
        className="mt-14 sm:mt-20 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 pt-8"
      >
        <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4 text-center text-xs text-[#655d54] dark:text-[#aba195] tabular-nums">
          <span>
            <strong className="font-serif text-xl font-medium text-[#26211c] dark:text-[#f1ebe1] mr-1.5">
              {memories.length}
            </strong>
            kept this lifetime
          </span>
          <span aria-hidden="true" className="hidden sm:inline opacity-40">·</span>
          <span>
            <strong className="font-serif text-xl font-medium text-[#6c7f67] dark:text-[#a8bca2] mr-1.5">
              {keepsakeCount}
            </strong>
            saved in Keepsakes
          </span>
          <span aria-hidden="true" className="hidden sm:inline opacity-40">·</span>
          <button
            type="button"
            onClick={() => onNavigate('ritual')}
            className="underline underline-offset-4 hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
          >
            {ritualInfo.isUnlocked
              ? 'Open the December Ritual'
              : `The Ritual unlocks December ${ritualInfo.year}`}
          </button>
        </div>
      </section>
    </main>
  );
}
