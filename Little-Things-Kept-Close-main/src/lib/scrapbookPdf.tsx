import { jsPDF } from 'jspdf';
import { renderToStaticMarkup } from 'react-dom/server';
import { BrandLogo } from '@/src/components/BrandLogo';
import { ScrapbookStickerIcon } from '@/src/components/ScrapbookStickerIcon';
import {
  COVER_OPTIONS,
  FONT_OPTIONS,
  JOURNAL_SESSIONS,
  PAPER_OPTIONS,
} from '@/src/data/scrapbook';
import type {
  DecryptedScrapbookPage,
  ScrapbookLayoutSnapshot,
  ScrapbookPhoto,
  StickerKind,
} from '@/src/types';

// Logical A4 Portrait layout dimensions (same for Cover + every entry page)
const PAGE_W = 1190;
const PAGE_H = 1684;
// 2.1× oversampling => ~2499×3536 px (true 300 DPI print clarity, safe under mobile canvas limits)
const RENDER_SCALE = 2.1;

function createHiDpiCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PAGE_W * RENDER_SCALE);
  canvas.height = Math.round(PAGE_H * RENDER_SCALE);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

const LAST_LAYOUT_STORAGE_KEY = 'ltk-last-scrapbook-layout';
const PAGE_LAYOUT_MAP_KEY = 'ltk-scrapbook-layout-by-id';

export function saveLastSheetLayout(layout: ScrapbookLayoutSnapshot, pageId?: string | null): void {
  try {
    const { bodyLines: _unused, ...geometry } = layout;
    window.localStorage.setItem(LAST_LAYOUT_STORAGE_KEY, JSON.stringify(geometry));
    if (pageId) {
      const raw = window.localStorage.getItem(PAGE_LAYOUT_MAP_KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, Omit<ScrapbookLayoutSnapshot, 'bodyLines'>>) : {};
      map[pageId] = geometry;
      window.localStorage.setItem(PAGE_LAYOUT_MAP_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore storage limits
  }
}

export function stripBodyLinesFromStoredLayouts(): void {
  try {
    const raw = window.localStorage.getItem(PAGE_LAYOUT_MAP_KEY);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;

    const map = parsed as Record<string, unknown>;
    let changed = false;
    const cleaned: Record<string, unknown> = {};

    for (const [pageId, entry] of Object.entries(map)) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry) && 'bodyLines' in entry) {
        const { bodyLines: _unused, ...rest } = entry as Record<string, unknown>;
        cleaned[pageId] = rest;
        changed = true;
      } else {
        cleaned[pageId] = entry;
      }
    }

    if (changed) {
      window.localStorage.setItem(PAGE_LAYOUT_MAP_KEY, JSON.stringify(cleaned));
    }
  } catch {
    // ignore malformed storage or storage restrictions
  }
}

