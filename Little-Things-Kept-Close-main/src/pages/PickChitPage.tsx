import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Bookmark, Check, Copy, Lock, Pencil, RotateCw, Sparkles, Trash2 } from 'lucide-react';
import { MemoryJar } from '@/src/components/MemoryJar';
import { playChitOpenSound, playCorkPop, unlockAudio } from '@/src/lib/sound';
import type { DecryptedMemory, JarType } from '@/src/types';

export type PickMode = 'gratitude' | 'reflection' | 'surprise';

const DAILY_PICK_LIMIT = 2;

interface PickChitPageProps {
  memories: DecryptedMemory[];
  initialMode?: PickMode | null;
  todayPickedIds?: string[];
  onRecordPick?: (memoryId: string) => Promise<void>;
  onAddMemory: (jarType?: JarType) => void;
  onEditMemory?: (memory: DecryptedMemory) => void;
  onToggleFavourite: (memory: DecryptedMemory) => Promise<void>;
  onDeleteMemory?: (memory: DecryptedMemory) => Promise<void>;
  onBack: () => void;
}

type RevealStage = 'choose' | 'shake' | 'emerge' | 'unfold' | 'revealed' | 'empty' | 'locked';

function formatReadableDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function PickChitPage({
  memories,
  initialMode = null,
  todayPickedIds = [],
  onRecordPick,
  onAddMemory,
  onEditMemory,
  onToggleFavourite,
  onDeleteMemory,
  onBack,
}: PickChitPageProps) {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<PickMode | null>(null);
  const [stage, setStage] = useState<RevealStage>('choose');
  const [activeJar, setActiveJar] = useState<JarType>('gratitude');
  const [revealedMemory, setRevealedMemory] = useState<DecryptedMemory | null>(null);
  const [emptyJarLabel, setEmptyJarLabel] = useState<string>('');
  const [favBusy, setFavBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [copiedChit, setCopiedChit] = useState(false);
  const [localPickedIds, setLocalPickedIds] = useState<string[]>(todayPickedIds);

  useEffect(() => {
    setLocalPickedIds((prev) => {
      const merged = Array.from(new Set([...todayPickedIds, ...prev]));
      return merged.slice(0, DAILY_PICK_LIMIT);
    });
  }, [todayPickedIds]);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);
  const autoTriggeredRef = useRef<string | null>(null);

  const picksUsedToday = localPickedIds.length;
  const picksRemaining = Math.max(0, DAILY_PICK_LIMIT - picksUsedToday);
  const isDailyLocked = picksRemaining === 0;
  const todayMemories = useMemo(
    () =>
      localPickedIds
        .map((id) => memories.find((m) => m.id === id))
        .filter((m): m is DecryptedMemory => Boolean(m)),
    [localPickedIds, memories],
  );

  const gratitudeMemories = useMemo(
    () => memories.filter((m) => m.jarType === 'gratitude'),
    [memories],
  );
  const reflectionMemories = useMemo(
    () => memories.filter((m) => m.jarType === 'reflection'),
    [memories],
  );

  // Keep revealedMemory in sync if edited or favourited in App state
  useEffect(() => {
    if (!revealedMemory) return;
    const latest = memories.find((m) => m.id === revealedMemory.id);
    if (
      latest &&
      (latest.memorable !== revealedMemory.memorable ||
        latest.content !== revealedMemory.content ||
        latest.title !== revealedMemory.title ||
        latest.jarType !== revealedMemory.jarType ||
        latest.memoryDate !== revealedMemory.memoryDate)
    ) {
      setRevealedMemory(latest);
      setActiveJar(latest.jarType);
    }
  }, [memories, revealedMemory]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return clearTimers;
  }, []);

  const pickRandomMemory = (chosenMode: PickMode): { memory: DecryptedMemory | null; emptyLabel: string } => {
    const pool =
      chosenMode === 'gratitude'
        ? gratitudeMemories
        : chosenMode === 'reflection'
          ? reflectionMemories
          : memories;

    if (pool.length === 0) {
      const label =
        chosenMode === 'gratitude'
          ? 'Gratitude Jar'
          : chosenMode === 'reflection'
            ? 'Reflection Jar'
            : 'jars';
      return { memory: null, emptyLabel: label };
    }

    // Prefer memories not yet drawn today or in this session
    let unseen = pool.filter(
      (m) => !seenIdsRef.current.has(m.id) && !localPickedIds.includes(m.id),
    );
    if (unseen.length === 0) {
      unseen =
        pool.length > 1 && revealedMemory
          ? pool.filter((m) => m.id !== revealedMemory.id)
          : pool;
    }

    const randomIndex = Math.floor(Math.random() * unseen.length);
    const chosen = unseen[randomIndex];
    seenIdsRef.current.add(chosen.id);
    return { memory: chosen, emptyLabel: '' };
  };

  const drawChit = (chosenMode: PickMode) => {
    clearTimers();
    if (localPickedIds.length >= DAILY_PICK_LIMIT) {
      setStage('locked');
      return;
    }

    setMode(chosenMode);
    const { memory, emptyLabel } = pickRandomMemory(chosenMode);

    if (!memory) {
      setRevealedMemory(null);
      setEmptyJarLabel(emptyLabel);
      setActiveJar(chosenMode === 'reflection' ? 'reflection' : 'gratitude');
      setStage('empty');
      return;
    }

    // Record this draw immediately so rapid clicks cannot draw a 3rd chit today
    setLocalPickedIds((prev) =>
      prev.includes(memory.id) ? prev : [...prev, memory.id].slice(0, DAILY_PICK_LIMIT),
    );
    if (onRecordPick) {
      void onRecordPick(memory.id);
    }

    unlockAudio();
    setRevealedMemory(memory);
    setActiveJar(memory.jarType);
    setConfirmDelete(false);

    if (prefersReduced) {
      playChitOpenSound(memory.jarType);
      setStage('revealed');
      return;
    }

    playCorkPop();
    setStage('shake');
    timersRef.current.push(
      window.setTimeout(() => setStage('emerge'), 780),
      window.setTimeout(() => {
        playChitOpenSound(memory.jarType);
        setStage('unfold');
      }, 1560),
      window.setTimeout(() => setStage('revealed'), 2280),
    );
  };

  const openAlreadyDrawnToday = (memory: DecryptedMemory) => {
    clearTimers();
    unlockAudio();
    playChitOpenSound(memory.jarType);
    setRevealedMemory(memory);
    setActiveJar(memory.jarType);
    setConfirmDelete(false);
    setStage('revealed');
  };

  // Support deep-launching directly from a jar click on the homepage
  useEffect(() => {
    if (initialMode && autoTriggeredRef.current !== initialMode) {
      autoTriggeredRef.current = initialMode;
      drawChit(initialMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  const handleToggleFav = async () => {
    if (!revealedMemory || favBusy) return;
    setFavBusy(true);
    try {
      await onToggleFavourite(revealedMemory);
    } finally {
      setFavBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!revealedMemory || !onDeleteMemory || deleteBusy) return;
    setDeleteBusy(true);
    try {
      const deletedId = revealedMemory.id;
      await onDeleteMemory(revealedMemory);
      seenIdsRef.current.delete(deletedId);
      setConfirmDelete(false);
      resetToChoices();
    } finally {
      setDeleteBusy(false);
    }
  };

  const resetToChoices = () => {
    clearTimers();
    setStage('choose');
    setRevealedMemory(null);
    setMode(null);
    setConfirmDelete(false);
  };

  const isGratitudeReveal = revealedMemory?.jarType === 'gratitude';

  return (
    <main className="max-w-5xl mx-auto px-5 sm:px-8 py-10 sm:py-14 min-h-[72vh] flex flex-col overflow-x-clip">
      <div className="mb-8 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={stage === 'choose' ? onBack : resetToChoices}
          className="inline-flex items-center gap-2 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {stage === 'choose' ? 'Back to the jars' : 'Choose differently'}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: The Three Poetic Choices */}
        {stage === 'choose' && (
          <motion.section
            key="choose"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.32 }}
            className="flex-1 flex flex-col items-center justify-center space-y-12 py-4"
          >
            <div className="text-center max-w-xl space-y-4">
              <h1 className="font-serif text-4xl sm:text-6xl font-normal tracking-tight text-[#26211c] dark:text-[#f1ebe1] leading-[1.08]">
                Some days, we all need a little reminder.
              </h1>
              <p className="text-base sm:text-lg text-[#655d54] dark:text-[#aba195]">
                {isDailyLocked
                  ? 'You’ve opened both reminders for today. Come back tomorrow for new ones.'
                  : `Let the jar find a moment for you. · ${picksRemaining} ${picksRemaining === 1 ? 'chit' : 'chits'} left today`}
              </p>
            </div>

            {isDailyLocked ? (
              <div className="w-full max-w-lg rounded-3xl p-8 sm:p-10 stationery-card border border-[#b0893b]/22 dark:border-[#e7c97e]/20 text-center space-y-5">
                <div className="mx-auto w-12 h-12 rounded-full bg-[#faf2de] dark:bg-[#b0893b]/18 border border-[#b0893b]/30 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-[#9e7830] dark:text-[#e7c97e]" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                    Jars resting until tomorrow
                  </h2>
                  <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                    Only two random chits a day—so every memory gets room to breathe.
                  </p>
                </div>
                {todayMemories.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-[#7a6f64] dark:text-[#9c9286]">
                      Revisit today’s chits
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {todayMemories.map((m, i) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => openAlreadyDrawnToday(m)}
                          className="px-4 py-2 text-xs font-medium rounded-full border border-[#26211c]/14 dark:border-[#f1ebe1]/16 bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] hover:border-[#b0893b]/50 transition-colors cursor-pointer"
                        >
                          {m.title ? m.title : `Chit ${i + 1}`}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-4 lg:gap-7 items-stretch">
              {/* Option 1: Gratitude */}
              <button
                type="button"
                onClick={() => drawChit('gratitude')}
                className="group text-left rounded-3xl p-6 md:p-5 lg:p-8 stationery-card border border-[#b0893b]/22 dark:border-[#e7c97e]/20 hover:border-[#b0893b]/55 shadow-[0_14px_36px_rgba(38,33,28,0.04)] hover:shadow-[0_18px_42px_rgba(176,137,59,0.12)] hover:-translate-y-1 active:scale-[0.99] transition-all duration-300 flex flex-col cursor-pointer focus-keepsake"
              >
                <div className="mx-auto mb-5 pointer-events-none">
                  <MemoryJar jarType="gratitude" count={gratitudeMemories.length} size="sm" />
                </div>
                <h2 className="font-serif text-[1.6rem] lg:text-[1.7rem] leading-snug text-[#26211c] dark:text-[#f1ebe1]">
                  I need a little light
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#655d54] dark:text-[#aba195] flex-1">
                  Remember something that made you smile.
                </p>
                <div className="mt-5 pt-4 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 text-xs text-[#9e7830] dark:text-[#e7c97e] tabular-nums">
                  From your Gratitude Jar · {gratitudeMemories.length}{' '}
                  {gratitudeMemories.length === 1 ? 'note' : 'notes'}
                </div>
              </button>

              {/* Option 2: Reflection */}
              <button
                type="button"
                onClick={() => drawChit('reflection')}
                className="group text-left rounded-3xl p-6 md:p-5 lg:p-8 stationery-card border border-[#74648f]/22 dark:border-[#cbc0de]/20 hover:border-[#74648f]/55 shadow-[0_14px_36px_rgba(38,33,28,0.04)] hover:shadow-[0_18px_42px_rgba(116,100,143,0.12)] hover:-translate-y-1 active:scale-[0.99] transition-all duration-300 flex flex-col cursor-pointer focus-keepsake"
              >
                <div className="mx-auto mb-5 pointer-events-none">
                  <MemoryJar jarType="reflection" count={reflectionMemories.length} size="sm" />
                </div>
                <h2 className="font-serif text-[1.6rem] lg:text-[1.7rem] leading-snug text-[#26211c] dark:text-[#f1ebe1]">
                  I want to reflect
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#655d54] dark:text-[#aba195] flex-1">
                  Sometimes, looking back reminds us how far we’ve come.
                </p>
                <div className="mt-5 pt-4 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 text-xs text-[#6c5c86] dark:text-[#cbc0de] tabular-nums">
                  From your Reflection Jar · {reflectionMemories.length}{' '}
                  {reflectionMemories.length === 1 ? 'note' : 'notes'}
                </div>
              </button>

              {/* Option 3: Surprise Me */}
              <button
                type="button"
                onClick={() => drawChit('surprise')}
                className="group text-left rounded-3xl p-6 md:p-5 lg:p-8 stationery-card border border-[#6c7f67]/25 dark:border-[#a8bca2]/22 hover:border-[#6c7f67]/60 shadow-[0_14px_36px_rgba(38,33,28,0.04)] hover:shadow-[0_18px_42px_rgba(108,127,103,0.14)] hover:-translate-y-1 active:scale-[0.99] transition-all duration-300 flex flex-col cursor-pointer focus-keepsake"
              >
                <div className="mx-auto mb-5 h-44 flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#f8e7b7]/65 via-[#f6f1e8] to-[#dbd0ec]/70 dark:from-[#b0893b]/25 dark:via-[#26211c] dark:to-[#74648f]/28 border border-[#26211c]/10 dark:border-[#f1ebe1]/12 flex items-center justify-center shadow-inner transition-transform duration-300 group-hover:scale-105">
                    <Sparkles className="w-8 h-8 text-[#6c7f67] dark:text-[#b4c8ae]" />
                  </div>
                </div>
                <h2 className="font-serif text-[1.7rem] leading-snug text-[#26211c] dark:text-[#f1ebe1]">
                  Surprise me
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#655d54] dark:text-[#aba195] flex-1">
                  Let chance reach into either jar and hand you what you need today.
                </p>
                <div className="mt-5 pt-4 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/8 text-xs text-[#54674f] dark:text-[#a8bca2] tabular-nums">
                  From either jar · {memories.length}{' '}
                  {memories.length === 1 ? 'note' : 'notes'}
                </div>
              </button>
            </div>
            )}
          </motion.section>
        )}

        {/* Calm daily-limit locked screen (when launched directly from homepage jar click) */}
        {stage === 'locked' && (
          <motion.section
            key="locked"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-6 max-w-md mx-auto"
          >
            <div className="mx-auto w-14 h-14 rounded-full bg-[#faf2de] dark:bg-[#b0893b]/18 border border-[#b0893b]/30 flex items-center justify-center">
              <Lock className="w-6 h-6 text-[#9e7830] dark:text-[#e7c97e]" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-3xl sm:text-4xl text-[#26211c] dark:text-[#f1ebe1]">
                That’s your two chits for today
              </h2>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                Let today’s reminders stay with you—the jars will open again tomorrow.
              </p>
            </div>
            {todayMemories.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {todayMemories.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => openAlreadyDrawnToday(m)}
                    className="px-4 py-2 text-xs font-medium rounded-full border border-[#26211c]/14 dark:border-[#f1ebe1]/16 bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] hover:border-[#b0893b]/50 transition-colors cursor-pointer"
                  >
                    {m.title ? `Read “${m.title}”` : `Read chit ${i + 1}`}
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={onBack}
              className="px-6 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer"
            >
              Back to the jars
            </button>
          </motion.section>
        )}

        {/* Graceful empty state */}
        {stage === 'empty' && (
          <motion.section
            key="empty"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-6 max-w-md mx-auto"
          >
            <MemoryJar
              jarType={mode === 'reflection' ? 'reflection' : 'gratitude'}
              count={0}
              size="lg"
            />
            <div className="space-y-2">
              <h2 className="font-serif text-3xl sm:text-4xl text-[#26211c] dark:text-[#f1ebe1]">
                Your {emptyJarLabel} is still quiet
              </h2>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                Add a memory first so the jar has something warm waiting for you next time you
                reach in.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddMemory(mode === 'reflection' ? 'reflection' : 'gratitude')}
              className="px-6 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 cursor-pointer"
            >
              Write your first memory
            </button>
          </motion.section>
        )}

        {/* Shake, Emerge & Unfold choreography */}
        {(stage === 'shake' || stage === 'emerge' || stage === 'unfold') && (
          <motion.section
            key="animating"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center py-6 relative min-h-[460px]"
          >
            {/* Conceal jar identity briefly during Surprise Me shake so the reveal stays a surprise */}
            <div className="relative flex items-center justify-center">
              <MemoryJar
                jarType={mode === 'surprise' && stage === 'shake' ? 'gratitude' : activeJar}
                count={
                  activeJar === 'gratitude'
                    ? gratitudeMemories.length
                    : reflectionMemories.length
                }
                isShaking={stage === 'shake'}
                isOpen={stage === 'emerge' || stage === 'unfold'}
                size="lg"
              />

              {/* Emerging folded chit rising toward center */}
              {(stage === 'emerge' || stage === 'unfold') && (
                <motion.div
                  initial={{ y: 12, scale: 0.25, opacity: 0, rotate: -10 }}
                  animate={
                    stage === 'emerge'
                      ? { y: -118, scale: 0.85, opacity: 1, rotate: 2 }
                      : { y: -135, scale: 1.55, opacity: 1, rotate: 0 }
                  }
                  transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none"
                  style={{ perspective: '900px' }}
                >
                  <motion.div
                    animate={
                      stage === 'unfold'
                        ? { scaleX: 1.28, scaleY: 1.38 }
                        : { scaleX: 1, scaleY: 1 }
                    }
                    transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-28 h-16 rounded-md border shadow-[0_20px_44px_rgba(38,33,28,0.18)] flex items-center justify-center relative ${
                      activeJar === 'gratitude'
                        ? 'bg-[#fffaf0] border-[#c8a252]/45'
                        : 'bg-[#f8f4fc] border-[#8b79ab]/45'
                    }`}
                  >
                    <motion.div
                      animate={stage === 'unfold' ? { rotateX: -120, opacity: 0 } : { rotateX: 0, opacity: 1 }}
                      transition={{ duration: 0.52 }}
                      style={{ transformOrigin: 'top center' }}
                      className={`absolute inset-x-0 top-0 h-1/2 border-b ${
                        activeJar === 'gratitude'
                          ? 'bg-[#f9edd0] border-[#c8a252]/35'
                          : 'bg-[#ece5f6] border-[#8b79ab]/35'
                      }`}
                    />
                    <div
                      className={`w-3.5 h-3.5 rounded-full transition-opacity duration-300 ${
                        stage === 'unfold' ? 'opacity-0' : 'opacity-90'
                      } ${activeJar === 'gratitude' ? 'bg-[#d6ad54]' : 'bg-[#9482b6]'}`}
                    />
                  </motion.div>
                </motion.div>
              )}
            </div>

            <p className="mt-8 font-serif italic text-2xl text-[#4b443d] dark:text-[#dfd6c8]">
              {stage === 'shake'
                ? 'Reaching gently into the jar…'
                : stage === 'emerge'
                  ? 'A moment found you…'
                  : 'Unfolding your note…'}
            </p>
          </motion.section>
        )}

        {/* Final Unfolded Chit Reveal */}
        {stage === 'revealed' && revealedMemory && (
          <motion.section
            key={`revealed-${revealedMemory.id}`}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="flex-1 flex flex-col items-center justify-center py-4 space-y-8"
          >
            {/* Subtle ambient halo behind the unfolded note */}
            <div className="relative w-full max-w-2xl">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-[2.5rem] blur-3xl opacity-55 pointer-events-none"
                style={{
                  background: isGratitudeReveal
                    ? 'radial-gradient(circle, rgba(235, 200, 114, 0.45), transparent 70%)'
                    : 'radial-gradient(circle, rgba(196, 182, 226, 0.45), transparent 70%)',
                }}
              />

              <article
                className={`relative rounded-2xl p-8 sm:p-14 border shadow-[0_24px_60px_rgba(38,33,28,0.09)] space-y-6 ${
                  isGratitudeReveal
                    ? 'bg-[#fffcf4] dark:bg-[#24201a] border-[#b0893b]/28 dark:border-[#e7c97e]/24'
                    : 'bg-[#fbf9fe] dark:bg-[#211d25] border-[#74648f]/28 dark:border-[#cbc0de]/24'
                }`}
              >
                {/* Delicate horizontal paper crease line across center */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-8 top-1/2 h-px bg-[#26211c]/[0.045] dark:bg-[#f1ebe1]/[0.05] pointer-events-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#655d54] dark:text-[#aba195]">
                  <span
                    className={
                      isGratitudeReveal
                        ? 'text-[#9e7830] dark:text-[#e7c97e] font-medium'
                        : 'text-[#6c5c86] dark:text-[#cbc0de] font-medium'
                    }
                  >
                    From the {isGratitudeReveal ? 'Gratitude Jar' : 'Reflection Jar'}
                  </span>
                  <span className="tabular-nums">
                    {formatReadableDate(revealedMemory.memoryDate)}
                  </span>
                </div>

                {revealedMemory.title && (
                  <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1] leading-tight">
                    {revealedMemory.title}
                  </h2>
                )}

                <p className="font-serif text-[1.4rem] sm:text-[1.6rem] leading-[1.65] text-[#26211c] dark:text-[#f1ebe1] whitespace-pre-wrap">
                  {revealedMemory.content}
                </p>

                {revealedMemory.tags.length > 0 && (
                  <div className="pt-2 text-xs text-[#655d54] dark:text-[#aba195]">
                    {revealedMemory.tags.map((t) => `#${t}`).join('  ·  ')}
                  </div>
                )}
              </article>
            </div>

            {/* Quiet grounding reflection underneath */}
            <div className="text-center max-w-lg space-y-1.5">
              <p className="font-serif italic text-2xl text-[#26211c] dark:text-[#f1ebe1]">
                Take a moment with this.
              </p>
              <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
                {isGratitudeReveal
                  ? 'You experienced this once. Let yourself feel it again.'
                  : 'You made it through this moment. Take a moment to notice what it taught you.'}
              </p>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={favBusy}
                onClick={() => void handleToggleFav()}
                className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                  revealedMemory.memorable
                    ? 'border-[#6c7f67] bg-[#6c7f67]/14 text-[#42553d] dark:text-[#b4c8ae]'
                    : 'border-[#26211c]/16 dark:border-[#f1ebe1]/18 bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/4'
                }`}
              >
                <Bookmark className="w-4 h-4" />
                {revealedMemory.memorable ? 'Saved in Keepsakes' : 'Keep this reminder'}
              </button>

              {isDailyLocked ? (
                <span className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full bg-[#26211c]/8 dark:bg-[#f1ebe1]/10 text-[#655d54] dark:text-[#aba195]">
                  <Lock className="w-3.5 h-3.5" />
                  Come back tomorrow
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => drawChit(mode ?? 'surprise')}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  <RotateCw className="w-4 h-4" />
                  {picksRemaining === 1 ? 'Pick last chit today' : 'Pick another'}
                </button>
              )}
            </div>

            {/* Subtle secondary actions: Copy, Edit, and gentle Delete */}
            <div className="pt-1 flex flex-wrap items-center justify-center gap-4 text-xs">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const text = revealedMemory.title
                      ? `${revealedMemory.title}\n\n${revealedMemory.content}`
                      : revealedMemory.content;
                    await navigator.clipboard.writeText(text);
                    setCopiedChit(true);
                    window.setTimeout(() => setCopiedChit(false), 1800);
                  } catch {
                    // Clipboard may be unavailable
                  }
                }}
                className="inline-flex items-center gap-1.5 text-[#7a6f64] dark:text-[#9c9286] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
              >
                {copiedChit ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#6c7f67]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy note
                  </>
                )}
              </button>

              {onEditMemory && (
                <button
                  type="button"
                  onClick={() => onEditMemory(revealedMemory)}
                  className="inline-flex items-center gap-1.5 text-[#7a6f64] dark:text-[#9c9286] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit note
                </button>
              )}

              {onDeleteMemory &&
                (!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 text-[#7a6f64] dark:text-[#9c9286] hover:text-[#9c3d32] dark:hover:text-[#f0a599] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Let this chit go
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-3 rounded-full px-4 py-1.5 border border-[#9c3d32]/25 bg-[#fdfbf7] dark:bg-[#211d19]">
                    <span className="text-[#655d54] dark:text-[#aba195]">
                      Remove this note permanently?
                    </span>
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={() => void handleConfirmDelete()}
                      className="font-medium text-[#9c3d32] dark:text-[#f0a599] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {deleteBusy ? 'Removing…' : 'Remove'}
                    </button>
                    <button
                      type="button"
                      disabled={deleteBusy}
                      onClick={() => setConfirmDelete(false)}
                      className="text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
                    >
                      Keep
                    </button>
                  </div>
                ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
