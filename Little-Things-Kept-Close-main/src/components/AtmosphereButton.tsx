import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Leaf, MoonStar, Sun } from 'lucide-react';
import {
  getAtmosphereDef,
  getNextAtmosphere,
  type AtmosphereId,
} from '@/src/lib/atmosphere';

interface AtmosphereButtonProps {
  atmosphere: AtmosphereId;
  onSelect: (next: AtmosphereId, originEl: HTMLElement | null) => void;
}

const BURST_ANGLES = [0, 40, 80, 120, 160, 200, 240, 280, 320];

function AtmosphereIcon({ id, color }: { id: AtmosphereId; color: string }) {
  const props = { className: 'w-[17px] h-[17px]', style: { color } };
  if (id === 'candlelight') return <Flame {...props} />;
  if (id === 'sage') return <Leaf {...props} />;
  if (id === 'twilight') return <MoonStar {...props} />;
  return <Sun {...props} />;
}

export function AtmosphereButton({ atmosphere, onSelect }: AtmosphereButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [burstColor, setBurstColor] = useState<string>('#e4b84d');

  const current = getAtmosphereDef(atmosphere);
  const nextId = getNextAtmosphere(atmosphere);
  const next = getAtmosphereDef(nextId);

  const handleClick = () => {
    setBurstColor(next.burstColor);
    setBurstKey((prev) => prev + 1);
    onSelect(nextId, btnRef.current);
  };

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {/* Expanding halo pulse & radial stardust burst on click */}
      <AnimatePresence>
        {burstKey > 0 && (
          <div
            key={burstKey}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <motion.span
              initial={{ scale: 0.7, opacity: 0.85 }}
              animate={{ scale: 2.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-9 h-9 rounded-full border"
              style={{ borderColor: burstColor }}
            />
            {BURST_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const dist = idx % 2 === 0 ? 30 : 22;
              return (
                <motion.span
                  key={deg}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                  animate={{
                    x: Math.cos(rad) * dist,
                    y: Math.sin(rad) * dist,
                    scale: idx % 2 === 0 ? 1.05 : 0.7,
                    opacity: 0,
                  }}
                  transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute w-1.5 h-1.5 rounded-full"
                  style={{
                    backgroundColor: burstColor,
                    boxShadow: `0 0 8px ${burstColor}`,
                  }}
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      <motion.button
        ref={btnRef}
        type="button"
        onClick={handleClick}
        whileTap={{ scale: 0.88 }}
        whileHover={{ scale: 1.06 }}
        aria-label={`Switch atmosphere. Current theme: ${current.label}. Next: ${next.label}.`}
        title={`${current.label} — tap for ${next.label}`}
        className="relative w-9 h-9 rounded-full inline-flex items-center justify-center border bg-[#fdfbf7]/85 dark:bg-[#211d19]/85 backdrop-blur-sm shadow-[0_4px_14px_rgba(38,33,28,0.08)] cursor-pointer focus-keepsake transition-shadow"
        style={{
          borderColor: current.ringColor,
          boxShadow: `0 0 0 3px color-mix(in srgb, ${current.burstColor} 14%, transparent), 0 4px 14px rgba(38, 33, 28, 0.08)`,
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={atmosphere}
            initial={{ rotate: -65, scale: 0.45, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 65, scale: 0.45, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="inline-flex items-center justify-center"
          >
            <AtmosphereIcon id={atmosphere} color={current.iconColor} />
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
