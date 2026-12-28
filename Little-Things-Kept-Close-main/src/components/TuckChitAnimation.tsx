import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import { MemoryJar } from './MemoryJar';
import type { JarType } from '@/src/types';

interface TuckChitAnimationProps {
  jarType: JarType;
  title: string;
  content: string;
  memoryDate: string;
  newCount: number;
  isEdit?: boolean;
  onComplete: () => void;
}

type Stage = 'lift' | 'fold' | 'fly' | 'settle';

function formatNoteDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function TuckChitAnimation({
  jarType,
  title,
  content,
  memoryDate,
  newCount,
  isEdit = false,
  onComplete,
}: TuckChitAnimationProps) {
  const prefersReduced = useReducedMotion();
  const [stage, setStage] = useState<Stage>(prefersReduced ? 'settle' : 'lift');
  const [rippleKey, setRippleKey] = useState(0);

  const isGratitude = jarType === 'gratitude';
  const snippet = content.trim().length > 150 ? `${content.trim().slice(0, 150)}…` : content.trim();

  useEffect(() => {
    if (prefersReduced) {
      const done = window.setTimeout(onComplete, 1200);
      return () => window.clearTimeout(done);
    }

    const t1 = window.setTimeout(() => setStage('fold'), 520);
    const t2 = window.setTimeout(() => setStage('fly'), 1480);
    const t3 = window.setTimeout(() => {
      setStage('settle');
      setRippleKey(Date.now());
    }, 2380);
    const t4 = window.setTimeout(onComplete, 3650);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [prefersReduced, onComplete]);

  const paperBg = isGratitude
    ? 'bg-[#fffaf0] border-[#c8a252]/45'
    : 'bg-[#f8f4fc] border-[#8b79ab]/45';
  const sealBg = isGratitude ? 'bg-[#d6ad54]' : 'bg-[#9482b6]';

  return (
    <div className="py-6 sm:py-8 flex flex-col items-center justify-center min-h-[410px] sm:min-h-[450px] relative overflow-hidden">
      {/* Stage scene */}
      <div className="relative w-full flex flex-col items-center justify-end h-[330px] sm:h-[360px]">
        {/* The destination jar anchored below */}
        <motion.div
          animate={{
            opacity: stage === 'lift' ? 0.52 : 1,
            scale: stage === 'fly' ? 1.03 : 1,
          }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="relative z-10"
        >
          <MemoryJar
            jarType={jarType}
            count={stage === 'settle' ? newCount : Math.max(0, newCount - (isEdit ? 0 : 1))}
            isOpen={stage === 'fly'}
            isShaking={stage === 'settle'}
            rippleKey={rippleKey}
            size="md"
          />
        </motion.div>

        {/* Actual written memory note lifting, folding inward into a chit, and gliding into the jar opening */}
        {stage !== 'settle' && (
          <div
            className="absolute inset-x-0 top-0 flex justify-center z-20 pointer-events-none"
            style={{ perspective: '900px' }}
          >
            <motion.div
              initial={{ y: 20, scale: 1, rotate: -1, opacity: 1 }}
              animate={
                stage === 'lift'
                  ? { y: 4, scale: 1.04, rotate: 0.5, opacity: 1 }
                  : stage === 'fold'
                    ? { y: 12, scale: 0.48, rotate: -4, opacity: 1 }
                    : { y: 158, scale: 0.16, rotate: 14, opacity: [1, 1, 0.92, 0] }
              }
              transition={
                stage === 'lift'
                  ? { duration: 0.48, ease: [0.16, 1, 0.3, 1] }
                  : stage === 'fold'
                    ? { duration: 0.85, ease: [0.34, 0.08, 0.25, 1] }
                    : { duration: 0.86, ease: [0.42, 0, 0.2, 1] }
              }
              className="relative w-64 sm:w-72 origin-center"
            >
              {/* Actual written note card */}
              <motion.div
                animate={
                  stage === 'fold' || stage === 'fly'
                    ? { scaleY: 0.58, scaleX: 0.86 }
                    : { scaleY: 1, scaleX: 1 }
                }
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className={`relative rounded-lg border shadow-[0_18px_40px_rgba(38,33,28,0.14)] px-5 py-4 overflow-hidden ${paperBg}`}
              >
                <div className="text-[11px] text-[#655d54] mb-1.5 tabular-nums">
                  {formatNoteDate(memoryDate)}
                </div>
                {title && (
                  <div className="font-serif text-lg leading-tight text-[#26211c] mb-1 truncate">
                    {title}
                  </div>
                )}
                <p className="text-xs leading-relaxed text-[#3d3630] line-clamp-4 whitespace-pre-wrap">
                  {snippet}
                </p>

                {/* Folding paper flaps closing inward */}
                <motion.div
                  aria-hidden="true"
                  initial={{ rotateX: -92, opacity: 0 }}
                  animate={
                    stage === 'fold' || stage === 'fly'
                      ? { rotateX: 0, opacity: 1 }
                      : { rotateX: -92, opacity: 0 }
                  }
                  transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'top center' }}
                  className={`absolute inset-x-0 top-0 h-[56%] border-b ${paperBg}`}
                />
                <motion.div
                  aria-hidden="true"
                  initial={{ rotateX: 92, opacity: 0 }}
                  animate={
                    stage === 'fold' || stage === 'fly'
                      ? { rotateX: 0, opacity: 1 }
                      : { rotateX: 92, opacity: 0 }
                  }
                  transition={{ duration: 0.55, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'bottom center' }}
                  className={`absolute inset-x-0 bottom-0 h-[56%] border-t ${paperBg}`}
                />
                {/* Envelope crease diagonal triangle overlay */}
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 260 120"
                  preserveAspectRatio="none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: stage === 'fold' || stage === 'fly' ? 1 : 0 }}
                  transition={{ duration: 0.35, delay: 0.42 }}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <path
                    d="M0,0 L130,68 L260,0"
                    fill="none"
                    stroke={isGratitude ? '#b8903e' : '#7b6a9d'}
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                </motion.svg>
                {/* Tiny wax/thread seal appearing as the chit closes */}
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={
                    stage === 'fold' || stage === 'fly'
                      ? { scale: 1, opacity: 1 }
                      : { scale: 0, opacity: 0 }
                  }
                  transition={{ duration: 0.3, delay: 0.55 }}
                  className={`absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full shadow-sm ${sealBg}`}
                />
              </motion.div>
            </motion.div>
          </div>
        )}
      </div>

      {/* Gentle narration below */}
      <motion.div
        key={stage === 'settle' ? 'done' : 'folding'}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mt-4 text-center space-y-1"
      >
        {stage === 'settle' ? (
          <>
            <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[#26211c] dark:text-[#f1ebe1]">
              <Check className="w-4 h-4 text-[#6c7f67]" />
              {isEdit ? 'Updated & tucked back inside' : 'Tucked safely away'}
            </div>
            <p className="text-xs text-[#655d54] dark:text-[#aba195] tabular-nums">
              Your {isGratitude ? 'Gratitude' : 'Reflection'} Jar now holds {newCount}{' '}
              {newCount === 1 ? 'memory' : 'memories'}.
            </p>
          </>
        ) : (
          <p className="font-serif italic text-xl text-[#4b443d] dark:text-[#dfd6c8]">
            {stage === 'lift'
              ? 'Folding your words gently…'
              : stage === 'fold'
                ? 'Sealing it into a keepsake chit…'
                : `Placing it inside your ${isGratitude ? 'Gratitude' : 'Reflection'} Jar…`}
          </p>
        )}
      </motion.div>
    </div>
  );
}
