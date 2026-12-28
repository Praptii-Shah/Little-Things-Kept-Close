import { useEffect, useId, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { JarType } from '@/src/types';

interface CanvasSparkle {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  color: string;
  coreColor: string;
  age: number;
  life: number;
  rot: number;
  vRot: number;
}

interface CanvasButterfly {
  x: number;
  y: number;
  scale: number;
  dx: number;
  dy: number;
  rot: number;
  opacity: number;
  swallowtail: boolean;
  age: number;
  life: number;
  phase: number;
  color: string;
}

const REFLECTION_FIREFLIES = [
  { cx: 64, cy: 142, r: 1.8, delay: '0s' },
  { cx: 248, cy: 184, r: 1.6, delay: '1.6s' },
  { cx: 78, cy: 232, r: 1.5, delay: '3.1s' },
];

const LAVENDER_SPARKLES = [
  { cx: 56, cy: 120, s: 5.8, delay: '0.2s', depth: 0.9 },
  { cx: 248, cy: 152, s: 6.4, delay: '1.1s', depth: 1.05 },
  { cx: 240, cy: 226, s: 5.0, delay: '1.9s', depth: 0.85 },
  { cx: 50, cy: 228, s: 4.8, delay: '2.4s', depth: 0.8 },
  { cx: 122, cy: 86, s: 4.4, delay: '0.8s', depth: 1.15 },
  { cx: 188, cy: 146, s: 4.8, delay: '0.5s', depth: 0.6 },
  { cx: 112, cy: 182, s: 4.2, delay: '2.1s', depth: 0.5 },
  { cx: 162, cy: 162, s: 4.6, delay: '1.5s', depth: 0.55 },
];

/**
 * Ascending cascade of dainty minimalist butterfly silhouettes,
 * scaled from tiny to small and angled naturally upward toward freedom.
 */
const SILHOUETTE_FLOCK = [
  { x: 244, y: 212, scale: 0.24, rot: -16, delay: '0s',    swallowtail: false, side: false, opacity: 0.72 },
  { x: 262, y: 186, scale: 0.20, rot: -32, delay: '0.7s',  swallowtail: false, side: false, opacity: 0.65 },
  { x: 230, y: 170, scale: 0.30, rot: -20, delay: '1.4s',  swallowtail: false, side: false, opacity: 0.80 },
  { x: 254, y: 138, scale: 0.42, rot: -24, delay: '0.4s',  swallowtail: true,  side: false, opacity: 0.84 },
  { x: 212, y: 118, scale: 0.26, rot: -12, delay: '1.9s',  swallowtail: false, side: false, opacity: 0.74 },
  { x: 242, y: 86,  scale: 0.48, rot: -26, delay: '1.1s',  swallowtail: false, side: false, opacity: 0.86 },
  { x: 272, y: 66,  scale: 0.38, rot: 14,  delay: '2.3s',  swallowtail: false, side: true,  opacity: 0.76 },
  { x: 204, y: 58,  scale: 0.28, rot: -18, delay: '0.9s',  swallowtail: false, side: false, opacity: 0.72 },
  { x: 232, y: 34,  scale: 0.50, rot: -18, delay: '1.6s',  swallowtail: false, side: false, opacity: 0.88 },
  // Delicate pair drifting lightly on the left shoulder for balance
  { x: 56,  y: 152, scale: 0.30, rot: 18,  delay: '0.6s',  swallowtail: false, side: false, opacity: 0.72 },
  { x: 78,  y: 110, scale: 0.22, rot: 12,  delay: '2.0s',  swallowtail: false, side: false, opacity: 0.64 },
];

/**
 * Minimalist solid butterfly silhouette matching a delicate ink/cut-paper style.
 * Both wings hinge precisely at (0, 0) along the slender body spine.
 */
function ButterflySilhouette({
  swallowtail = false,
  sideProfile = false,
  wingSpeed = 'calm',
  delay = '0s',
}: {
  swallowtail?: boolean;
  sideProfile?: boolean;
  wingSpeed?: 'calm' | 'gentle';
  delay?: string;
}) {
  const leftCls = wingSpeed === 'gentle' ? 'animate-wing-left-gentle' : 'animate-wing-left';
  const rightCls = wingSpeed === 'gentle' ? 'animate-wing-right-gentle' : 'animate-wing-right';

  if (sideProfile) {
    return (
      <g>
        {/* Two lifted wings angled upward in graceful side profile */}
        <path
          d="M0,1 C-3,-9 -11,-18 -17,-15 C-20,-13 -16,-3 -7,2 Z"
          fill="currentColor"
          opacity="0.95"
        />
        <path
          d="M0,2 C-7,-1 -15,1 -16,7 C-16.5,11 -9,13 -2,7 Z"
          fill="currentColor"
          opacity="0.9"
        />
        <path
          d="M1,0 C0,-7 -2,-15 -6,-18 C-9,-20 -10,-12 -5,-3 Z"
          fill="currentColor"
          opacity="0.72"
        />
        {/* Slender body + delicate antennae */}
        <ellipse cx="0.5" cy="1.5" rx="1.2" ry="6.2" fill="currentColor" transform="rotate(-10 0.5 1.5)" />
        <path
          d="M0.2,-4.5 C0.8,-9 2.5,-13 3.6,-15 M-0.4,-4.5 C-1,-8.5 -0.2,-12.5 1,-14.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.7"
          strokeLinecap="round"
        />
      </g>
    );
  }

  const hindLeftPath = swallowtail
    ? 'M0,1 C-5,1 -12,4 -13,10 C-13.6,12.8 -11,14 -9.5,13.5 C-9.2,15 -9.8,17.2 -10.8,18.6 C-9.2,17.8 -7.8,15.8 -7,14.5 C-4.2,14.8 -1.5,10 0,4.5 Z'
    : 'M0,1 C-5,1 -12,3.5 -13,9 C-14,13.5 -9.5,17 -5,14.5 C-2.2,13 -0.8,8.5 0,4 Z';

  const hindRightPath = swallowtail
    ? 'M0,1 C5,1 12,4 13,10 C13.6,12.8 11,14 9.5,13.5 C9.2,15 9.8,17.2 10.8,18.6 C9.2,17.8 7.8,15.8 7,14.5 C4.2,14.8 1.5,10 0,4.5 Z'
    : 'M0,1 C5,1 12,3.5 13,9 C14,13.5 9.5,17 5,14.5 C2.2,13 0.8,8.5 0,4 Z';

  return (
    <g>
      <g className={leftCls} style={{ animationDelay: delay }}>
        <path
          d="M0,-2 C-4,-11 -13,-21 -18,-17.5 C-21.5,-15 -19,-7 -14,-1.5 C-9.5,1.8 -4.5,2 0,1 Z"
          fill="currentColor"
        />
        <path d={hindLeftPath} fill="currentColor" />
      </g>

      <g className={rightCls} style={{ animationDelay: delay }}>
        <path
          d="M0,-2 C4,-11 13,-21 18,-17.5 C21.5,-15 19,-7 14,-1.5 C9.5,1.8 4.5,2 0,1 Z"
          fill="currentColor"
        />
        <path d={hindRightPath} fill="currentColor" />
      </g>

      {/* Delicate thin silhouette body & fine antennae */}
      <ellipse cx="0" cy="1.8" rx="1.15" ry="6.4" fill="currentColor" />
      <circle cx="0" cy="-5" r="1.2" fill="currentColor" />
      <path
        d="M-0.4,-5.8 C-1.8,-10.5 -3.6,-14 -5,-15.5 M0.4,-5.8 C1.8,-10.5 3.6,-14 5,-15.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="0.65"
        strokeLinecap="round"
      />
    </g>
  );
}

interface MemoryJarProps {
  jarType: JarType;
  count: number;
  isOpen?: boolean;
  isShaking?: boolean;
  rippleKey?: number;
  size?: 'xl' | 'lg' | 'md' | 'sm';
  onClick?: () => void;
  ariaLabel?: string;
}

// Carefully layered folded paper chits resting organically inside the curved jar base
const CHIT_SLOTS = [
  { x: 102, y: 280, w: 42, h: 21, rot: -11, shade: 0 },
  { x: 148, y: 285, w: 44, h: 22, rot: 9, shade: 1 },
  { x: 192, y: 277, w: 40, h: 20, rot: -14, shade: 2 },
  { x: 124, y: 263, w: 43, h: 21, rot: 14, shade: 2 },
  { x: 170, y: 260, w: 42, h: 21, rot: -9, shade: 0 },
  { x: 96, y: 252, w: 38, h: 19, rot: 22, shade: 1 },
  { x: 202, y: 249, w: 37, h: 19, rot: 12, shade: 0 },
  { x: 146, y: 243, w: 41, h: 20, rot: -15, shade: 1 },
  { x: 184, y: 235, w: 39, h: 20, rot: 10, shade: 2 },
  { x: 112, y: 232, w: 39, h: 19, rot: -20, shade: 0 },
  { x: 156, y: 224, w: 38, h: 19, rot: 6, shade: 2 },
  { x: 196, y: 218, w: 35, h: 18, rot: -12, shade: 1 },
  { x: 128, y: 211, w: 37, h: 18, rot: 16, shade: 1 },
  { x: 172, y: 205, w: 36, h: 18, rot: -8, shade: 0 },
  { x: 108, y: 200, w: 34, h: 17, rot: -22, shade: 2 },
  { x: 148, y: 193, w: 35, h: 17, rot: 11, shade: 0 },
  { x: 186, y: 189, w: 33, h: 16, rot: -16, shade: 2 },
  { x: 126, y: 180, w: 33, h: 16, rot: 9, shade: 1 },
];

const GOLDEN_SPARKLES = [
  { cx: 52, cy: 146, s: 6.5, delay: '0s', depth: 1.0 },
  { cx: 254, cy: 118, s: 7.2, delay: '0.8s', depth: 1.15 },
  { cx: 248, cy: 210, s: 5.5, delay: '1.6s', depth: 0.9 },
  { cx: 48, cy: 236, s: 5.0, delay: '2.2s', depth: 0.85 },
  { cx: 118, cy: 96, s: 4.5, delay: '1.2s', depth: 1.2 },
  { cx: 196, cy: 142, s: 5.2, delay: '0.4s', depth: 0.65 },
  { cx: 106, cy: 176, s: 4.4, delay: '2.5s', depth: 0.5 },
  { cx: 164, cy: 158, s: 4.8, delay: '1.9s', depth: 0.55 },
];

const RISING_MOTES = [
  { cx: 98, cy: 240, r: 2.1, delay: '0s', dur: '6.2s' },
  { cx: 152, cy: 218, r: 1.8, delay: '1.8s', dur: '5.8s' },
  { cx: 196, cy: 236, r: 2.2, delay: '3.2s', dur: '6.6s' },
  { cx: 128, cy: 182, r: 1.6, delay: '4.4s', dur: '5.4s' },
  { cx: 178, cy: 174, r: 1.7, delay: '2.5s', dur: '6.9s' },
];

const SIZE_CLASSES: Record<NonNullable<MemoryJarProps['size']>, string> = {
  xl: 'w-64 h-[23rem] sm:w-[19.5rem] sm:h-[26.5rem]',
  lg: 'w-60 h-[21rem] sm:w-72 sm:h-[24rem]',
  md: 'w-44 h-60 sm:w-48 sm:h-64',
  sm: 'w-32 h-44',
};

export function MemoryJar({
  jarType,
  count,
  isOpen = false,
  isShaking = false,
  rippleKey = 0,
  size = 'xl',
  onClick,
  ariaLabel,
}: MemoryJarProps) {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const tiltWrapRef = useRef<HTMLDivElement>(null);
  const causticRef = useRef<SVGEllipseElement>(null);
  const innerSparklesRef = useRef<SVGGElement>(null);
  const extSparkleRefs = useRef<(SVGGElement | null)[]>([]);
  const bfRefs = useRef<(SVGGElement | null)[]>([]);

  const isShakingRef = useRef(isShaking);
  isShakingRef.current = isShaking;

  const hoveredRef = useRef(false);
  const particleIdRef = useRef(0);
  const lastSparkleAtRef = useRef(0);
  const lastButterflyAtRef = useRef(0);
  const lastSpawnPosRef = useRef<{ x: number; y: number } | null>(null);
  const touchStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    dragged: boolean;
  }>({ active: false, startX: 0, startY: 0, dragged: false });
  const suppressClickRef = useRef(false);

  // Only toggles on edge crossings (rare) for cork lift & subtle aura opacity
  const [hovered, setHovered] = useState(false);

  const isGratitude = jarType === 'gratitude';
  const visibleChits = Math.min(count, CHIT_SLOTS.length);
  const milestone =
    count >= 100 ? '100' : count >= 50 ? '50' : count >= 25 ? '25' : count >= 10 ? '10' : null;
  const fullnessGlow = Math.min(count / 25, 1);

  // Curved glass apothecary body silhouette (viewBox 0 0 300 370)
  const jarBodyPath =
    'M108,108 C108,128 96,134 78,148 C58,164 52,188 52,218 L52,278 C52,308 72,324 114,328 C134,330 166,330 186,328 C228,324 248,308 248,278 L248,218 C248,188 242,164 222,148 C204,134 192,128 192,108 Z';

  // Slightly inset inner glass wall for visible glass thickness
  const innerGlassPath =
    'M114,114 C114,131 103,139 85,153 C67,168 61,190 61,219 L61,275 C61,300 78,314 116,318 C136,320 164,320 184,318 C222,314 239,300 239,275 L239,219 C239,190 233,168 215,153 C197,139 186,131 186,114 Z';

  // Zero-React-render canvas particle engine + direct DOM transform smoothing (60-120fps on mobile)
  useEffect(() => {
    if (size === 'sm') return;
    let mounted = true;
    let rafId = 0;
    let lastFrameTime = 0;
    let resetTimer: number | null = null;

    const PAD = 56; // extra canvas bleed around jar container so sparkles float outside cleanly
    let canvasW = 0;
    let canvasH = 0;
    let dpr = 1;

    const sparkles: CanvasSparkle[] = [];
    const butterflies: CanvasButterfly[] = [];

    const target = { tiltX: 0, tiltY: 0, scale: 1, px: 0, py: 0, bfX: 0, bfY: 0 };
    const current = { tiltX: 0, tiltY: 0, scale: 1, px: 0, py: 0, bfX: 0, bfY: 0 };

    const syncCanvasSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasW = rect.width + PAD * 2;
      canvasH = rect.height + PAD * 2;
      canvas.width = Math.round(canvasW * dpr);
      canvas.height = Math.round(canvasH * dpr);
    };

    syncCanvasSize();

    const resizeObs =
      typeof ResizeObserver !== 'undefined' && containerRef.current
        ? new ResizeObserver(syncCanvasSize)
        : null;
    if (resizeObs && containerRef.current) {
      resizeObs.observe(containerRef.current);
    }

    const drawSparkle = (ctx: CanvasRenderingContext2D, s: CanvasSparkle) => {
      const t = s.age / s.life;
      // Quick gentle pop-in then silky fade-out
      const pop = t < 0.16 ? 0.35 + (t / 0.16) * 0.65 : 1 - (t - 0.16) * 0.38;
      const alpha = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.86);
      const r = s.size * Math.max(0.2, pop);
      const inner = r * 0.22;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);

      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(inner, -inner);
      ctx.lineTo(r, 0);
      ctx.lineTo(inner, inner);
      ctx.lineTo(0, r);
      ctx.lineTo(-inner, inner);
      ctx.lineTo(-r, 0);
      ctx.lineTo(-inner, -inner);
      ctx.closePath();
      ctx.fillStyle = s.color;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.6, r * 0.17), 0, Math.PI * 2);
      ctx.fillStyle = s.coreColor;
      ctx.fill();
      ctx.restore();
    };

    const drawButterfly = (ctx: CanvasRenderingContext2D, b: CanvasButterfly) => {
      const t = b.age / b.life;
      const ease = 1 - Math.pow(1 - t, 2.2);
      const x = b.x + b.dx * ease + Math.sin(b.age * 3.1 + b.phase) * 7;
      const y = b.y + b.dy * ease;
      const alpha =
        b.opacity * (t < 0.12 ? t / 0.12 : t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1);
      const flap = 0.35 + 0.65 * Math.abs(Math.cos(b.age * 6.8 + b.phase));
      const sc = b.scale * (0.9 + 0.22 * ease);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate((b.rot * Math.PI) / 180 + Math.sin(b.age * 2.2 + b.phase) * 0.08);
      ctx.scale(sc, sc);
      ctx.fillStyle = b.color;

      // Left & right wing pair scaled by flap angle
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * flap, 1);
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.bezierCurveTo(4, -11, 13, -21, 18, -17.5);
        ctx.bezierCurveTo(21.5, -15, 19, -7, 14, -1.5);
        ctx.bezierCurveTo(9.5, 1.8, 4.5, 2, 0, 1);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, 1);
        if (b.swallowtail) {
          ctx.bezierCurveTo(5, 1, 12, 4, 13, 10);
          ctx.bezierCurveTo(13.6, 13, 11, 14, 9.5, 13.5);
          ctx.lineTo(10.8, 18.5);
          ctx.lineTo(7, 14.5);
          ctx.bezierCurveTo(4.2, 14.8, 1.5, 10, 0, 4.5);
        } else {
          ctx.bezierCurveTo(5, 1, 12, 3.5, 13, 9);
          ctx.bezierCurveTo(14, 13.5, 9.5, 17, 5, 14.5);
          ctx.bezierCurveTo(2.2, 13, 0.8, 8.5, 0, 4);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.ellipse(0, 1.8, 1.15, 6.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      if (!mounted) {
        rafId = 0;
        return;
      }

      const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
      lastFrameTime = now;

      // Exponential smoothing for silky 60Hz & 120Hz frame-rate independence
      const k = 1 - Math.exp(-14 * dt);
      const kb = 1 - Math.exp(-4.5 * dt);
      current.tiltX += (target.tiltX - current.tiltX) * k;
      current.tiltY += (target.tiltY - current.tiltY) * k;
      current.scale += (target.scale - current.scale) * k;
      current.px += (target.px - current.px) * k;
      current.py += (target.py - current.py) * k;
      current.bfX += (target.bfX - current.bfX) * kb;
      current.bfY += (target.bfY - current.bfY) * kb;

      // Direct GPU transforms — ZERO React re-renders
      if (tiltWrapRef.current) {
        if (isShakingRef.current) {
          tiltWrapRef.current.style.transform = '';
        } else {
          tiltWrapRef.current.style.transform = `rotateX(${current.tiltX.toFixed(2)}deg) rotateY(${current.tiltY.toFixed(2)}deg) scale(${current.scale.toFixed(3)})`;
        }
      }

      if (auraRef.current) {
        auraRef.current.style.transform = `translate3d(${(current.px * 1.1).toFixed(1)}px, ${(current.py * 1.1).toFixed(1)}px, 0)`;
      }

      if (causticRef.current) {
        causticRef.current.setAttribute('transform', `translate(${(current.px * 0.25).toFixed(1)}, 0)`);
      }

      if (innerSparklesRef.current) {
        innerSparklesRef.current.setAttribute(
          'transform',
          `translate(${(current.px * 0.35).toFixed(1)}, ${(current.py * 0.35).toFixed(1)})`,
        );
      }

      const extList = isGratitude ? GOLDEN_SPARKLES : LAVENDER_SPARKLES;
      for (let i = 0; i < 5; i++) {
        const node = extSparkleRefs.current[i];
        if (!node) continue;
        const depth = extList[i].depth;
        node.setAttribute(
          'transform',
          `translate(${(current.px * depth).toFixed(1)}, ${(current.py * depth).toFixed(1)})`,
        );
      }

      if (!isGratitude) {
        for (let i = 0; i < SILHOUETTE_FLOCK.length; i++) {
          const node = bfRefs.current[i];
          if (!node) continue;
          const depth = 0.22 + (i % 4) * 0.14;
          node.setAttribute(
            'transform',
            `translate(${(current.bfX * depth).toFixed(1)}, ${(current.bfY * depth * 0.85).toFixed(1)})`,
          );
        }
      }

      // Draw & advance canvas particles
      const canvas = canvasRef.current;
      if (canvas && canvasW > 0 && canvasH > 0) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, canvasW, canvasH);

          for (let i = sparkles.length - 1; i >= 0; i--) {
            const s = sparkles[i];
            s.age += dt;
            if (s.age >= s.life) {
              sparkles.splice(i, 1);
              continue;
            }
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.vx *= 0.96;
            s.vy *= 0.985;
            s.rot += s.vRot * dt;
            drawSparkle(ctx, s);
          }

          for (let i = butterflies.length - 1; i >= 0; i--) {
            const b = butterflies[i];
            b.age += dt;
            if (b.age >= b.life) {
              butterflies.splice(i, 1);
              continue;
            }
            drawButterfly(ctx, b);
          }
        }
      }

      const settled =
        Math.abs(target.tiltX - current.tiltX) < 0.04 &&
        Math.abs(target.tiltY - current.tiltY) < 0.04 &&
        Math.abs(target.scale - current.scale) < 0.002 &&
        Math.abs(target.px - current.px) < 0.08 &&
        Math.abs(target.py - current.py) < 0.08 &&
        Math.abs(target.bfX - current.bfX) < 0.12 &&
        Math.abs(target.bfY - current.bfY) < 0.12;

      if (!settled || sparkles.length > 0 || butterflies.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastFrameTime = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId && mounted) {
        lastFrameTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const setHoveredEdge = (next: boolean) => {
      if (hoveredRef.current === next) return;
      hoveredRef.current = next;
      setHovered(next);
    };

    const resetJarPose = () => {
      setHoveredEdge(false);
      target.tiltX = 0;
      target.tiltY = 0;
      target.scale = 1;
      target.px = 0;
      target.py = 0;
      target.bfX = 0;
      target.bfY = 0;
      lastSpawnPosRef.current = null;
      ensureLoop();
    };

    const scheduleReset = (delayMs = 300) => {
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        resetTimer = null;
        resetJarPose();
      }, delayMs);
    };

    const spawnCanvasSparkle = (cx: number, cy: number, spread = 16) => {
      const id = ++particleIdRef.current;
      const palette = isGratitude
        ? ['#f4d272', '#e4b84d', '#fff0bc', '#d8ad4d']
        : ['#c3b0e6', '#a991d4', '#ece4fb', '#9478c4'];
      sparkles.push({
        x: cx + (Math.random() - 0.5) * spread,
        y: cy + (Math.random() - 0.5) * spread,
        size: (isGratitude ? 5.2 : 4.8) + Math.random() * 5.6,
        vx: (Math.random() - 0.5) * 38,
        vy: -28 - Math.random() * 44,
        color: palette[id % palette.length],
        coreColor: isGratitude ? '#fffdf2' : '#ffffff',
        age: 0,
        life: 0.78 + Math.random() * 0.32,
        rot: (Math.random() - 0.5) * 0.5,
        vRot: (Math.random() - 0.5) * 1.1,
      });
      if (sparkles.length > 36) {
        sparkles.splice(0, sparkles.length - 36);
      }
      ensureLoop();
    };

    const spawnCanvasButterfly = (cx: number, cy: number) => {
      const id = ++particleIdRef.current;
      const isDark = document.documentElement.classList.contains('dark');
      butterflies.push({
        x: cx + (Math.random() - 0.5) * 14,
        y: cy + (Math.random() - 0.5) * 10,
        scale: 0.28 + Math.random() * 0.24,
        dx: (Math.random() - 0.45) * 56,
        dy: -66 - Math.random() * 34,
        rot: -20 + Math.random() * 28,
        opacity: 0.76 + Math.random() * 0.18,
        swallowtail: id % 4 === 0,
        age: 0,
        life: 3.1 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        color: isDark ? '#cfc0ec' : '#8d74bd',
      });
      if (butterflies.length > 5) {
        butterflies.splice(0, butterflies.length - 5);
      }
      ensureLoop();
    };

    const handlePoint = (clientX: number, clientY: number, isTouchStart = false) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const reachX = rect.width * 0.88;
      const reachY = rect.height * 0.78;
      const insideHalo =
        Math.abs(clientX - centerX) <= reachX && Math.abs(clientY - centerY) <= reachY;

      if (!insideHalo) {
        if (!isTouchStart) resetJarPose();
        return;
      }

      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
        resetTimer = null;
      }

      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      const rx = nx - 0.5;
      const ry = ny - 0.5;

      const insideJarBox = nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1;
      setHoveredEdge(insideJarBox);

      target.tiltX = Math.max(-8, Math.min(8, ry * -7));
      target.tiltY = Math.max(-10, Math.min(10, rx * 10));
      target.scale = insideJarBox ? 1.025 : 1;
      target.px = rx * 34;
      target.py = ry * 24;

      if (!isGratitude) {
        const svgX = Math.max(-36, Math.min(336, nx * 300));
        const svgY = Math.max(-24, Math.min(360, ny * 370));
        target.bfX = Math.max(-72, Math.min(72, (svgX - 150) * 0.45));
        target.bfY = Math.max(-56, Math.min(56, (svgY - 165) * 0.38));
      }

      ensureLoop();

      if (prefersReducedMotion) return;

      // Exact fingertip position in canvas pixel space (no lag, glued to finger!)
      const localX = clientX - rect.left + PAD;
      const localY = clientY - rect.top + PAD;
      const now = performance.now();

      const lastPos = lastSpawnPosRef.current;
      const movedDist = lastPos ? Math.hypot(localX - lastPos.x, localY - lastPos.y) : Infinity;

      if (isTouchStart) {
        lastSparkleAtRef.current = now;
        lastSpawnPosRef.current = { x: localX, y: localY };
        for (let i = 0; i < 4; i++) {
          spawnCanvasSparkle(localX, localY, 28);
        }
        if (!isGratitude) {
          lastButterflyAtRef.current = now;
          spawnCanvasButterfly(localX, localY);
        }
      } else {
        const minInterval = isGratitude ? 34 : 42;
        if (movedDist >= 11 || now - lastSparkleAtRef.current >= minInterval) {
          lastSparkleAtRef.current = now;
          lastSpawnPosRef.current = { x: localX, y: localY };
          spawnCanvasSparkle(localX, localY, 16);
        }
        if (!isGratitude && now - lastButterflyAtRef.current > 480) {
          lastButterflyAtRef.current = now;
          spawnCanvasButterfly(localX, localY);
        }
      }
    };

    const isInsideTouchPad = (clientX: number, clientY: number) => {
      if (!containerRef.current) return false;
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      return (
        clientX >= rect.left - 32 &&
        clientX <= rect.right + 32 &&
        clientY >= rect.top - 16 &&
        clientY <= rect.bottom + 8
      );
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      handlePoint(e.clientX, e.clientY, false);
    };

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      const targetEl = e.target as Element | null;
      if (targetEl && targetEl.closest('button, a, input, textarea, select')) return;

      if (isInsideTouchPad(touch.clientX, touch.clientY)) {
        touchStateRef.current = {
          active: true,
          startX: touch.clientX,
          startY: touch.clientY,
          dragged: false,
        };
        suppressClickRef.current = false;
        handlePoint(touch.clientX, touch.clientY, true);
      } else {
        touchStateRef.current.active = false;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch || !touchStateRef.current.active) return;

      if (e.cancelable) {
        e.preventDefault();
      }

      const dx = touch.clientX - touchStateRef.current.startX;
      const dy = touch.clientY - touchStateRef.current.startY;
      if (Math.hypot(dx, dy) > 8) {
        touchStateRef.current.dragged = true;
        suppressClickRef.current = true;
      }

      handlePoint(touch.clientX, touch.clientY, false);
    };

    let clearClickTimer: number | null = null;

    const handleTouchEnd = () => {
      const wasDragged = touchStateRef.current.dragged;
      touchStateRef.current.active = false;
      touchStateRef.current.dragged = false;
      if (wasDragged) {
        if (clearClickTimer !== null) window.clearTimeout(clearClickTimer);
        clearClickTimer = window.setTimeout(() => {
          suppressClickRef.current = false;
          clearClickTimer = null;
        }, 350);
      }
      scheduleReset(300);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      mounted = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resetTimer !== null) window.clearTimeout(resetTimer);
      if (clearClickTimer !== null) window.clearTimeout(clearClickTimer);
      resizeObs?.disconnect();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [isGratitude, prefersReducedMotion, size]);

  const handleContainerClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    onClick?.();
  };

  return (
    <div
      ref={containerRef}
      onClick={onClick ? handleContainerClick : undefined}
      className={`relative mx-auto flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${
        onClick ? 'cursor-pointer' : ''
      }`}
      style={{ perspective: '1000px', touchAction: size === 'sm' ? 'auto' : 'none' }}
    >
      {/* Static radial aura moved purely by GPU translate3d — never repaints blur gradient */}
      <div
        ref={auraRef}
        aria-hidden="true"
        className={`absolute -inset-6 rounded-full blur-3xl transition-opacity duration-500 pointer-events-none will-change-transform ${
          hovered || isShaking ? 'opacity-90' : 'opacity-60'
        }`}
        style={{
          background: isGratitude
            ? 'radial-gradient(circle at 50% 55%, rgba(235, 200, 114, 0.55) 0%, rgba(242, 220, 162, 0.22) 42%, transparent 72%)'
            : 'radial-gradient(circle at 50% 55%, rgba(196, 182, 226, 0.52) 0%, rgba(220, 210, 240, 0.20) 42%, transparent 72%)',
        }}
      />

      <motion.div
        animate={
          isShaking
            ? {
                rotate: [0, -2.8, 2.8, -2, 2, -0.8, 0],
                scale: [1, 1.03, 1.02, 1],
              }
            : { rotate: 0, scale: 1 }
        }
        transition={{ duration: 0.72, ease: 'easeInOut' }}
        className={`relative w-full h-full ${
          isShaking
            ? ''
            : isGratitude
              ? 'animate-float-slow'
              : 'animate-float-slow-delayed'
        }`}
      >
        <div
          ref={tiltWrapRef}
          className="relative w-full h-full will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
        <svg
          viewBox="0 0 300 370"
          className="w-full h-full overflow-visible"
          role="img"
          aria-label={
            ariaLabel ??
            (isGratitude
              ? `Gratitude Jar holding ${count} ${count === 1 ? 'memory' : 'memories'}`
              : `Reflection Jar holding ${count} ${count === 1 ? 'memory' : 'memories'}`)
          }
        >
          <defs>
            {/* Cylindrical glass shell gradient */}
            <linearGradient id={`${uid}-body`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.82" />
              <stop offset="9%" stopColor={isGratitude ? '#fff5da' : '#f2ecfa'} stopOpacity="0.46" />
              <stop offset="28%" stopColor={isGratitude ? '#fcf6e8' : '#f6f2fb'} stopOpacity="0.16" />
              <stop offset="56%" stopColor={isGratitude ? '#f6e0a2' : '#d8cde9'} stopOpacity="0.10" />
              <stop offset="82%" stopColor={isGratitude ? '#edd28e' : '#c6b6df'} stopOpacity="0.28" />
              <stop offset="93%" stopColor={isGratitude ? '#fff8e8' : '#f5f0fc'} stopOpacity="0.54" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.80" />
            </linearGradient>

            {/* Warm golden or moonlit inner luminescence */}
            <radialGradient id={`${uid}-inner-light`} cx="50%" cy="68%" r="58%">
              <stop offset="0%" stopColor={isGratitude ? '#ffe6a3' : '#dfd2f2'} stopOpacity="0.62" />
              <stop offset="48%" stopColor={isGratitude ? '#f7dfa0' : '#cfc2e6'} stopOpacity="0.26" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.03" />
            </radialGradient>

            {/* Caustic light pool on the table surface */}
            <radialGradient id={`${uid}-caustic`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isGratitude ? '#e8bd5e' : '#b29fd4'} stopOpacity="0.46" />
              <stop offset="60%" stopColor={isGratitude ? '#f0d898' : '#cec0e5'} stopOpacity="0.18" />
              <stop offset="100%" stopColor={isGratitude ? '#f0d898' : '#cec0e5'} stopOpacity="0" />
            </radialGradient>

            {/* Thick glass base (punt) refraction */}
            <linearGradient id={`${uid}-base-glass`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isGratitude ? '#e2b95d' : '#a491c4'} stopOpacity="0.18" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.58" />
              <stop offset="100%" stopColor={isGratitude ? '#c89e48' : '#8b77ae'} stopOpacity="0.32" />
            </linearGradient>

            {/* Natural cork stopper */}
            <linearGradient id={`${uid}-cork`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#8f6c4c" />
              <stop offset="22%" stopColor="#bf9a73" />
              <stop offset="48%" stopColor="#d1b08a" />
              <stop offset="78%" stopColor="#ad8762" />
              <stop offset="100%" stopColor="#7c5b3f" />
            </linearGradient>

            {/* Glass lip / rolled rim */}
            <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="24%" stopColor={isGratitude ? '#f9edd1' : '#ece5f5'} stopOpacity="0.55" />
              <stop offset="52%" stopColor="#ffffff" stopOpacity="0.78" />
              <stop offset="78%" stopColor={isGratitude ? '#ebd095' : '#cfc2e4'} stopOpacity="0.52" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.88" />
            </linearGradient>

            {/* Satin ribbon / gold or silver-lavender cord */}
            <linearGradient id={`${uid}-ribbon`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isGratitude ? '#a97e2f' : '#8372a3'} />
              <stop offset="35%" stopColor={isGratitude ? '#e6c574' : '#c6b8de'} />
              <stop offset="65%" stopColor={isGratitude ? '#f3dd9e' : '#dbd1ec'} />
              <stop offset="100%" stopColor={isGratitude ? '#9b7228' : '#736291'} />
            </linearGradient>

            {/* Left curved softbox reflection */}
            <linearGradient id={`${uid}-highlight-left`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
              <stop offset="65%" stopColor="#ffffff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.10" />
            </linearGradient>

            {/* Translucent iridescent butterfly wing */}
            <linearGradient id={`${uid}-wing`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e8e0f5" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#b9a6d8" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#8c77b2" stopOpacity="0.82" />
            </linearGradient>

            <clipPath id={`${uid}-inner-clip`}>
              <path d={innerGlassPath} />
            </clipPath>
          </defs>

          {/* Soft contact shadow & luminous caustic light pool resting on table */}
          <ellipse cx="150" cy="336" rx="92" ry="13" fill="rgba(48, 38, 28, 0.13)" />
          <ellipse
            ref={causticRef}
            cx="150"
            cy="337"
            rx="108"
            ry="18"
            fill={`url(#${uid}-caustic)`}
          />

          {/* Subtle back jar rim cavity (visible when cork lifts) */}
          <ellipse
            cx="150"
            cy="96"
            rx="44"
            ry="9.5"
            fill={isGratitude ? '#f6e7c4' : '#e4dcef'}
            fillOpacity={isOpen ? 0.65 : 0.35}
            stroke={isGratitude ? '#b58d3d' : '#7b6a9a'}
            strokeOpacity="0.32"
            strokeWidth="1.2"
          />

          {/* Back glass interior luminescence */}
          <path d={jarBodyPath} fill={`url(#${uid}-inner-light)`} />

          {/* Interior clipped layer: chits, rising motes, ripple & internal sparkles */}
          <g clipPath={`url(#${uid}-inner-clip)`}>
            {/* Thick bottom glass punt refraction */}
            <path
              d="M58,288 Q150,316 242,288 L242,326 L58,326 Z"
              fill={`url(#${uid}-base-glass)`}
            />
            <ellipse
              cx="150"
              cy="309"
              rx="66"
              ry="11"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.58"
              strokeWidth="2.5"
            />

            {/* Empty-state soft inner glow whisper */}
            {count === 0 && (
              <ellipse
                cx="150"
                cy="256"
                rx="54"
                ry="34"
                fill={isGratitude ? '#fae5ad' : '#dcd1ee'}
                fillOpacity="0.28"
              />
            )}

            {/* Gentle inner warmth that blossoms subtly as memories fill the jar */}
            {count > 0 && (
              <ellipse
                cx="150"
                cy="248"
                rx={58 + fullnessGlow * 18}
                ry={44 + fullnessGlow * 16}
                fill={isGratitude ? '#f8da85' : '#cfc0ea'}
                fillOpacity={0.14 + fullnessGlow * 0.16}
              />
            )}

            {/* Layered folded paper memory chits */}
            {CHIT_SLOTS.slice(0, visibleChits).map((chit, idx) => {
              const paperPalette = isGratitude
                ? ['#fffaf0', '#f7e5b4', '#fdf3da']
                : ['#f7f3fc', '#e1d7ef', '#eee8f7'];
              const edgeColor = isGratitude ? '#c29947' : '#8573a6';
              const sealColor = isGratitude ? '#d7b05a' : '#9c8ab9';
              return (
                <g
                  key={idx}
                  transform={`translate(${chit.x}, ${chit.y}) rotate(${chit.rot})`}
                >
                  {/* Soft ambient shadow between chits */}
                  <rect
                    x={-chit.w / 2 + 1}
                    y={-chit.h / 2 + 2.5}
                    width={chit.w}
                    height={chit.h}
                    rx="2.5"
                    fill="rgba(50, 38, 24, 0.12)"
                  />
                  {/* Folded cotton paper body */}
                  <rect
                    x={-chit.w / 2}
                    y={-chit.h / 2}
                    width={chit.w}
                    height={chit.h}
                    rx="2.2"
                    fill={paperPalette[chit.shade]}
                    stroke={edgeColor}
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  {/* Crisp triangular envelope fold crease */}
                  <path
                    d={`M${-chit.w / 2 + 1},${-chit.h / 2 + 1} L0,2.5 L${chit.w / 2 - 1},${-chit.h / 2 + 1}`}
                    fill="none"
                    stroke={edgeColor}
                    strokeOpacity="0.38"
                    strokeWidth="0.85"
                  />
                  {/* Tiny inner thread/dot seal on every third chit */}
                  {idx % 3 === 0 && (
                    <circle cx="0" cy="2.5" r="2.2" fill={sealColor} fillOpacity="0.72" />
                  )}
                </g>
              );
            })}

            {/* Expanding magical ripple inside the jar when a new chit lands */}
            {rippleKey > 0 && (
              <g key={rippleKey}>
                <circle
                  cx="150"
                  cy="214"
                  r="42"
                  fill="none"
                  stroke={isGratitude ? '#f6cf6e' : '#c6b4e8'}
                  strokeWidth="2.8"
                  className="animate-ripple-expand"
                />
                <circle
                  cx="150"
                  cy="214"
                  r="24"
                  fill={isGratitude ? '#ffedb8' : '#e6dcf7'}
                  fillOpacity="0.45"
                  className="animate-ripple-expand"
                  style={{ animationDelay: '0.12s' }}
                />
              </g>
            )}

            {/* Gentle rising luminous motes inside the jar */}
            {RISING_MOTES.map((m, i) => (
              <circle
                key={i}
                cx={m.cx}
                cy={m.cy}
                r={m.r}
                fill={isGratitude ? '#f8d576' : '#d5c6ed'}
                className="animate-rise-mote"
                style={{ animationDelay: m.delay, animationDuration: m.dur }}
              />
            ))}

            {/* Interior pointer-reactive sparkles for both Gratitude (gold) & Reflection (lavender) */}
            <g ref={innerSparklesRef}>
              {(isGratitude ? GOLDEN_SPARKLES : LAVENDER_SPARKLES).slice(5).map((sp, i) => (
                <g key={i} transform={`translate(${sp.cx}, ${sp.cy})`}>
                  <g className="animate-shimmer-particle" style={{ animationDelay: sp.delay }}>
                    <path
                      d={`M0,${-sp.s} L${sp.s * 0.22},${-sp.s * 0.22} L${sp.s},0 L${sp.s * 0.22},${sp.s * 0.22} L0,${sp.s} L${-sp.s * 0.22},${sp.s * 0.22} L${-sp.s},0 L${-sp.s * 0.22},${-sp.s * 0.22} Z`}
                      fill={isGratitude ? '#e5be62' : '#c0ace3'}
                    />
                  </g>
                </g>
              ))}
            </g>
          </g>

          {/* Main transparent cylindrical glass shell */}
          <path
            d={jarBodyPath}
            fill={`url(#${uid}-body)`}
            stroke={isGratitude ? 'rgba(176, 137, 59, 0.36)' : 'rgba(116, 100, 143, 0.36)'}
            strokeWidth="1.5"
          />

          {/* Subtle double-wall inner glass contour */}
          <path
            d={innerGlassPath}
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.48"
            strokeWidth="1.2"
          />

          {/* Sculpted glass reflections (left soft window pane + shoulder catchlight + right rim) */}
          <path
            d="M89,163 C74,179 71,200 71,226 L71,274 C71,291 79,303 95,309"
            fill="none"
            stroke={`url(#${uid}-highlight-left)`}
            strokeWidth="11"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M99,154 C85,167 80,183 79,202"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            d="M225,176 C233,194 234,224 232,268 C231,284 226,296 216,304"
            fill="none"
            stroke="#ffffff"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.52"
          />
          {/* Subtle glass shoulder glint */}
          <path
            d="M196,138 C206,144 214,151 220,159"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* Delicate horizontal ribbon / golden or lavender silk cord around neck */}
          <path
            d="M104,118 Q150,126 196,118"
            fill="none"
            stroke={`url(#${uid}-ribbon)`}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path
            d="M103,124 Q150,132 197,124"
            fill="none"
            stroke={isGratitude ? '#b58b38' : '#7f6e9e'}
            strokeWidth="1.6"
            strokeOpacity="0.68"
            strokeLinecap="round"
          />

          {/* Graceful ribbon bow & trailing silk tails */}
          <g>
            {/* Left & right bow loops */}
            <path
              d="M150,124 C135,112 120,122 128,133 C134,139 144,131 150,126"
              fill={isGratitude ? '#edd189' : '#d2c4e7'}
              fillOpacity="0.88"
              stroke={isGratitude ? '#a77e2f' : '#746394'}
              strokeWidth="1.15"
            />
            <path
              d="M150,124 C165,112 180,122 172,133 C166,139 156,131 150,126"
              fill={isGratitude ? '#e6c571' : '#c6b7df'}
              fillOpacity="0.88"
              stroke={isGratitude ? '#a77e2f' : '#746394'}
              strokeWidth="1.15"
            />
            {/* Hanging ribbons */}
            <path
              d="M148,127 C144,142 137,154 132,163"
              fill="none"
              stroke={`url(#${uid}-ribbon)`}
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M152,127 C158,144 163,157 166,166"
              fill="none"
              stroke={`url(#${uid}-ribbon)`}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            {/* Center knot + tiny metallic charm bead */}
            <ellipse
              cx="150"
              cy="125"
              rx="4.8"
              ry="3.8"
              fill={isGratitude ? '#caa048' : '#8d7aae'}
              stroke={isGratitude ? '#8f6920' : '#5e4f7c'}
              strokeWidth="0.9"
            />
            {isGratitude ? (
              <circle cx="150" cy="133" r="2.3" fill="#f6d881" stroke="#a67c2c" strokeWidth="0.7" />
            ) : (
              <path
                d="M150,130.5 A3,3 0 1,0 152.5,135 A2.2,2.2 0 1,1 150,130.5 Z"
                fill="#e2d9f2"
                stroke="#7a689b"
                strokeWidth="0.7"
              />
            )}
            {/* Engraved milestone hang tag charm (10 / 25 / 50 / 100) */}
            {milestone && (
              <g transform="translate(174, 134) rotate(7)">
                <line
                  x1="-4"
                  y1="-8"
                  x2="0"
                  y2="2"
                  stroke={isGratitude ? '#b58b38' : '#7f6e9e'}
                  strokeWidth="0.9"
                  strokeOpacity="0.82"
                />
                <rect
                  x="-11"
                  y="2"
                  width="22"
                  height="26"
                  rx="4"
                  fill={isGratitude ? '#fff8e7' : '#f7f3fc'}
                  stroke={isGratitude ? '#b58b38' : '#7f6e9e'}
                  strokeWidth="1"
                  strokeOpacity="0.72"
                />
                <circle
                  cx="0"
                  cy="6.5"
                  r="1.4"
                  fill={isGratitude ? '#c8a048' : '#8d7aae'}
                />
                <text
                  x="0"
                  y="20"
                  textAnchor="middle"
                  fontFamily="Cormorant Garamond, Georgia, serif"
                  fontSize="11.5"
                  fontWeight="600"
                  fill={isGratitude ? '#8a6520' : '#5e4f7c'}
                >
                  {milestone}
                </text>
              </g>
            )}
          </g>

          {/* Rolled glass jar collar / lip */}
          <rect
            x="99"
            y="95"
            width="102"
            height="16"
            rx="8"
            fill={`url(#${uid}-rim)`}
            stroke={isGratitude ? 'rgba(176, 137, 59, 0.42)' : 'rgba(116, 100, 143, 0.42)'}
            strokeWidth="1.25"
          />
          <line
            x1="112"
            y1="99.5"
            x2="188"
            y2="99.5"
            stroke="#ffffff"
            strokeOpacity="0.82"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Sculpted Cork Stopper (lifts & tilts aside when jar opens or on hover) */}
          <motion.g
            animate={{
              y: isOpen ? -52 : hovered ? -9 : 0,
              x: isOpen ? 24 : hovered ? 2 : 0,
              rotate: isOpen ? 20 : hovered ? 3.5 : 0,
            }}
            transition={{ type: 'spring', stiffness: 155, damping: 16 }}
            style={{ transformOrigin: '150px 76px' }}
          >
            {/* Cork shadow cast into mouth */}
            <ellipse
              cx="150"
              cy="96"
              rx="38"
              ry="5"
              fill="rgba(72, 52, 34, 0.16)"
            />
            {/* Tapered natural cork body */}
            <path
              d="M114,96 L106,56 C106,47 125,43 150,43 C175,43 194,47 194,56 L186,96 C186,100 170,102 150,102 C130,102 114,100 114,96 Z"
              fill={`url(#${uid}-cork)`}
              stroke="#77573b"
              strokeOpacity="0.48"
              strokeWidth="1.1"
            />
            {/* Top cork face with gentle chamfer */}
            <ellipse
              cx="150"
              cy="53"
              rx="43"
              ry="7.5"
              fill="#d8ba96"
              stroke="#9a7553"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <ellipse
              cx="148"
              cy="52"
              rx="31"
              ry="4.2"
              fill="#e3c9a9"
              fillOpacity="0.55"
            />
            {/* Authentic organic cork pores */}
            <ellipse cx="122" cy="68" rx="2.6" ry="1.4" fill="#6f5036" fillOpacity="0.34" />
            <ellipse cx="136" cy="82" rx="1.9" ry="1.2" fill="#6f5036" fillOpacity="0.28" />
            <ellipse cx="158" cy="70" rx="2.4" ry="1.3" fill="#6f5036" fillOpacity="0.32" />
            <ellipse cx="174" cy="79" rx="2.2" ry="1.2" fill="#6f5036" fillOpacity="0.30" />
            <circle cx="144" cy="66" r="1.2" fill="#6f5036" fillOpacity="0.36" />
            <circle cx="166" cy="61" r="1.4" fill="#6f5036" fillOpacity="0.28" />
            <circle cx="128" cy="88" r="1.3" fill="#6f5036" fillOpacity="0.26" />
            <circle cx="154" cy="90" r="1.1" fill="#6f5036" fillOpacity="0.30" />
          </motion.g>

          {/* Exterior pointer-reactive golden sparkles for Gratitude Jar */}
          {isGratitude && (
            <g className="pointer-events-none">
              {GOLDEN_SPARKLES.slice(0, 5).map((sp, i) => (
                <g
                  key={i}
                  ref={(el) => {
                    extSparkleRefs.current[i] = el;
                  }}
                >
                  <g transform={`translate(${sp.cx}, ${sp.cy})`}>
                    <g className="animate-shimmer-particle" style={{ animationDelay: sp.delay }}>
                      <path
                        d={`M0,${-sp.s} L${sp.s * 0.22},${-sp.s * 0.22} L${sp.s},0 L${sp.s * 0.22},${sp.s * 0.22} L0,${sp.s} L${-sp.s * 0.22},${sp.s * 0.22} L${-sp.s},0 L${-sp.s * 0.22},${-sp.s * 0.22} Z`}
                        fill={i % 2 === 0 ? '#d8ad4d' : '#edd082'}
                      />
                    </g>
                  </g>
                </g>
              ))}
            </g>
          )}

          {/* Exterior dainty ascending flock of lavender silhouette butterflies & sparkles for Reflection Jar */}
          {!isGratitude && (
            <g className="pointer-events-none text-[#8d74bd] dark:text-[#cfc0ec]">
              {LAVENDER_SPARKLES.slice(0, 5).map((sp, i) => (
                <g
                  key={`lsp-${i}`}
                  ref={(el) => {
                    extSparkleRefs.current[i] = el;
                  }}
                >
                  <g transform={`translate(${sp.cx}, ${sp.cy})`}>
                    <g className="animate-shimmer-particle" style={{ animationDelay: sp.delay }}>
                      <path
                        d={`M0,${-sp.s} L${sp.s * 0.22},${-sp.s * 0.22} L${sp.s},0 L${sp.s * 0.22},${sp.s * 0.22} L0,${sp.s} L${-sp.s * 0.22},${sp.s * 0.22} L${-sp.s},0 L${-sp.s * 0.22},${-sp.s * 0.22} Z`}
                        fill={i % 2 === 0 ? '#a991d4' : '#d2c2ee'}
                      />
                    </g>
                  </g>
                </g>
              ))}

              {/* Soft moonlit ambient specks */}
              {REFLECTION_FIREFLIES.map((ff, i) => (
                <g key={i} transform={`translate(${ff.cx}, ${ff.cy})`}>
                  <g className="animate-firefly-glow" style={{ animationDelay: ff.delay }}>
                    <circle cx="0" cy="0" r={ff.r * 2.5} fill="#d7c8f0" fillOpacity="0.28" />
                    <circle cx="0" cy="0" r={ff.r} fill="#f4effc" fillOpacity="0.95" />
                  </g>
                </g>
              ))}

              {/* Ascending delicate lavender butterfly cascade */}
              {SILHOUETTE_FLOCK.map((bf, i) => {
                const pathClass =
                  i % 3 === 0
                    ? 'animate-butterfly-path-1'
                    : i % 3 === 1
                      ? 'animate-butterfly-path-2'
                      : 'animate-butterfly-path-3';
                return (
                  <g
                    key={i}
                    ref={(el) => {
                      bfRefs.current[i] = el;
                    }}
                  >
                    <g transform={`translate(${bf.x}, ${bf.y})`}>
                      <g className={pathClass} style={{ animationDelay: bf.delay }}>
                        <g
                          transform={`rotate(${bf.rot}) scale(${bf.scale})`}
                          opacity={bf.opacity}
                        >
                          <ButterflySilhouette
                            swallowtail={bf.swallowtail}
                            sideProfile={bf.side}
                            delay={bf.delay}
                          />
                        </g>
                      </g>
                    </g>
                  </g>
                );
              })}
            </g>
          )}
        </svg>
        </div>
      </motion.div>

      {/* Ultra-smooth HiDPI canvas overlay for instant zero-lag sparkles & released butterflies */}
      {size !== 'sm' && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-14 w-[calc(100%+7rem)] h-[calc(100%+7rem)] z-20"
        />
      )}
    </div>
  );
}

