import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Download,
  Lock,
  Sparkles,
} from 'lucide-react';
import { FutureLetterCard } from '@/src/components/FutureLetterCard';
import { MemoryJar } from '@/src/components/MemoryJar';
import { exportKeepsakePdf } from '@/src/lib/export';
import { getRitualCountdown } from '@/src/lib/ritualSchedule';
import { fetchEncryptedRitual, saveEncryptedRitual } from '@/src/lib/storage';
import type {
  DecryptedMemory,
  JarType,
  RitualPayload,
  SealedFutureLetter,
} from '@/src/types';
import type { PickMode } from './PickChitPage';

interface RitualPageProps {
  userId?: string;
  masterKey?: CryptoKey | null;
  memories: DecryptedMemory[];
  futureLetters: SealedFutureLetter[];
  onAddFutureLetter: (letter: SealedFutureLetter) => Promise<void>;
  onDeleteFutureLetter: (letter: SealedFutureLetter) => Promise<void>;
  onToggleMemorable: (memory: DecryptedMemory) => Promise<void>;
  onStartPick?: (mode: PickMode) => void;
  onAddMemory?: (jarType?: JarType) => void;
}

const RITUAL_COVER = '/src/assets/images/ritual_candle_cover_1798367364334.jpg';

type RitualStep = 'welcome' | 'gratitude' | 'reflection' | 'summary';

function formatReadableDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function RitualPage({
  userId,
  masterKey,
  memories,
  futureLetters,
  onAddFutureLetter,
  onDeleteFutureLetter,
  onToggleMemorable,
  onStartPick,
  onAddMemory,
}: RitualPageProps) {
  const [countdown, setCountdown] = useState(() => getRitualCountdown());
  const currentYear = String(countdown.year);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getRitualCountdown());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const availableYears = useMemo(() => {
    const set = new Set<string>([currentYear]);
    memories.forEach((m) => set.add(String(m.memoryYear)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [memories, currentYear]);

  const [selectedYear, setSelectedYear] = useState<string>(currentYear);
  const [step, setStep] = useState<RitualStep>('welcome');
  const [cardIndex, setCardIndex] = useState(0);

  const [ritualData, setRitualData] = useState<RitualPayload>({
    memorableIds: [],
    personalAchievements: '',
    personalLessons: '',
  });
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSavedAt, setNotesSavedAt] = useState('');

  const yearMemories = useMemo(
    () =>
      memories
        .filter((m) => String(m.memoryYear) === selectedYear)
        .sort((a, b) => a.memoryDate.localeCompare(b.memoryDate)),
    [memories, selectedYear],
  );
  const yearGratitude = useMemo(
    () => yearMemories.filter((m) => m.jarType === 'gratitude'),
    [yearMemories],
  );
  const yearReflection = useMemo(
    () => yearMemories.filter((m) => m.jarType === 'reflection'),
    [yearMemories],
  );

  const memorableMemories = useMemo(
    () => yearMemories.filter((m) => m.memorable),
    [yearMemories],
  );

  useEffect(() => {
    let active = true;
    setStep('welcome');
    setCardIndex(0);
    setNotesSavedAt('');

    if (!userId || !masterKey) {
      return () => {
        active = false;
      };
    }

    fetchEncryptedRitual(userId, masterKey, selectedYear)
      .then((loaded) => {
        if (!active) return;
        if (loaded) {
          setRitualData(loaded);
        } else {
          setRitualData({
            memorableIds: [],
            personalAchievements: '',
            personalLessons: '',
          });
        }
      })
      .catch(() => {
        // Keep empty default if ritual doc hasn't been created yet
      });

    return () => {
      active = false;
    };
  }, [userId, masterKey, selectedYear]);

  const persistRitual = async (next: RitualPayload) => {
    setSavingNotes(true);
    try {
      const payload: RitualPayload = {
        ...next,
        memorableIds: memorableMemories.map((m) => m.id),
        lastRevisitedAt: new Date().toISOString(),
      };
      if (userId && masterKey) {
        await saveEncryptedRitual(userId, masterKey, selectedYear, payload);
        setNotesSavedAt('Saved encrypted');
      } else {
        setNotesSavedAt('Saved in preview');
      }
      setRitualData(payload);
      window.setTimeout(() => setNotesSavedAt(''), 2500);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleExportYearPdf = () => {
    exportKeepsakePdf({
      title: `My ${selectedYear} Keepsake`,
      subtitle: '“Before we turn the page, let’s look at everything we carried.”',
      memories: yearMemories,
      ritual: ritualData,
      filename: `little-things-kept-${selectedYear}.pdf`,
    });
  };

  const activeList = step === 'gratitude' ? yearGratitude : yearReflection;
  const activeMemory = activeList[cardIndex];
  const gratPct = yearMemories.length > 0 ? Math.round((yearGratitude.length / yearMemories.length) * 100) : 50;

  if (!countdown.isUnlocked) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const gratCount = memories.filter((m) => m.jarType === 'gratitude').length;
    const reflCount = memories.filter((m) => m.jarType === 'reflection').length;

    return (
      <main className="max-w-4xl mx-auto px-5 sm:px-8 py-14 sm:py-20 text-center space-y-12">
        <div className="space-y-4 max-w-xl mx-auto">
          <p className="inline-flex items-center gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
            <Lock className="w-3.5 h-3.5 text-[#b0893b] dark:text-[#e7c97e]" />
            <span>Sealed until December {countdown.year}</span>
          </p>
          <h1 className="font-serif text-4xl sm:text-6xl font-normal text-[#26211c] dark:text-[#f1ebe1] leading-[1.08]">
            Your jars open together in December.
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-[#655d54] dark:text-[#aba195]">
            The full Year-End Ritual unlocks on December 1, {countdown.year}, so you can sit with
            every moment at once and truly witness how much you have grown.
          </p>
        </div>

        {/* Live countdown timer */}
        <section
          aria-label={`Countdown to December 1, ${countdown.year}`}
          className="max-w-2xl mx-auto rounded-3xl px-6 py-9 sm:px-10 sm:py-11 stationery-card border border-[#26211c]/8 dark:border-[#f1ebe1]/10"
        >
          <div className="grid grid-cols-4 divide-x divide-[#26211c]/10 dark:divide-[#f1ebe1]/10">
            <div className="px-2 sm:px-4 space-y-1.5">
              <div className="font-serif text-4xl sm:text-6xl font-normal text-[#26211c] dark:text-[#f1ebe1] tabular-nums">
                {countdown.days}
              </div>
              <div className="text-[11px] sm:text-xs text-[#655d54] dark:text-[#aba195]">
                Days
              </div>
            </div>
            <div className="px-2 sm:px-4 space-y-1.5">
              <div className="font-serif text-4xl sm:text-6xl font-normal text-[#9e7830] dark:text-[#e7c97e] tabular-nums">
                {pad(countdown.hours)}
              </div>
              <div className="text-[11px] sm:text-xs text-[#655d54] dark:text-[#aba195]">
                Hours
              </div>
            </div>
            <div className="px-2 sm:px-4 space-y-1.5">
              <div className="font-serif text-4xl sm:text-6xl font-normal text-[#6c5c86] dark:text-[#cbc0de] tabular-nums">
                {pad(countdown.minutes)}
              </div>
              <div className="text-[11px] sm:text-xs text-[#655d54] dark:text-[#aba195]">
                Minutes
              </div>
            </div>
            <div className="px-2 sm:px-4 space-y-1.5">
              <div className="font-serif text-4xl sm:text-6xl font-normal text-[#6c7f67] dark:text-[#a8bca2] tabular-nums">
                {pad(countdown.seconds)}
              </div>
              <div className="text-[11px] sm:text-xs text-[#655d54] dark:text-[#aba195]">
                Seconds
              </div>
            </div>
          </div>
          <p className="mt-7 text-xs text-[#655d54] dark:text-[#aba195] tabular-nums">
            {gratCount} gratitude {gratCount === 1 ? 'note' : 'notes'} and {reflCount}{' '}
            {reflCount === 1 ? 'reflection' : 'reflections'} resting safely inside, waiting for
            December {countdown.year}.
          </p>
        </section>

        {/* Both jars resting peacefully sealed */}
        <div className="flex items-end justify-center gap-4 sm:gap-10">
          <MemoryJar jarType="gratitude" count={gratCount} size="md" />
          <MemoryJar jarType="reflection" count={reflCount} size="md" />
        </div>

        {/* Letters to Future Me */}
        <div className="pt-2">
          <FutureLetterCard
            letters={futureLetters}
            defaultUnlockYear={countdown.year}
            onAddLetter={onAddFutureLetter}
            onDeleteLetter={onDeleteFutureLetter}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {onStartPick && (
            <button
              type="button"
              onClick={() => onStartPick('surprise')}
              className="inline-flex items-center gap-2 px-7 py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Pick a random chit while you wait
            </button>
          )}
          {onAddMemory && (
            <button
              type="button"
              onClick={() => onAddMemory('gratitude')}
              className="px-5 py-3 text-sm text-[#4f473f] dark:text-[#d5cdc1] underline underline-offset-4 decoration-[#26211c]/25 dark:decoration-[#f1ebe1]/25 hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
            >
              Add a memory
            </button>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
      {/* Top Year & Step Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#26211c]/10 dark:border-[#f1ebe1]/10 pb-5">
        <div className="flex items-center gap-4 text-xs text-[#655d54] dark:text-[#aba195]">
          {(['welcome', 'gratitude', 'reflection', 'summary'] as RitualStep[]).map((s, idx) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStep(s);
                setCardIndex(0);
              }}
              className={`capitalize transition-colors cursor-pointer whitespace-nowrap ${
                step === s
                  ? 'text-[#26211c] dark:text-[#f1ebe1] font-medium underline underline-offset-8 decoration-[#b0893b]'
                  : 'hover:text-[#26211c] dark:hover:text-[#f1ebe1]'
              }`}
            >
              {idx + 1}. {s}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
          <span>Year</span>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
          >
            {availableYears.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Welcome */}
        {step === 'welcome' && (
          <motion.section
            key="welcome"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="space-y-8"
          >
            <div className="relative overflow-hidden rounded-2xl aspect-[16/9] sm:aspect-[21/9] bg-[#2a231c]">
              <img
                src={RITUAL_COVER}
                alt="Softly glowing beeswax candle beside an open linen-bound keepsake book and dried lavender"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#1a1511]/82 via-[#1a1511]/25 to-transparent"
              />
              <div className="absolute inset-0 flex flex-col justify-end p-7 sm:p-12 text-[#fdfbf7]">
                <p className="text-xs opacity-85 mb-2">Year-End Ritual · {selectedYear}</p>
                <h1 className="font-serif text-3xl sm:text-5xl font-normal leading-tight max-w-2xl">
                  Before we turn the page, let’s look at everything we carried.
                </h1>
              </div>
            </div>

            <div className="max-w-2xl mx-auto text-center space-y-5">
              <p className="text-sm sm:text-base leading-relaxed text-[#655d54] dark:text-[#aba195]">
                In {selectedYear}, you saved{' '}
                <span className="font-medium text-[#26211c] dark:text-[#f1ebe1] tabular-nums">
                  {yearMemories.length}
                </span>{' '}
                {yearMemories.length === 1 ? 'memory' : 'memories'} —{' '}
                <span className="text-[#9e7830] dark:text-[#e7c97e] tabular-nums">
                  {yearGratitude.length} of gratitude
                </span>{' '}
                and{' '}
                <span className="text-[#6c5c86] dark:text-[#cbc0de] tabular-nums">
                  {yearReflection.length} of reflection
                </span>
                . Nothing is ever deleted when you revisit a year.
              </p>

              <button
                type="button"
                onClick={() => {
                  setStep('gratitude');
                  setCardIndex(0);
                }}
                className="inline-flex items-center gap-2 px-7 py-3 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
              >
                Open the Gratitude Jar
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {futureLetters.length > 0 && (
              <div className="pt-4">
                <FutureLetterCard
                  letters={futureLetters}
                  defaultUnlockYear={countdown.year}
                  onAddLetter={onAddFutureLetter}
                  onDeleteLetter={onDeleteFutureLetter}
                />
              </div>
            )}
          </motion.section>
        )}

        {/* Step 2 & 3: Revisit memories one by one */}
        {(step === 'gratitude' || step === 'reflection') && (
          <motion.section
            key={step}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="space-y-8"
          >
            <div className="flex flex-col items-center text-center space-y-3">
              <MemoryJar jarType={step} count={activeList.length} isOpen size="md" />
              <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
                {step === 'gratitude'
                  ? `Gratitude from ${selectedYear}`
                  : `Reflections from ${selectedYear}`}
              </h2>
              <p className="text-sm text-[#655d54] dark:text-[#aba195]">
                {step === 'gratitude'
                  ? 'Read each note slowly and mark the moments you want to carry forward.'
                  : 'Meet each lesson and challenge with quiet honesty and grace.'}
              </p>
            </div>

            {activeList.length === 0 ? (
              <div className="max-w-lg mx-auto rounded-2xl p-10 text-center bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-3">
                <p className="font-serif italic text-2xl text-[#26211c] dark:text-[#f1ebe1]">
                  No {step} notes were saved in {selectedYear}.
                </p>
                <p className="text-sm text-[#655d54] dark:text-[#aba195]">
                  That is completely okay. You can move gently to the next step whenever you are ready.
                </p>
              </div>
            ) : (
              <div className="max-w-2xl mx-auto">
                <AnimatePresence mode="wait">
                  <motion.article
                    key={activeMemory.id}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.28 }}
                    className={`rounded-2xl p-8 sm:p-12 border shadow-[0_14px_40px_rgba(38,33,28,0.06)] space-y-5 ${
                      step === 'gratitude'
                        ? 'bg-[#fdfaf2] dark:bg-[#231f1a] border-[#b0893b]/22 dark:border-[#e7c97e]/20'
                        : 'bg-[#faf8fc] dark:bg-[#211d24] border-[#74648f]/22 dark:border-[#cbc0de]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4 text-xs text-[#655d54] dark:text-[#aba195]">
                      <span className="tabular-nums">
                        {cardIndex + 1} of {activeList.length} · {formatReadableDate(activeMemory.memoryDate)}
                      </span>
                      <button
                        type="button"
                        onClick={() => void onToggleMemorable(activeMemory)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                          activeMemory.memorable
                            ? 'border-[#6c7f67] bg-[#6c7f67]/12 text-[#475942] dark:text-[#b4c8ae]'
                            : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 hover:border-[#26211c]/28'
                        }`}
                      >
                        <Bookmark className="w-3 h-3" />
                        {activeMemory.memorable ? 'Most memorable' : 'Keep in summary'}
                      </button>
                    </div>

                    {activeMemory.title && (
                      <h3 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                        {activeMemory.title}
                      </h3>
                    )}

                    <p className="text-[16px] leading-[1.85] text-[#26211c]/90 dark:text-[#f1ebe1]/90 whitespace-pre-wrap">
                      {activeMemory.content}
                    </p>

                    {activeMemory.tags.length > 0 && (
                      <div className="pt-2 text-xs text-[#655d54] dark:text-[#aba195]">
                        {activeMemory.tags.map((t) => `#${t}`).join('  ·  ')}
                      </div>
                    )}
                  </motion.article>
                </AnimatePresence>

                <div className="mt-6 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={cardIndex === 0}
                    onClick={() => setCardIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={cardIndex >= activeList.length - 1}
                    onClick={() => setCardIndex((i) => Math.min(activeList.length - 1, i + 1))}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    Next
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep(step === 'gratitude' ? 'welcome' : 'gratitude');
                  setCardIndex(0);
                }}
                className="px-4 py-2.5 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(step === 'gratitude' ? 'reflection' : 'summary');
                  setCardIndex(0);
                }}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer"
              >
                {step === 'gratitude' ? 'Continue to Reflection Jar' : 'View year-end summary'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.section>
        )}

        {/* Step 4: Year-End Summary */}
        {step === 'summary' && (
          <motion.section
            key="summary"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.35 }}
            className="space-y-12"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2">
                <p className="text-xs text-[#655d54] dark:text-[#aba195]">Year in Keepsakes</p>
                <h2 className="font-serif text-4xl sm:text-5xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
                  Your {selectedYear} Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={handleExportYearPdf}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer whitespace-nowrap self-start"
              >
                <Download className="w-4 h-4" />
                Export keepsake PDF
              </button>
            </div>

            {/* Real counts & equal visual balance bar */}
            <div className="rounded-2xl p-7 sm:p-9 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-6">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="font-serif text-4xl text-[#26211c] dark:text-[#f1ebe1] tabular-nums">
                    {yearMemories.length}
                  </div>
                  <div className="text-xs text-[#655d54] dark:text-[#aba195] mt-1">
                    Total memories
                  </div>
                </div>
                <div>
                  <div className="font-serif text-4xl text-[#9e7830] dark:text-[#e7c97e] tabular-nums">
                    {yearGratitude.length}
                  </div>
                  <div className="text-xs text-[#655d54] dark:text-[#aba195] mt-1">
                    Gratitude
                  </div>
                </div>
                <div>
                  <div className="font-serif text-4xl text-[#6c5c86] dark:text-[#cbc0de] tabular-nums">
                    {yearReflection.length}
                  </div>
                  <div className="text-xs text-[#655d54] dark:text-[#aba195] mt-1">
                    Reflection
                  </div>
                </div>
              </div>

              {yearMemories.length > 0 && (
                <div className="space-y-2">
                  <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#f0e9dc] dark:bg-[#2c2722]">
                    <div
                      className="h-full bg-[#d2ae5e] transition-all duration-500"
                      style={{ width: `${gratPct}%` }}
                    />
                    <div
                      className="h-full bg-[#9b8bb8] transition-all duration-500"
                      style={{ width: `${100 - gratPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-[#655d54] dark:text-[#aba195] tabular-nums">
                    <span>{gratPct}% gratitude</span>
                    <span>{100 - gratPct}% reflection</span>
                  </div>
                </div>
              )}
            </div>

            {/* Most Memorable Moments */}
            <div className="space-y-4">
              <h3 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                Most memorable moments
              </h3>
              {memorableMemories.length === 0 ? (
                <p className="text-sm text-[#655d54] dark:text-[#aba195]">
                  Mark any memory as “Most memorable” while reading through your jars to gather them here.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {memorableMemories.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl p-6 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-2"
                    >
                      <div className="text-xs text-[#655d54] dark:text-[#aba195]">
                        {m.jarType === 'gratitude' ? 'Gratitude' : 'Reflection'} · {formatReadableDate(m.memoryDate)}
                      </div>
                      {m.title && (
                        <h4 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
                          {m.title}
                        </h4>
                      )}
                      <p className="text-sm leading-relaxed text-[#4b443d] dark:text-[#d5cdc1] whitespace-pre-wrap">
                        {m.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Personal Lessons & Achievements (Saved encrypted in Firestore) */}
            <div className="rounded-2xl p-7 sm:p-9 bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/10 dark:border-[#f1ebe1]/10 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                    In your own words
                  </h3>
                  <p className="text-xs text-[#655d54] dark:text-[#aba195]">
                    Encrypted on your device and saved alongside {selectedYear}.
                  </p>
                </div>
                {notesSavedAt && (
                  <span className="inline-flex items-center gap-1 text-xs text-[#6c7f67]">
                    <Check className="w-3.5 h-3.5" />
                    {notesSavedAt}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label
                    htmlFor="ritual-achievements"
                    className="block font-serif italic text-lg text-[#26211c] dark:text-[#f1ebe1]"
                  >
                    Achievements & bright spots to honor
                  </label>
                  <textarea
                    id="ritual-achievements"
                    rows={5}
                    value={ritualData.personalAchievements}
                    onChange={(e) =>
                      setRitualData((prev) => ({ ...prev, personalAchievements: e.target.value }))
                    }
                    placeholder="What are you quietly proud of from this year?"
                    className="w-full rounded-xl p-4 text-sm leading-relaxed bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                  />
                </div>
                <div className="space-y-2">
                  <label
                    htmlFor="ritual-lessons"
                    className="block font-serif italic text-lg text-[#26211c] dark:text-[#f1ebe1]"
                  >
                    Lessons & gentleness carried forward
                  </label>
                  <textarea
                    id="ritual-lessons"
                    rows={5}
                    value={ritualData.personalLessons}
                    onChange={(e) =>
                      setRitualData((prev) => ({ ...prev, personalLessons: e.target.value }))
                    }
                    placeholder="What did this year teach you about yourself?"
                    className="w-full rounded-xl p-4 text-sm leading-relaxed bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#74648f]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={() => void persistRitual(ritualData)}
                  className="px-5 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {savingNotes ? 'Encrypting & saving...' : 'Save year-end notes'}
                </button>
              </div>
            </div>

            {/* Chronological Highlights */}
            {yearMemories.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                  Timeline of {selectedYear}
                </h3>
                <div className="divide-y divide-[#26211c]/8 dark:divide-[#f1ebe1]/8 border-t border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8">
                  {yearMemories.map((m) => (
                    <div key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
                      <span className="text-xs text-[#655d54] dark:text-[#aba195] w-36 shrink-0 tabular-nums">
                        {formatReadableDate(m.memoryDate)}
                      </span>
                      <div className="flex-1 min-w-0">
                        <span
                          className={`text-xs mr-2 ${
                            m.jarType === 'gratitude'
                              ? 'text-[#9e7830] dark:text-[#e7c97e]'
                              : 'text-[#6c5c86] dark:text-[#cbc0de]'
                          }`}
                        >
                          {m.jarType === 'gratitude' ? 'Gratitude' : 'Reflection'}
                        </span>
                        <span className="text-sm text-[#26211c] dark:text-[#f1ebe1]">
                          {m.title || (m.content.length > 100 ? `${m.content.slice(0, 100)}…` : m.content)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
