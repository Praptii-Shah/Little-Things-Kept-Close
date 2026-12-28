import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react';

export type DrawTool = 'pen' | 'highlighter' | 'glow' | 'eraser';

interface ScrapbookDrawCanvasProps {
  active: boolean;
  tool: DrawTool;
  color: string;
  size: number;
  initialDataUrl?: string;
  undoSignal: number;
  clearSignal: number;
  onChange: (dataUrl: string) => void;
}

interface StoredArtwork {
  img: HTMLImageElement;
  cssW: number;
  cssH: number;
}

export function ScrapbookDrawCanvas({
  active,
  tool,
  color,
  size,
  initialDataUrl,
  undoSignal,
  clearSignal,
  onChange,
}: ScrapbookDrawCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<Array<{ dataUrl: string; cssW: number; cssH: number }>>([]);
  const lastLoadedRef = useRef<string | undefined>(undefined);
  const baseArtworkRef = useRef<StoredArtwork | null>(null);
  const canvasCssRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const prevUndoRef = useRef(undoSignal);
  const prevClearRef = useRef(clearSignal);

  const getDpr = () =>
    typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;

  // Draw stored artwork anchored at top-left (0, 0) preserving exact aspect ratio.
  // Never stretches vertically when the sheet grows taller from resized photos or extra text!
  const paintArtworkPreservingAspect = (
    canvas: HTMLCanvasElement,
    cssW: number,
    cssH: number,
    artwork: StoredArtwork | null,
  ) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = getDpr();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, cssW, cssH);
    if (!artwork || artwork.img.naturalWidth <= 0 || artwork.img.naturalHeight <= 0) return;

    const drawW = cssW;
    const drawH =
      artwork.cssW > 0
        ? (cssW / artwork.cssW) * artwork.cssH
        : (drawW * artwork.img.naturalHeight) / artwork.img.naturalWidth;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(artwork.img, 0, 0, drawW, drawH);
  };

  // Resize backing buffer at HiDPI while preserving current artwork without stretching
  const ensureCanvasSize = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const parent = canvas.parentElement;
    if (!parent) return null;
    const rect = parent.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width));
    const cssH = Math.max(1, Math.round(rect.height));
    if (cssW < 10 || cssH < 10) return canvas;

    const dpr = getDpr();
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      canvasCssRef.current = { w: cssW, h: cssH };
      paintArtworkPreservingAspect(canvas, cssW, cssH, baseArtworkRef.current);
    } else {
      canvasCssRef.current = { w: cssW, h: cssH };
    }
    return canvas;
  };

  const setArtworkFromDataUrl = (dataUrl: string, cssW: number, cssH: number) => {
    if (!dataUrl) {
      baseArtworkRef.current = null;
      return;
    }
    const img = new Image();
    img.onload = () => {
      // Only update if this is still the latest drawing
      if (lastLoadedRef.current !== dataUrl) return;
      baseArtworkRef.current = { img, cssW, cssH };
      const canvas = ensureCanvasSize();
      if (canvas) {
        paintArtworkPreservingAspect(
          canvas,
          canvasCssRef.current.w,
          canvasCssRef.current.h,
          baseArtworkRef.current,
        );
      }
    };
    img.src = dataUrl;
  };

  // Track parent sheet size changes (photo resize, new lines, extra sheets, window resize)
  useEffect(() => {
    ensureCanvasSize();
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const onResize = () => ensureCanvasSize();
    window.addEventListener('resize', onResize);

    let observer: ResizeObserver | null = null;
    if (parent && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (!drawingRef.current) {
          ensureCanvasSize();
        }
      });
      observer.observe(parent);
    }
    return () => {
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
    };
  }, []);

  // Load saved drawing whenever switching pages
  useEffect(() => {
    if (lastLoadedRef.current === initialDataUrl) return;
    lastLoadedRef.current = initialDataUrl;
    historyRef.current = [];
    baseArtworkRef.current = null;

    const canvas = ensureCanvasSize();
    if (!canvas) return;
    paintArtworkPreservingAspect(canvas, canvasCssRef.current.w, canvasCssRef.current.h, null);

    if (initialDataUrl) {
      const img = new Image();
      img.onload = () => {
        if (lastLoadedRef.current !== initialDataUrl) return;
        const c = ensureCanvasSize();
        if (!c) return;
        // Derive aspect ratio directly from the image's natural dimensions so old & new drawings stay unstretched
        const refCssW = canvasCssRef.current.w || img.naturalWidth;
        const refCssH = (refCssW * img.naturalHeight) / Math.max(img.naturalWidth, 1);
        baseArtworkRef.current = { img, cssW: refCssW, cssH: refCssH };
        paintArtworkPreservingAspect(
          c,
          canvasCssRef.current.w,
          canvasCssRef.current.h,
          baseArtworkRef.current,
        );
      };
      img.src = initialDataUrl;
    }
  }, [initialDataUrl]);

  // Handle Undo
  useEffect(() => {
    if (undoSignal === prevUndoRef.current) return;
    prevUndoRef.current = undoSignal;
    const canvas = ensureCanvasSize();
    if (!canvas) return;

    const prev = historyRef.current.pop();
    if (prev && prev.dataUrl) {
      lastLoadedRef.current = prev.dataUrl;
      const img = new Image();
      img.onload = () => {
        if (lastLoadedRef.current !== prev.dataUrl) return;
        baseArtworkRef.current = { img, cssW: prev.cssW, cssH: prev.cssH };
        paintArtworkPreservingAspect(
          canvas,
          canvasCssRef.current.w,
          canvasCssRef.current.h,
          baseArtworkRef.current,
        );
        onChange(prev.dataUrl);
      };
      img.src = prev.dataUrl;
    } else {
      baseArtworkRef.current = null;
      lastLoadedRef.current = '';
      paintArtworkPreservingAspect(canvas, canvasCssRef.current.w, canvasCssRef.current.h, null);
      onChange('');
    }
  }, [undoSignal, onChange]);

  // Handle Clear
  useEffect(() => {
    if (clearSignal === prevClearRef.current) return;
    prevClearRef.current = clearSignal;
    const canvas = ensureCanvasSize();
    if (!canvas) return;
    historyRef.current.push({
      dataUrl: canvas.toDataURL('image/png'),
      cssW: canvasCssRef.current.w,
      cssH: canvasCssRef.current.h,
    });
    baseArtworkRef.current = null;
    lastLoadedRef.current = '';
    paintArtworkPreservingAspect(canvas, canvasCssRef.current.w, canvasCssRef.current.h, null);
    onChange('');
  }, [clearSignal, onChange]);

  const getPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const applyStrokeStyle = (ctx: CanvasRenderingContext2D) => {
    const dpr = getDpr();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = tool === 'highlighter' ? 'square' : 'round';
    ctx.lineJoin = 'round';

    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = size * 4.5;
    } else if (tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.28;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = color;
      ctx.lineWidth = size * 4.2;
    } else if (tool === 'glow') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.92;
      ctx.shadowColor = color;
      ctx.shadowBlur = size * 3.8 + 8;
      ctx.strokeStyle = '#fffdf8';
      ctx.lineWidth = Math.max(2, size * 0.85);
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.95;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    const canvas = ensureCanvasSize();
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    e.stopPropagation();
    canvas.setPointerCapture(e.pointerId);
    historyRef.current.push({
      dataUrl: canvas.toDataURL('image/png'),
      cssW: canvasCssRef.current.w,
      cssH: canvasCssRef.current.h,
    });
    if (historyRef.current.length > 20) historyRef.current.shift();

    const pt = getPoint(e);
    drawingRef.current = true;
    lastPtRef.current = pt;

    applyStrokeStyle(ctx);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!active || !drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPtRef.current) return;

    e.stopPropagation();
    const pt = getPoint(e);
    applyStrokeStyle(ctx);
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPtRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const out = canvas.toDataURL('image/png');
    lastLoadedRef.current = out;
    setArtworkFromDataUrl(out, canvasCssRef.current.w, canvasCssRef.current.h);
    onChange(out);
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`absolute inset-0 w-full h-full z-40 rounded-[18px] ${
        active ? 'pointer-events-auto cursor-crosshair touch-none' : 'pointer-events-none'
      }`}
    />
  );
}