export function loadPageLayout(pageId: string): ScrapbookLayoutSnapshot | null {
  try {
    const raw = window.localStorage.getItem(PAGE_LAYOUT_MAP_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, Partial<ScrapbookLayoutSnapshot>>;
    const parsed = map[pageId];
    if (
      parsed &&
      typeof parsed.sheetW === 'number' &&
      typeof parsed.sheetH === 'number' &&
      typeof parsed.bodyW === 'number' &&
      typeof parsed.bodyFontPx === 'number' &&
      typeof parsed.bodyLineH === 'number' &&
      parsed.sheetW > 120 &&
      parsed.sheetH > 120
    ) {
      return parsed as ScrapbookLayoutSnapshot;
    }
    return null;
  } catch {
    return null;
  }
}

export function loadLastSheetLayout(): ScrapbookLayoutSnapshot | null {
  try {
    const raw = window.localStorage.getItem(LAST_LAYOUT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ScrapbookLayoutSnapshot>;
    if (
      typeof parsed.sheetW === 'number' &&
      typeof parsed.sheetH === 'number' &&
      typeof parsed.bodyW === 'number' &&
      typeof parsed.bodyFontPx === 'number' &&
      typeof parsed.bodyLineH === 'number' &&
      parsed.sheetW > 120 &&
      parsed.sheetH > 120
    ) {
      return parsed as ScrapbookLayoutSnapshot;
    }
    return null;
  } catch {
    return null;
  }
}

const WASHI_FILLS: Record<string, [string, string]> = {
  gold: ['rgba(235, 206, 130, 0.88)', 'rgba(208, 171, 86, 0.78)'],
  lavender: ['rgba(208, 194, 232, 0.88)', 'rgba(169, 150, 201, 0.78)'],
  sage: ['rgba(182, 201, 176, 0.88)', 'rgba(137, 160, 131, 0.78)'],
  blush: ['rgba(238, 198, 204, 0.88)', 'rgba(212, 159, 167, 0.78)'],
};

function formatDateNice(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getCssBodyFontPx(fontId: string): number {
  switch (fontId) {
    case 'caveat':
      return 25.6; // 1.6rem
    case 'dancing':
      return 22.4; // 1.4rem
    case 'patrick':
      return 20.48; // 1.28rem
    case 'sans':
      return 15.5;
    case 'serif':
    default:
      return 21.6; // 1.35rem
  }
}

function buildFallbackLayout(entry: DecryptedScrapbookPage): ScrapbookLayoutSnapshot {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const isMobile = vw < 640;
  const isTablet = vw >= 640 && vw < 1024;

  const outerPad = isMobile ? 10 : 16;
  const padX = isMobile ? 24 : isTablet ? 40 : 48;
  const padTop = isMobile ? 24 : isTablet ? 40 : 48;
  const containerW = isMobile
    ? Math.min(430, Math.max(300, vw - 32))
    : isTablet
      ? Math.min(720, vw - 64)
      : Math.min(1088, vw - 64);
  const sheetW = Math.max(260, containerW - outerPad * 2);
  const bodyW = Math.max(180, sheetW - padX * 2);

  const bodyFontPx = getCssBodyFontPx(entry.font);
  const bodyLineH = 36;
  const titleFontPx = isMobile ? 30 : 36;
  const titleLineH = Math.round(titleFontPx * 1.375);

  const dateY = padTop;
  const titleY = dateY + 32;
  const titleLineBottomY = titleY + titleLineH + 8;

  let bodyY = titleLineBottomY + 20;
  let promptBox: ScrapbookLayoutSnapshot['promptBox'] = null;
  if (!entry.freeWrite && entry.promptQuestion?.trim()) {
    const estLines = Math.max(1, Math.ceil(entry.promptQuestion.length / Math.max(24, bodyW / 10)));
    const ph = 14 + 20 + 6 + estLines * 26 + 14;
    promptBox = {
      x: padX,
      y: bodyY,
      w: bodyW,
      h: ph,
      labelY: bodyY + 14,
      textY: bodyY + 40,
    };
    bodyY += ph + 24;
  }

  const approxBodyH = Math.max(
    340,
    Math.ceil((entry.answer.length * (bodyFontPx * 0.45)) / bodyW) * bodyLineH + 36,
  );
  const sheetH = Math.max(580, bodyY + approxBodyH + 140);

  return {
    sheetW,
    sheetH,
    padX,
    padTop,
    bodyX: padX,
    bodyY,
    bodyW,
    bodyFontPx,
    bodyLineH,
    bodyFontWeight: '400',
    titleX: padX,
    titleY,
    titleW: bodyW,
    titleFontPx,
    titleLineH,
    titleFontWeight: '400',
    titleLineBottomY,
    dateY,
    promptBox,
    outerPad,
  };
}

function resolveLayoutForEntry(
  entry: DecryptedScrapbookPage,
  activeLayoutOverride?: { id: string; layout: ScrapbookLayoutSnapshot } | null,
): ScrapbookLayoutSnapshot {
  if (activeLayoutOverride && entry.id === activeLayoutOverride.id) {
    return activeLayoutOverride.layout;
  }
  const cachedPageLayout = loadPageLayout(entry.id);
  if (entry.layout && entry.layout.sheetW > 120 && entry.layout.sheetH > 120) {
    if (!entry.layout.bodyLines?.length && cachedPageLayout?.bodyLines?.length) {
      return { ...entry.layout, bodyLines: cachedPageLayout.bodyLines };
    }
    return entry.layout;
  }
  if (cachedPageLayout) {
    return cachedPageLayout;
  }
  const last = loadLastSheetLayout();
  if (last) {
    return {
      ...last,
      bodyFontPx: getCssBodyFontPx(entry.font),
    };
  }
  return buildFallbackLayout(entry);
}

async function ensureFontsReady(fontFamily: string): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.allSettled([
      document.fonts.load('400 36px "Cormorant Garamond"'),
      document.fonts.load('italic 400 36px "Cormorant Garamond"'),
      document.fonts.load('400 28px "DM Sans"'),
      document.fonts.load(`400 40px ${fontFamily}`),
    ]);
    await document.fonts.ready;
  } catch {
    // proceed with best available loaded fonts
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Measure the lowest visible stroke in a transparent drawing PNG so empty canvas space below never shrinks the PDF
function measureDrawingInkBottomRatio(img: HTMLImageElement): number {
  try {
    const probeW = Math.min(180, Math.max(24, img.naturalWidth));
    const probeH = Math.max(
      24,
      Math.round((probeW * img.naturalHeight) / Math.max(img.naturalWidth, 1)),
    );
    const probe = document.createElement('canvas');
    probe.width = probeW;
    probe.height = probeH;
    const pctx = probe.getContext('2d');
    if (!pctx) return img.naturalHeight / Math.max(img.naturalWidth, 1);
    pctx.drawImage(img, 0, 0, probeW, probeH);
    const data = pctx.getImageData(0, 0, probeW, probeH).data;
    let maxRow = -1;
    for (let y = probeH - 1; y >= 0; y--) {
      const rowOffset = y * probeW * 4;
      for (let x = 0; x < probeW; x++) {
        if (data[rowOffset + x * 4 + 3] > 14) {
          maxRow = y;
          break;
        }
      }
      if (maxRow >= 0) break;
    }
    if (maxRow < 0) return 0;
    return ((maxRow + 4) / probeH) * (img.naturalHeight / Math.max(img.naturalWidth, 1));
  } catch {
    return img.naturalHeight / Math.max(img.naturalWidth, 1);
  }
}

// Subtle archival dot-grid texture across A4 album pages hosting a mounted mobile keepsake card
function paintAlbumDotGrid(
  ctx: CanvasRenderingContext2D,
  innerX: number,
  innerY: number,
  innerW: number,
  innerH: number,
  isDark: boolean,
) {
  ctx.save();
  roundRectPath(ctx, innerX, innerY, innerW, innerH, 30);
  ctx.clip();
  ctx.fillStyle = isDark ? 'rgba(231, 201, 126, 0.14)' : 'rgba(138, 114, 78, 0.16)';
  const step = 34;
  for (let y = innerY + 34; y < innerY + innerH - 72; y += step) {
    for (let x = innerX + 34; x < innerX + innerW - 24; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// Minimal mounted keepsake sheet (shadow + delicate border + tiny translucent top washi strip)
function paintMountedKeepsakeCard(
  ctx: CanvasRenderingContext2D,
  cardX: number,
  cardY: number,
  cardW: number,
  cardH: number,
  paperBg: string,
  paperLine: string,
  isDark: boolean,
  coverSwatch: string,
) {
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(54, 42, 28, 0.12)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.fillStyle = paperBg;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = isDark ? 'rgba(231, 201, 126, 0.24)' : paperLine;
  ctx.lineWidth = 1.6;
  roundRectPath(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.stroke();
  ctx.restore();

  // Whisper-quiet archival tape strip holding the keepsake page to the album sheet
  const tapeW = Math.min(136, Math.max(96, cardW * 0.2));
  const tapeH = 26;
  ctx.save();
  ctx.translate(cardX + cardW / 2, cardY + 1);
  ctx.rotate(-0.02);
  ctx.globalAlpha = isDark ? 0.36 : 0.42;
  ctx.fillStyle = coverSwatch;
  ctx.shadowColor = 'rgba(32, 24, 16, 0.10)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  ctx.fillRect(-tapeW / 2, -tapeH / 2, tapeW, tapeH);
  ctx.restore();
}

async function renderSvgToImage(
  svgMarkup: string,
  defaultWidth = 96,
): Promise<{ img: HTMLImageElement; aspect: number } | null> {
  let cleaned = svgMarkup.replace(/\sclass="[^"]*"/g, '');
  if (!cleaned.includes('xmlns=')) {
    cleaned = cleaned.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
  }
  const vbMatch = cleaned.match(/viewBox="\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*"/);
  const vbW = vbMatch ? Number(vbMatch[1]) : defaultWidth;
  const vbH = vbMatch ? Number(vbMatch[2]) : defaultWidth;
  const aspect = vbW > 0 && vbH > 0 ? vbW / vbH : 1;

  if (!/\swidth=/.test(cleaned)) {
    const w = Math.round(defaultWidth * 3);
    const h = Math.round((defaultWidth * 3) / aspect);
    cleaned = cleaned.replace('<svg ', `<svg width="${w}" height="${h}" `);
  }

  const blob = new Blob([cleaned], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = await loadImage(url);
  URL.revokeObjectURL(url);
  return img ? { img, aspect } : null;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const rawParagraphs = text.split(/\r?\n/);
  const out: string[] = [];

  const splitOversizedWord = (word: string): string[] => {
    const chunks: string[] = [];
    let part = '';
    for (const ch of Array.from(word)) {
      const next = part + ch;
      if (part && ctx.measureText(next).width > maxWidth) {
        chunks.push(part);
        part = ch;
      } else {
        part = next;
      }
    }
    if (part) chunks.push(part);
    return chunks;
  };

  for (const para of rawParagraphs) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (ctx.measureText(word).width > maxWidth) {
        if (line) {
          out.push(line);
          line = '';
        }
        const chunks = splitOversizedWord(word);
        for (let i = 0; i < chunks.length - 1; i++) {
          out.push(chunks[i]);
        }
        line = chunks[chunks.length - 1] ?? '';
        continue;
      }
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function getExactOrWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  savedLines?: string[],
): string[] {
  if (savedLines && savedLines.length > 0) {
    const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
    if (norm(savedLines.join(' ')) === norm(text)) {
      return savedLines;
    }
  }
  return wrapTextLines(ctx, text, maxWidth);
}

interface PdfCoverStyle {
  title: string;
  bg: string;
  spine: string;
  text: string;
  muted: string;
  accent: string;
  showFrame: boolean;
}

async function renderCoverCanvas(
  coverStyle: PdfCoverStyle,
  coverQuote: { text: string; author: string },
  pageCount: number,
  photoCount: number,
): Promise<HTMLCanvasElement> {
  await ensureFontsReady('"Cormorant Garamond", Georgia, serif');
  const { canvas, ctx } = createHiDpiCanvas();

  ctx.fillStyle = coverStyle.bg;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Subtle woven linen texture
  ctx.save();
  ctx.globalAlpha = 0.032;
  ctx.fillStyle = coverStyle.text;
  for (let y = 0; y < PAGE_H; y += 6) ctx.fillRect(0, y, PAGE_W, 1);
  for (let x = 0; x < PAGE_W; x += 6) ctx.fillRect(x, 0, 1, PAGE_H);
  ctx.restore();

  // Tactile spine band
  const spineW = 74;
  const spineGrad = ctx.createLinearGradient(0, 0, spineW, 0);
  spineGrad.addColorStop(0, coverStyle.spine);
  spineGrad.addColorStop(0.68, coverStyle.spine);
  spineGrad.addColorStop(0.76, 'rgba(0,0,0,0.10)');
  spineGrad.addColorStop(0.84, 'rgba(255,255,255,0.12)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, spineW, PAGE_H);

  const frameLeft = 108;
  const frameRight = PAGE_W - 64;
  const frameTop = 72;
  const frameBottom = PAGE_H - 72;
  const frameW = frameRight - frameLeft;
  const centerX = frameLeft + frameW / 2;

  if (coverStyle.showFrame) {
    ctx.save();
    ctx.strokeStyle = coverStyle.accent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 2;
    roundRectPath(ctx, frameLeft, frameTop, frameW, frameBottom - frameTop, 12);
    ctx.stroke();
    ctx.restore();
  }

  // Top Emblem
  const logoMarkup = renderToStaticMarkup(<BrandLogo className="w-24 h-24" />);
  const logoRes = await renderSvgToImage(logoMarkup, 160);
  if (logoRes) {
    ctx.drawImage(logoRes.img, centerX - 48, 224, 96, 96);
  }

  // Top Stamp
  ctx.save();
  ctx.fillStyle = coverStyle.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '500 20px "DM Sans", sans-serif';
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '4.5px';
  }
  ctx.fillText('LITTLE THINGS, KEPT CLOSE · 2027', centerX, 372);
  ctx.restore();

  // Explicitly reset letterSpacing so Safari/Chrome measure and draw wrapped cover text accurately
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  }

  // Vertically centered Title + Divider + Quote + Author
  const maxTextW = frameW - 140;
  const maxQuoteW = maxTextW - 20;
  const titleText = coverStyle.title.trim() || 'My Scrapbook';
  let titleFontPx = 96;
  ctx.font = `400 ${titleFontPx}px "Cormorant Garamond", Georgia, serif`;
  let titleLines = wrapTextLines(ctx, titleText, maxTextW);
  while (
    titleFontPx > 48 &&
    (titleLines.length > 3 || titleLines.some((l) => ctx.measureText(l).width > maxTextW))
  ) {
    titleFontPx -= 6;
    ctx.font = `400 ${titleFontPx}px "Cormorant Garamond", Georgia, serif`;
    titleLines = wrapTextLines(ctx, titleText, maxTextW);
  }
  const titleLineH = Math.round(titleFontPx * 1.14);

  let quoteFontPx = 42;
  ctx.font = `italic 400 ${quoteFontPx}px "Cormorant Garamond", Georgia, serif`;
  let quoteLines = wrapTextLines(ctx, `“${coverQuote.text}”`, maxQuoteW);
  let quoteLineH = Math.round(quoteFontPx * 1.38);

  ctx.font = '400 22px "DM Sans", sans-serif';
  const authorLines = wrapTextLines(ctx, `— ${coverQuote.author}`, maxQuoteW);
  const authorLineH = 32;

  const zoneTop = 440;
  const zoneBottom = PAGE_H - 280;
  const calcBlockH = () =>
    titleLines.length * titleLineH +
    44 +
    2 +
    68 +
    quoteLines.length * quoteLineH +
    18 +
    authorLines.length * authorLineH;

  while (quoteFontPx > 28 && calcBlockH() > zoneBottom - zoneTop) {
    quoteFontPx -= 4;
    quoteLineH = Math.round(quoteFontPx * 1.38);
    ctx.font = `italic 400 ${quoteFontPx}px "Cormorant Garamond", Georgia, serif`;
    quoteLines = wrapTextLines(ctx, `“${coverQuote.text}”`, maxQuoteW);
  }

  const blockH = calcBlockH();
  let cursorY = Math.max(zoneTop, zoneTop + (zoneBottom - zoneTop - blockH) / 2);

  ctx.save();
  ctx.fillStyle = coverStyle.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `400 ${titleFontPx}px "Cormorant Garamond", Georgia, serif`;
  for (const line of titleLines) {
    ctx.fillText(line, centerX, cursorY, maxTextW);
    cursorY += titleLineH;
  }
  ctx.restore();

  cursorY += 32;
  ctx.save();
  ctx.fillStyle = coverStyle.accent;
  ctx.globalAlpha = 0.72;
  ctx.fillRect(centerX - 44, cursorY, 88, 2);
  ctx.restore();
  cursorY += 56;

  ctx.save();
  ctx.fillStyle = coverStyle.text;
  ctx.globalAlpha = 0.92;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `italic 400 ${quoteFontPx}px "Cormorant Garamond", Georgia, serif`;
  for (const line of quoteLines) {
    ctx.fillText(line, centerX, cursorY, maxQuoteW);
    cursorY += quoteLineH;
  }
  ctx.restore();

  cursorY += 18;
  ctx.save();
  ctx.fillStyle = coverStyle.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '400 22px "DM Sans", sans-serif';
  for (const line of authorLines) {
    ctx.fillText(line, centerX, cursorY, maxQuoteW);
    cursorY += authorLineH;
  }
  ctx.restore();

  ctx.save();
  ctx.fillStyle = coverStyle.muted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '400 24px "DM Sans", sans-serif';
  ctx.fillText(
    `${pageCount} ${pageCount === 1 ? 'page' : 'pages'}`,
    centerX,
    PAGE_H - 196,
  );
  ctx.font = 'italic 400 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    `Exported ${formatDateNice(new Date().toISOString().slice(0, 10))}`,
    centerX,
    PAGE_H - 150,
  );
  ctx.restore();

  return canvas;
}

// Uniform A4 Portrait outer clothbound mat + full-page cotton paper sheet + decorative frame
function paintUniformA4Shell(
  ctx: CanvasRenderingContext2D,
  entry: DecryptedScrapbookPage,
): { innerX: number; innerY: number; innerW: number; innerH: number; footerY: number } {
  const paper = PAPER_OPTIONS.find((p) => p.id === entry.paper) ?? PAPER_OPTIONS[0];
  const cover = COVER_OPTIONS.find((c) => c.id === entry.cover) ?? COVER_OPTIONS[0];

  const bgGrad = ctx.createLinearGradient(0, 0, PAGE_W, PAGE_H);
  bgGrad.addColorStop(0, cover.swatch);
  bgGrad.addColorStop(1, cover.spine);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  // Subtle woven cover grain
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.fillStyle = '#000000';
  for (let y = 0; y < PAGE_H; y += 6) ctx.fillRect(0, y, PAGE_W, 1);
  ctx.restore();

  const innerX = 44;
  const innerY = 44;
  const innerW = PAGE_W - 88;
  const innerH = PAGE_H - 88;

  ctx.save();
  ctx.shadowColor = 'rgba(28, 22, 16, 0.22)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  roundRectPath(ctx, innerX, innerY, innerW, innerH, 30);
  ctx.fillStyle = paper.bg;
  ctx.fill();
  ctx.restore();

  const frameInset = 24;
  const fx = innerX + frameInset;
  const fy = innerY + frameInset;
  const fw = innerW - frameInset * 2;
  const fh = innerH - frameInset * 2;

  if (entry.frame === 'gold-rule') {
    ctx.save();
    ctx.strokeStyle = paper.isDark ? 'rgba(231,201,126,0.32)' : 'rgba(176,137,59,0.32)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, fx, fy, fw, fh, 18);
    ctx.stroke();
    ctx.restore();
  } else if (entry.frame === 'stitch') {
    ctx.save();
    ctx.strokeStyle = paper.isDark ? 'rgba(231,201,126,0.38)' : 'rgba(130,112,92,0.34)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([10, 8]);
    roundRectPath(ctx, fx, fy, fw, fh, 18);
    ctx.stroke();
    ctx.restore();
  } else if (entry.frame === 'botanical') {
    const stroke = paper.isDark ? 'rgba(231,201,126,0.44)' : 'rgba(176,137,59,0.48)';
    const drawCorner = (cx: number, cy: number, sx: number, sy: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sx, sy);
      ctx.strokeStyle = stroke;
      ctx.fillStyle = stroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.lineTo(0, 6);
      ctx.quadraticCurveTo(0, 0, 6, 0);
      ctx.lineTo(44, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, 10, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawCorner(fx + 6, fy + 6, 1, 1);
    drawCorner(fx + fw - 6, fy + 6, -1, 1);
    drawCorner(fx + 6, fy + fh - 6, 1, -1);
    drawCorner(fx + fw - 6, fy + fh - 6, -1, -1);
  }

  return {
    innerX,
    innerY,
    innerW,
    innerH,
    footerY: innerY + innerH - 48,
  };
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  entry: DecryptedScrapbookPage,
  pageIdx: number,
  totalPages: number,
  subSheetNum: number,
  innerX: number,
  innerW: number,
  footerY: number,
) {
  const paper = PAPER_OPTIONS.find((p) => p.id === entry.paper) ?? PAPER_OPTIONS[0];
  ctx.save();
  ctx.fillStyle = paper.muted;
  ctx.globalAlpha = 0.65;
  ctx.font = '400 20px "DM Sans", sans-serif';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const label =
    subSheetNum > 1
      ? `Page ${pageIdx + 1} of ${totalPages}  ·  Sheet ${subSheetNum}`
      : `Page ${pageIdx + 1} of ${totalPages}`;
  ctx.fillText(label, innerX + 76, footerY);
  ctx.textAlign = 'right';
  ctx.fillText(formatDateNice(entry.dateIso), innerX + innerW - 76, footerY);
  ctx.restore();
}

async function renderStickerInSheetSpace(
  ctx: CanvasRenderingContext2D,
  kind: StickerKind,
  xPct: number,
  yPct: number,
  yPx: number | undefined,
  rotateDeg: number,
  stickerScale: number,
  offsetX: number,
  offsetY: number,
  sheetW: number,
  sheetH: number,
  fitScale: number,
) {
  const rawSvg = renderToStaticMarkup(<ScrapbookStickerIcon kind={kind} />);
  const res = await renderSvgToImage(rawSvg, 160);
  if (!res) return;

  // Exact match to CSS in ScrapbookPage.tsx:
  // base w-12 h-12 (48px), centered at (x% * sheetW + 24, topPx + 24)
  // Uses fixed yPx when present so resizing photos or adding lines never shifts stickers.
  const safeScale = Math.max(0.45, Math.min(3.2, stickerScale || 1));
  const baseCss = 48;
  const drawWCss = (res.aspect >= 1 ? baseCss * res.aspect : baseCss) * safeScale;
  const drawHCss = (res.aspect >= 1 ? baseCss : baseCss / res.aspect) * safeScale;

  const topInSheet =
    typeof yPx === 'number' && Number.isFinite(yPx) ? yPx : (yPct / 100) * sheetH;
  const cx = offsetX + ((xPct / 100) * sheetW + baseCss / 2) * fitScale;
  const cy = offsetY + (topInSheet + baseCss / 2) * fitScale;
  const drawW = drawWCss * fitScale;
  const drawH = drawHCss * fitScale;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((rotateDeg * Math.PI) / 180);
  ctx.shadowColor = 'rgba(32, 24, 16, 0.16)';
  ctx.shadowBlur = 6 * fitScale;
  ctx.shadowOffsetY = 2 * fitScale;
  ctx.drawImage(res.img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

async function drawPhotoOnCanvas(
  ctx: CanvasRenderingContext2D,
  photo: ScrapbookPhoto,
  x: number,
  y: number,
  drawW: number,
  drawH: number,
  fontFamily: string,
  captionPx: number,
  paperMuted: string,
  scale: number,
) {
  const img = await loadImage(photo.dataUrl);
  if (!img) return 0;

  const frame = photo.frame ?? 'clean';
  const pad = (frame === 'polaroid' ? 10 : frame === 'mat' ? 8 : 0) * scale;
  const bottomPad = (frame === 'polaroid' ? 16 : frame === 'mat' ? 8 : 0) * scale;
  const captionSpace = photo.caption?.trim() ? captionPx + 10 * scale : 0;
  const cardW = drawW + pad * 2;
  const cardH = drawH + pad + bottomPad + captionSpace;
  const angleRad = frame === 'clean' ? 0 : ((photo.rotate || 0) * Math.PI) / 180;

  ctx.save();
  ctx.translate(x + cardW / 2, y + cardH / 2);
  ctx.rotate(angleRad);

  if (frame === 'polaroid') {
    ctx.save();
    ctx.shadowColor = 'rgba(32, 24, 16, 0.18)';
    ctx.shadowBlur = 12 * scale;
    ctx.shadowOffsetY = 5 * scale;
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 3 * scale);
    ctx.fillStyle = '#fffdf9';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(38, 33, 28, 0.10)';
    ctx.lineWidth = Math.max(1, scale * 0.8);
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 3 * scale);
    ctx.stroke();
  } else if (frame === 'mat') {
    ctx.save();
    ctx.shadowColor = 'rgba(32, 24, 16, 0.14)';
    ctx.shadowBlur = 10 * scale;
    ctx.shadowOffsetY = 4 * scale;
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8 * scale);
    ctx.fillStyle = '#f6f1e7';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(176, 137, 59, 0.24)';
    ctx.lineWidth = Math.max(1, scale * 0.8);
    roundRectPath(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 8 * scale);
    ctx.stroke();
  }

  ctx.save();
  if (frame === 'clean') {
    ctx.shadowColor = 'rgba(32, 24, 16, 0.14)';
    ctx.shadowBlur = 12 * scale;
    ctx.shadowOffsetY = 5 * scale;
    roundRectPath(ctx, -drawW / 2, -cardH / 2 + pad, drawW, drawH, 12 * scale);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.clip();
  } else {
    roundRectPath(ctx, -drawW / 2, -cardH / 2 + pad, drawW, drawH, 2 * scale);
    ctx.clip();
  }
  ctx.drawImage(img, -drawW / 2, -cardH / 2 + pad, drawW, drawH);
  ctx.restore();

  if (frame !== 'clean' && photo.washi !== 'none') {
    const colors = WASHI_FILLS[photo.washi] ?? WASHI_FILLS.gold;
    const tw = 56 * scale;
    const th = 16 * scale;
    ctx.save();
    ctx.translate(0, -cardH / 2 - 1 * scale);
    ctx.rotate(-0.035);
    const tg = ctx.createLinearGradient(-tw / 2, -th / 2, tw / 2, th / 2);
    tg.addColorStop(0, colors[0]);
    tg.addColorStop(1, colors[1]);
    ctx.fillStyle = tg;
    ctx.shadowColor = 'rgba(32, 24, 16, 0.12)';
    ctx.shadowBlur = 3 * scale;
    ctx.fillRect(-tw / 2, -th / 2, tw, th);
    ctx.restore();
  }

  if (photo.caption?.trim()) {
    ctx.fillStyle = frame === 'clean' ? paperMuted : '#3a322a';
    ctx.font = `400 ${captionPx}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(photo.caption.trim(), 0, -cardH / 2 + pad + drawH + captionPx + 5 * scale);
  }

  ctx.restore();
  return cardH;
}

async function renderEntryToUniformA4Canvases(
  entry: DecryptedScrapbookPage,
  pageIdx: number,
  totalPages: number,
  activeLayoutOverride?: { id: string; layout: ScrapbookLayoutSnapshot } | null,
): Promise<HTMLCanvasElement[]> {
  const paper = PAPER_OPTIONS.find((p) => p.id === entry.paper) ?? PAPER_OPTIONS[0];
  const cover = COVER_OPTIONS.find((c) => c.id === entry.cover) ?? COVER_OPTIONS[0];
  const font = FONT_OPTIONS.find((f) => f.id === entry.font) ?? FONT_OPTIONS[0];
  const rawLayout = resolveLayoutForEntry(entry, activeLayoutOverride);
  await ensureFontsReady(font.family);

  // If a narrow mobile page has NO stickers, NO drawings, and NO freely placed photos,
  // gracefully reflow it across the full A4 portrait page width so it reads like a hardcover chapter!
  const hasPinnedArtwork =
    entry.stickers.length > 0 ||
    Boolean(entry.drawingDataUrl) ||
    entry.photos.some((p) => p.placement === 'canvas');
  const useFullWidthReflow = !hasPinnedArtwork && rawLayout.sheetW < 620;

  let layout: ScrapbookLayoutSnapshot = rawLayout;
  if (useFullWidthReflow) {
    const bookW = 940;
    const padX = 56;
    const padTop = 52;
    const bodyW = bookW - padX * 2;
    const dateY = padTop;
    const titleY = dateY + 38;
    const titleFontPx = 46;
    const titleLineH = Math.round(titleFontPx * 1.28);
    const titleLineBottomY = titleY + titleLineH + 14;
    let bodyY = titleLineBottomY + 26;
    let promptBox: ScrapbookLayoutSnapshot['promptBox'] = null;
    if (!entry.freeWrite && entry.promptQuestion?.trim()) {
      const estLines = Math.max(1, Math.ceil(entry.promptQuestion.length / 66));
      const ph = 18 + 20 + 8 + estLines * 32 + 18;
      promptBox = {
        x: padX,
        y: bodyY,
        w: bodyW,
        h: ph,
        labelY: bodyY + 18,
        textY: bodyY + 46,
      };
      bodyY += ph + 30;
    }
    layout = {
      sheetW: bookW,
      sheetH: 1320,
      padX,
      padTop,
      bodyX: padX,
      bodyY,
      bodyW,
      bodyFontPx: entry.font === 'caveat' ? 32 : entry.font === 'sans' ? 22 : 28,
      bodyLineH: 48,
      bodyFontWeight: '400',
      titleX: padX,
      titleY,
      titleW: bodyW,
      titleFontPx,
      titleLineH,
      titleFontWeight: '400',
      titleLineBottomY,
      dateY,
      promptBox,
      outerPad: 16,
      bodyLines: undefined,
    };
  }

  // Preload photos & optional drawing so we can measure the REAL tight content bottom
  // (avoiding dead bottom whitespace that previously shrank narrow mobile entries!).
  const loadedPhotos = await Promise.all(entry.photos.map((p) => loadImage(p.dataUrl)));
  const drawImg = entry.drawingDataUrl ? await loadImage(entry.drawingDataUrl) : null;

  const canvases: HTMLCanvasElement[] = [];

  // Sheet 1: Uniform 300-DPI A4 Portrait canvas matching Cover Page EXACTLY
  const { canvas: canvas0, ctx: ctx0 } = createHiDpiCanvas();
  const shell0 = paintUniformA4Shell(ctx0, entry);
  canvases.push(canvas0);

  const safePadX = 36;
  const safeTop = 60;
  const safeBottom = 98; // room for uniform footer
  const availW = shell0.innerW - safePadX * 2;
  const availH = shell0.innerH - safeTop - safeBottom;

  const sheetW = layout.sheetW;
  let contentBottomY = layout.bodyY + 180;

  if (!useFullWidthReflow) {
    // Measure exact body line count
    ctx0.font = `${layout.bodyFontWeight || '400'} ${layout.bodyFontPx}px ${font.family}`;
    const measuredBodyLines = entry.answer.trim()
      ? getExactOrWrappedLines(ctx0, entry.answer, layout.bodyW, layout.bodyLines)
      : [];
    let flowY = layout.bodyY + measuredBodyLines.length * layout.bodyLineH + (measuredBodyLines.length > 0 ? 20 : 0);

    // Measure exact photo stack height (flow photos only) & freely placed photo bottom
    let canvasPhotoBottomY = 0;
    for (let i = 0; i < entry.photos.length; i++) {
      const img = loadedPhotos[i];
      if (!img) continue;
      const photo = entry.photos[i];
      const isCanvas = photo.placement === 'canvas';
      const pct = Math.max(isCanvas ? 18 : 25, Math.min(100, photo.widthPct ?? (isCanvas ? 45 : 60))) / 100;
      const frame = photo.frame ?? 'clean';
      const captionPx = Math.max(12, layout.bodyFontPx * 0.72);
      const pad = frame === 'polaroid' ? 10 : frame === 'mat' ? 8 : 0;
      const bottomPad = frame === 'polaroid' ? 16 : frame === 'mat' ? 8 : 0;
      const captionSpace = photo.caption?.trim() ? captionPx + 10 : 0;
      const baseW = isCanvas ? sheetW : layout.bodyW;
      const pDrawW = Math.max(24, baseW * pct - pad * 2);
      const pDrawH = (pDrawW * img.naturalHeight) / Math.max(img.naturalWidth, 1);
      const cardH = pDrawH + pad + bottomPad + captionSpace;
      if (isCanvas) {
        const topInSheet =
          typeof photo.yPx === 'number' && Number.isFinite(photo.yPx)
            ? photo.yPx
            : (photo.y / 100) * layout.sheetH;
        canvasPhotoBottomY = Math.max(canvasPhotoBottomY, topInSheet + cardH);
      } else {
        flowY += cardH + 20;
      }
    }

    // Measure stickers bottom in sheet units
    let stickerBottomY = 0;
    for (const s of entry.stickers) {
      const topInSheet =
        typeof s.yPx === 'number' && Number.isFinite(s.yPx) ? s.yPx : (s.y / 100) * layout.sheetH;
      const safeScale = Math.max(0.45, Math.min(3.2, s.scale || 1));
      stickerBottomY = Math.max(stickerBottomY, topInSheet + 24 + 24 * safeScale);
    }

    // Measure actual drawn ink bottom (ignores empty transparent space below drawing!)
    let inkBottomY = 0;
    if (drawImg && drawImg.naturalWidth > 0 && drawImg.naturalHeight > 0) {
      const ratio = measureDrawingInkBottomRatio(drawImg);
      inkBottomY = ratio * sheetW;
    }

    contentBottomY = Math.min(
      Math.max(flowY, canvasPhotoBottomY, stickerBottomY, inkBottomY, layout.titleLineBottomY + 220) + 28,
      Math.max(layout.sheetH, flowY + 28, canvasPhotoBottomY + 24, stickerBottomY + 24, inkBottomY + 24),
    );
  }

  // Uniformly fit the tight authored sheet inside the A4 cream album sheet
  // Keeps ALL text, line breaks, ruled lines, photos, drawings, AND stickers 100% locked together!
  const sheetH = useFullWidthReflow ? availH : Math.max(420, contentBottomY);
  const maxFitScale = useFullWidthReflow ? 1.2 : 2.15;
  const fitScale = Math.min(availW / sheetW, availH / sheetH, maxFitScale);
  const drawnW = sheetW * fitScale;
  const drawnH = sheetH * fitScale;

  const isMountedMobileCard = !useFullWidthReflow && drawnW < availW * 0.85;
  const offsetX = shell0.innerX + safePadX + (availW - drawnW) / 2;
  const offsetY = isMountedMobileCard
    ? shell0.innerY + safeTop + Math.max(0, (availH - drawnH) / 2)
    : shell0.innerY + safeTop;

  // When a locked mobile entry leaves generous side margins, present it intentionally
  // like a real keepsake journal sheet mounted onto a delicate dot-grid album page!
  if (isMountedMobileCard) {
    paintAlbumDotGrid(
      ctx0,
      shell0.innerX,
      shell0.innerY,
      shell0.innerW,
      shell0.innerH,
      Boolean(paper.isDark),
    );
    const cardPad = 14;
    const cardX = Math.max(shell0.innerX + 26, offsetX - cardPad);
    const cardY = Math.max(shell0.innerY + 34, offsetY - cardPad);
    const cardW = Math.min(shell0.innerW - 52, drawnW + cardPad * 2);
    const cardH = Math.min(shell0.footerY - cardY - 26, drawnH + cardPad * 2);
    paintMountedKeepsakeCard(
      ctx0,
      cardX,
      cardY,
      cardW,
      cardH,
      paper.bg,
      paper.line,
      Boolean(paper.isDark),
      cover.swatch,
    );
  }

  drawFooter(ctx0, entry, pageIdx, totalPages, 1, shell0.innerX, shell0.innerW, shell0.footerY);

  const contentX = offsetX + layout.bodyX * fitScale;
  const contentW = layout.bodyW * fitScale;

  // Date & Mood Row (in exact sheet coordinate space so spacing matches app)
  ctx0.save();
  ctx0.fillStyle = paper.muted;
  ctx0.font = `400 ${12 * fitScale}px "DM Sans", sans-serif`;
  ctx0.textBaseline = 'top';
  ctx0.textAlign = 'left';
  ctx0.fillText(
    formatDateNice(entry.dateIso),
    offsetX + layout.padX * fitScale,
    offsetY + layout.dateY * fitScale,
  );
  if (entry.moodLabel?.trim()) {
    ctx0.textAlign = 'right';
    ctx0.fillText(
      entry.moodLabel.trim(),
      offsetX + (sheetW - layout.padX) * fitScale,
      offsetY + layout.dateY * fitScale,
    );
  }
  ctx0.restore();

  // Title in exact font size & position
  const titleFontPx = layout.titleFontPx * fitScale;
  const titleWeight = layout.titleFontWeight || '400';
  ctx0.save();
  ctx0.fillStyle = paper.text;
  ctx0.font = `${titleWeight} ${titleFontPx}px ${font.family}`;
  ctx0.textBaseline = 'top';
  ctx0.textAlign = 'left';
  const titleLines = wrapTextLines(
    ctx0,
    entry.title.trim() || `Page ${pageIdx + 1}`,
    layout.titleW * fitScale * 1.02,
  );
  let titleCursor = offsetY + layout.titleY * fitScale;
  for (const line of titleLines) {
    ctx0.fillText(line, offsetX + layout.titleX * fitScale, titleCursor);
    titleCursor += layout.titleLineH * fitScale;
  }
  ctx0.restore();

  // Title bottom hairline matching CSS border-b
  const titleLineY = Math.max(
    offsetY + layout.titleLineBottomY * fitScale,
    titleCursor + 2 * fitScale,
  );
  ctx0.save();
  ctx0.strokeStyle = paper.line;
  ctx0.lineWidth = Math.max(1.2, fitScale * 0.85);
  ctx0.beginPath();
  ctx0.moveTo(offsetX + layout.titleX * fitScale, titleLineY);
  ctx0.lineTo(offsetX + (layout.titleX + layout.titleW) * fitScale, titleLineY);
  ctx0.stroke();
  ctx0.restore();

  // Optional Guided Prompt Card
  let cursorY = offsetY + layout.bodyY * fitScale;
  if (!entry.freeWrite && entry.promptQuestion?.trim() && layout.promptBox) {
    const session = JOURNAL_SESSIONS.find((s) => s.id === entry.sessionId) ?? JOURNAL_SESSIONS[0];
    const px = offsetX + layout.promptBox.x * fitScale;
    const py = offsetY + layout.promptBox.y * fitScale;
    const pw = layout.promptBox.w * fitScale;
    const ph = layout.promptBox.h * fitScale;
    roundRectPath(ctx0, px, py, pw, ph, 16 * fitScale);
    ctx0.fillStyle = paper.isDark ? 'rgba(255,248,235,0.06)' : 'rgba(176,137,59,0.07)';
    ctx0.fill();

    ctx0.save();
    ctx0.fillStyle = paper.muted;
    ctx0.font = `400 ${11 * fitScale}px "DM Sans", sans-serif`;
    ctx0.textBaseline = 'top';
    ctx0.textAlign = 'left';
    ctx0.fillText(
      session.title,
      px + 20 * fitScale,
      offsetY + layout.promptBox.labelY * fitScale,
    );

    ctx0.fillStyle = paper.text;
    const qPx = (layout.sheetW < 520 ? 19 : 21.5) * fitScale;
    ctx0.font = `italic 400 ${qPx}px "Cormorant Garamond", Georgia, serif`;
    const qLines = wrapTextLines(ctx0, `“${entry.promptQuestion.trim()}”`, pw - 40 * fitScale);
    let qy = offsetY + layout.promptBox.textY * fitScale;
    for (const line of qLines) {
      ctx0.fillText(line, px + 20 * fitScale, qy);
      qy += qPx * 1.25;
    }
    ctx0.restore();
  }

  // Exact writing block using verbatim DOM-wrapped lines when available!
  const bodyFontPx = layout.bodyFontPx * fitScale;
  const bodyLineH = layout.bodyLineH * fitScale;
  const bodyWeight = layout.bodyFontWeight || '400';

  let activeCtx = ctx0;
  let activeX = contentX;
  let activeW = contentW;
  let activeMaxY = shell0.footerY - 40;
  let activeScale = fitScale;
  let overflowMode = false;

  const createOverflowSheet = () => {
    const { canvas: c, ctx } = createHiDpiCanvas();
    const sh = paintUniformA4Shell(ctx, entry);
    drawFooter(
      ctx,
      entry,
      pageIdx,
      totalPages,
      canvases.length + 1,
      sh.innerX,
      sh.innerW,
      sh.footerY,
    );
    canvases.push(c);
    activeCtx = ctx;
    activeX = sh.innerX + 76;
    activeW = sh.innerW - 152;
    activeMaxY = sh.footerY - 42;
    activeScale = 1.45;
    cursorY = sh.innerY + 88;
    overflowMode = true;
  };

  const writeLines = (text: string, ruled: boolean, savedLines?: string[]) => {
    const curFontPx = overflowMode ? 24 * activeScale : bodyFontPx;
    const curLineH = overflowMode ? 36 * activeScale : bodyLineH;
    activeCtx.font = `${bodyWeight} ${curFontPx}px ${font.family}`;
    const lines = overflowMode
      ? wrapTextLines(activeCtx, text, activeW)
      : getExactOrWrappedLines(activeCtx, text, activeW, savedLines);

    for (const line of lines) {
      if (cursorY + curLineH > activeMaxY) {
        createOverflowSheet();
        activeCtx.font = `${bodyWeight} ${24 * activeScale}px ${font.family}`;
      }
      const lineBoxH = overflowMode ? 36 * activeScale : bodyLineH;
      if (ruled) {
        activeCtx.save();
        activeCtx.strokeStyle = paper.line;
        activeCtx.lineWidth = Math.max(1.2, activeScale * 0.85);
        activeCtx.beginPath();
        activeCtx.moveTo(activeX, cursorY + lineBoxH - activeScale * 0.5);
        activeCtx.lineTo(activeX + activeW, cursorY + lineBoxH - activeScale * 0.5);
        activeCtx.stroke();
        activeCtx.restore();
      }
      if (line) {
        activeCtx.save();
        activeCtx.fillStyle = paper.text;
        activeCtx.textAlign = 'left';
        activeCtx.textBaseline = 'alphabetic';
        activeCtx.fillText(line, activeX, cursorY + lineBoxH * 0.72);
        activeCtx.restore();
      }
      cursorY += lineBoxH;
    }
  };

  if (entry.answer.trim()) {
    writeLines(entry.answer, true, layout.bodyLines);
    cursorY += 20 * activeScale;
  }

  // Flowing Photos — exact alignment, % width, natural aspect ratio, frames & washi tape
  for (let i = 0; i < entry.photos.length; i++) {
    const photo = entry.photos[i];
    if (photo.placement === 'canvas') continue;
    const img = loadedPhotos[i];
    if (!img) continue;
    const pct = Math.max(25, Math.min(100, photo.widthPct ?? 60)) / 100;
    const frame = photo.frame ?? 'clean';
    const captionPx = Math.max(12, layout.bodyFontPx * 0.72) * activeScale;
    const pad = (frame === 'polaroid' ? 10 : frame === 'mat' ? 8 : 0) * activeScale;
    const bottomPad = (frame === 'polaroid' ? 16 : frame === 'mat' ? 8 : 0) * activeScale;
    const captionSpace = photo.caption?.trim() ? captionPx + 10 * activeScale : 0;

    let drawW = activeW * pct - pad * 2;
    let drawH = (drawW * img.naturalHeight) / Math.max(img.naturalWidth, 1);
    const maxPhotoH = PAGE_H - 340;
    if (drawH > maxPhotoH) {
      drawH = maxPhotoH;
      drawW = (drawH * img.naturalWidth) / Math.max(img.naturalHeight, 1);
    }

    const blockH = drawH + pad + bottomPad + captionSpace + 16 * activeScale;
    if (cursorY + blockH > activeMaxY && (overflowMode || cursorY > shell0.innerY + 260)) {
      createOverflowSheet();
    }

    const cardW = drawW + pad * 2;
    const x =
      photo.align === 'left'
        ? activeX
        : photo.align === 'right'
          ? activeX + activeW - cardW
          : activeX + (activeW - cardW) / 2;

    const usedH = await drawPhotoOnCanvas(
      activeCtx,
      photo,
      x,
      cursorY,
      drawW,
      drawH,
      font.family,
      captionPx,
      paper.muted,
      activeScale,
    );
    cursorY += usedH + 20 * activeScale;
  }

  // Extra Continuous Ruled & Blank Sheets
  for (let i = 0; i < (entry.extraSheets ?? []).length; i++) {
    const sheet = entry.extraSheets![i];
    if (!sheet.text.trim()) continue;
    if (cursorY + 120 > activeMaxY) {
      createOverflowSheet();
    } else {
      cursorY += 14 * activeScale;
      activeCtx.save();
      activeCtx.strokeStyle = paper.line;
      activeCtx.lineWidth = Math.max(1.2, activeScale * 0.85);
      activeCtx.beginPath();
      activeCtx.moveTo(activeX, cursorY);
      activeCtx.lineTo(activeX + activeW, cursorY);
      activeCtx.stroke();
      activeCtx.restore();
      cursorY += 20 * activeScale;
    }
    activeCtx.save();
    activeCtx.fillStyle = paper.muted;
    activeCtx.font = `400 ${11 * activeScale}px "DM Sans", sans-serif`;
    activeCtx.textAlign = 'left';
    activeCtx.textBaseline = 'top';
    activeCtx.fillText(
      `${sheet.kind === 'ruled' ? 'Ruled' : 'Blank'} page · ${i + 2}`,
      activeX,
      cursorY,
    );
    activeCtx.restore();
    cursorY += 24 * activeScale;
    writeLines(sheet.text, sheet.kind === 'ruled');
    cursorY += 16 * activeScale;
  }

  // Freely positioned photos dragged anywhere on Sheet 1 (under stickers & drawings, matching live z-order)
  for (let i = 0; i < entry.photos.length; i++) {
    const photo = entry.photos[i];
    if (photo.placement !== 'canvas') continue;
    const img = loadedPhotos[i];
    if (!img) continue;
    const pct = Math.max(18, Math.min(100, photo.widthPct ?? 45)) / 100;
    const frame = photo.frame ?? 'clean';
    const captionPx = Math.max(12, layout.bodyFontPx * 0.72) * fitScale;
    const pad = (frame === 'polaroid' ? 10 : frame === 'mat' ? 8 : 0) * fitScale;
    const cardW = sheetW * pct * fitScale;
    const drawW = Math.max(24, cardW - pad * 2);
    const drawH = (drawW * img.naturalHeight) / Math.max(img.naturalWidth, 1);
    const topInSheet =
      typeof photo.yPx === 'number' && Number.isFinite(photo.yPx)
        ? photo.yPx
        : (photo.y / 100) * rawLayout.sheetH;
    const x = offsetX + (photo.x / 100) * sheetW * fitScale;
    const y = offsetY + topInSheet * fitScale;

    await drawPhotoOnCanvas(
      ctx0,
      photo,
      x,
      y,
      drawW,
      drawH,
      font.family,
      captionPx,
      paper.muted,
      fitScale,
    );
  }

  // Stickers locked inside the EXACT same authored sheet frame on Sheet 1!
  for (const s of entry.stickers) {
    await renderStickerInSheetSpace(
      ctx0,
      s.kind,
      s.x,
      s.y,
      s.yPx,
      s.rotate,
      s.scale,
      offsetX,
      offsetY,
      sheetW,
      rawLayout.sheetH,
      fitScale,
    );
  }

  // Hand-drawn annotation overlay drawn ON TOP of stickers (matching live z-40 > z-30),
  // anchored at (offsetX, offsetY) preserving its exact natural aspect ratio — NEVER stretched!
  if (drawImg && drawImg.naturalWidth > 0 && drawImg.naturalHeight > 0) {
    const dDrawW = sheetW * fitScale;
    const dDrawH = (dDrawW * drawImg.naturalHeight) / drawImg.naturalWidth;
    ctx0.save();
    roundRectPath(ctx0, shell0.innerX, shell0.innerY, shell0.innerW, shell0.innerH, 30);
    ctx0.clip();
    ctx0.imageSmoothingEnabled = true;
    ctx0.imageSmoothingQuality = 'high';
    ctx0.drawImage(drawImg, offsetX, offsetY, dDrawW, dDrawH);
    ctx0.restore();
  }

  return canvases;
}

export async function exportRichScrapbookPdf(options: {
  pages: DecryptedScrapbookPage[];
  coverStyle: PdfCoverStyle;
  coverQuote: { text: string; author: string };
  activeLayoutOverride?: { id: string; layout: ScrapbookLayoutSnapshot } | null;
  filename?: string;
}): Promise<void> {
  const { pages, coverStyle, coverQuote, activeLayoutOverride, filename } = options;
  const sorted = [...pages].sort(
    (a, b) => a.dateIso.localeCompare(b.dateIso) || a.createdAtMs - b.createdAtMs,
  );
  const totalPhotos = sorted.reduce((sum, p) => sum + p.photos.length, 0);

  // Every single page is uniform A4 Portrait matching the Cover Page size 1:1
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true });
  const pdfW = doc.internal.pageSize.getWidth();
  const pdfH = doc.internal.pageSize.getHeight();

  // Page 1: Cover (300-DPI lossless PNG — zero JPEG blur/halos on text)
  const coverCanvas = await renderCoverCanvas(coverStyle, coverQuote, sorted.length, totalPhotos);
  doc.addImage(coverCanvas.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
  coverCanvas.width = 0;
  coverCanvas.height = 0;

  // Entry Pages: Exact SAME A4 Portrait size as Cover, 300-DPI lossless PNG with locked coordinates!
  for (let i = 0; i < sorted.length; i++) {
    const sheetCanvases = await renderEntryToUniformA4Canvases(
      sorted[i],
      i,
      sorted.length,
      activeLayoutOverride,
    );
    for (const sheet of sheetCanvases) {
      doc.addPage('a4', 'portrait');
      doc.addImage(sheet.toDataURL('image/png'), 'PNG', 0, 0, pdfW, pdfH, undefined, 'FAST');
      sheet.width = 0;
      sheet.height = 0;
    }
  }

  doc.save(
    filename || `little-things-kept-close-scrapbook-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
}
