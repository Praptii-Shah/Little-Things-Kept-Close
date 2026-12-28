import { flushSync } from 'react-dom';
import { playGlassChime, unlockAudio } from '@/src/lib/sound';
import type { ThemeMode } from '@/src/types';

export type AtmosphereId = 'ivory' | 'candlelight' | 'sage' | 'twilight';

export interface AtmosphereDef {
  id: AtmosphereId;
  label: string;
  tagline: string;
  mode: ThemeMode;
  ringColor: string;
  burstColor: string;
  iconColor: string;
  washGradient: string;
  swatchBg: string;
}

export const ATMOSPHERE_STORAGE_KEY = 'ltk-atmosphere';

export const ATMOSPHERES: AtmosphereDef[] = [
  {
    id: 'ivory',
    label: 'Warm Ivory',
    tagline: 'Sunlit parchment & honey gold',
    mode: 'light',
    ringColor: 'rgba(176, 137, 59, 0.45)',
    burstColor: '#e4b84d',
    iconColor: '#9e7830',
    washGradient:
      'radial-gradient(circle, rgba(250, 240, 210, 0.92) 0%, rgba(250, 246, 239, 0.55) 45%, transparent 72%)',
    swatchBg: 'linear-gradient(135deg, #faf6ef 0%, #f1e3be 100%)',
  },
  {
    id: 'candlelight',
    label: 'Candlelight',
    tagline: 'Warm amber glow after dusk',
    mode: 'dark',
    ringColor: 'rgba(231, 201, 126, 0.5)',
    burstColor: '#f2ca70',
    iconColor: '#e7c97e',
    washGradient:
      'radial-gradient(circle, rgba(231, 185, 96, 0.34) 0%, rgba(28, 22, 18, 0.72) 48%, transparent 74%)',
    swatchBg: 'linear-gradient(135deg, #2b211a 0%, #161311 100%)',
  },
  {
    id: 'sage',
    label: 'Botanical Sage',
    tagline: 'Quiet eucalyptus & morning mist',
    mode: 'light',
    ringColor: 'rgba(92, 119, 86, 0.48)',
    burstColor: '#7ea176',
    iconColor: '#4c6946',
    washGradient:
      'radial-gradient(circle, rgba(206, 224, 199, 0.9) 0%, rgba(238, 243, 235, 0.58) 46%, transparent 72%)',
    swatchBg: 'linear-gradient(135deg, #f1f6ee 0%, #cfdfca 100%)',
  },
  {
    id: 'twilight',
    label: 'Midnight Twilight',
    tagline: 'Moonlit indigo & quiet stars',
    mode: 'dark',
    ringColor: 'rgba(186, 172, 236, 0.55)',
    burstColor: '#c9bbf4',
    iconColor: '#d7cdf7',
    washGradient:
      'radial-gradient(circle, rgba(164, 148, 232, 0.42) 0%, rgba(16, 20, 35, 0.78) 48%, transparent 74%)',
    swatchBg: 'linear-gradient(135deg, #232a4a 0%, #101423 100%)',
  },
];

export function getAtmosphereDef(id: AtmosphereId): AtmosphereDef {
  return ATMOSPHERES.find((a) => a.id === id) ?? ATMOSPHERES[0];
}

export function getNextAtmosphere(current: AtmosphereId): AtmosphereId {
  const idx = ATMOSPHERES.findIndex((a) => a.id === current);
  return ATMOSPHERES[(idx + 1) % ATMOSPHERES.length].id;
}

export function loadSavedAtmosphere(): AtmosphereId | null {
  try {
    const raw = window.localStorage.getItem(ATMOSPHERE_STORAGE_KEY);
    if (raw === 'ivory' || raw === 'candlelight' || raw === 'sage' || raw === 'twilight') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAtmosphere(id: AtmosphereId): void {
  try {
    window.localStorage.setItem(ATMOSPHERE_STORAGE_KEY, id);
  } catch {
    // ignore storage limits
  }
}

export function applyAtmosphereToDocument(id: AtmosphereId): void {
  const def = getAtmosphereDef(id);
  const root = document.documentElement;
  root.dataset.atmosphere = def.id;
  if (def.mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

type DocWithViewTransition = Document & {
  startViewTransition?: (update: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

function spawnFallbackWave(x: number, y: number, gradient: string): void {
  const size = Math.hypot(window.innerWidth, window.innerHeight) * 2.2;
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.position = 'fixed';
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.borderRadius = '9999px';
  el.style.pointerEvents = 'none';
  el.style.zIndex = '9998';
  el.style.background = gradient;
  el.style.transform = 'translate(-50%, -50%) scale(0)';
  el.style.opacity = '0.9';
  el.style.transition = 'transform 760ms cubic-bezier(0.22, 1, 0.36, 1), opacity 760ms ease-out';
  document.body.appendChild(el);
  window.requestAnimationFrame(() => {
    el.style.transform = 'translate(-50%, -50%) scale(1)';
    el.style.opacity = '0';
  });
  window.setTimeout(() => {
    el.remove();
  }, 820);
}

/**
 * Switches atmosphere with a magical circular iris reveal expanding outward
 * from the tapped button (native View Transition API when supported, soft radial wave fallback otherwise).
 */
export function transitionAtmosphere(
  nextId: AtmosphereId,
  originEl: HTMLElement | null,
  commitState: (id: AtmosphereId) => void,
): void {
  const def = getAtmosphereDef(nextId);
  unlockAudio();
  playGlassChime(def.mode === 'dark' ? 'reflection' : 'gratitude');

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  saveAtmosphere(nextId);

  if (prefersReduced || !originEl) {
    applyAtmosphereToDocument(nextId);
    commitState(nextId);
    return;
  }

  const rect = originEl.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const doc = document as DocWithViewTransition;
  if (typeof doc.startViewTransition === 'function') {
    const transition = doc.startViewTransition(() => {
      applyAtmosphereToDocument(nextId);
      flushSync(() => {
        commitState(nextId);
      });
    });

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 720,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {
        // view transition aborted safely
      });
    return;
  }

  spawnFallbackWave(x, y, def.washGradient);
  window.setTimeout(() => {
    applyAtmosphereToDocument(nextId);
    commitState(nextId);
  }, 140);
}
