import { BookOpen, Download, RefreshCw } from 'lucide-react';
import { BrandLogo } from '@/src/components/BrandLogo';

export interface CoverQuote {
  text: string;
  author: string;
}

export interface CoverPalette {
  id: string;
  label: string;
  bg: string;
  spine: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  buttonBg: string;
  buttonText: string;
  isDark?: boolean;
}

export const COVER_PALETTES: CoverPalette[] = [
  {
    id: 'linen',
    label: 'Warm Linen',
    bg: '#f7f2e8',
    spine: '#e6dccb',
    text: '#26211c',
    muted: '#6e6357',
    accent: '#a98439',
    border: 'rgba(169, 132, 57, 0.34)',
    buttonBg: '#26211c',
    buttonText: '#faf6ef',
  },
  {
    id: 'oat',
    label: 'Oat',
    bg: '#ebe1d0',
    spine: '#d8c9b2',
    text: '#2a2219',
    muted: '#6b5c4b',
    accent: '#987231',
    border: 'rgba(122, 92, 46, 0.30)',
    buttonBg: '#2a2219',
    buttonText: '#fbf7f0',
  },
  {
    id: 'sage',
    label: 'Soft Sage',
    bg: '#dfe6db',
    spine: '#c8d3c2',
    text: '#242e23',
    muted: '#536150',
    accent: '#596e55',
    border: 'rgba(89, 110, 85, 0.32)',
    buttonBg: '#2e3c2c',
    buttonText: '#f6f8f4',
  },
  {
    id: 'lavender',
    label: 'Dusty Lavender',
    bg: '#e5e0ec',
    spine: '#d0c8dc',
    text: '#292233',
    muted: '#5e536e',
    accent: '#715d8f',
    border: 'rgba(113, 93, 143, 0.30)',
    buttonBg: '#322940',
    buttonText: '#f8f5fc',
  },
  {
    id: 'forest',
    label: 'Deep Forest',
    bg: '#243228',
    spine: '#18221b',
    text: '#f5efe2',
    muted: '#b9c2b6',
    accent: '#dfc17e',
    border: 'rgba(223, 193, 126, 0.36)',
    buttonBg: '#dfc17e',
    buttonText: '#1c261f',
    isDark: true,
  },
  {
    id: 'charcoal',
    label: 'Charcoal Cloth',
    bg: '#221f1d',
    spine: '#161412',
    text: '#f4ede2',
    muted: '#b4aba0',
    accent: '#e2c278',
    border: 'rgba(226, 194, 120, 0.34)',
    buttonBg: '#e2c278',
    buttonText: '#191614',
    isDark: true,
  },
];

export const SCRAPBOOK_COVER_QUOTES: CoverQuote[] = [
  {
    text: 'For the quiet days worth keeping, and the person I am becoming.',
    author: 'Little Things, Kept Close',
  },
  {
    text: 'We do not remember days, we remember moments.',
    author: 'Cesare Pavese',
  },
  {
    text: 'Enjoy the little things, for one day you may look back and realize they were the big things.',
    author: 'Robert Brault',
  },
  {
    text: 'Keep some room in your heart for the unimaginable.',
    author: 'Mary Oliver',
  },
  {
    text: 'Not everything that matters is loud. Some things are simply lived softly and kept.',
    author: 'A keepsake note',
  },
];

export interface ScrapbookCoverConfig {
  paletteId: string;
  title: string;
  quoteIndex: number;
  showFrame: boolean;
}

export const DEFAULT_COVER_CONFIG: ScrapbookCoverConfig = {
  paletteId: 'linen',
  title: 'My Scrapbook',
  quoteIndex: 0,
  showFrame: true,
};

export const COVER_STORAGE_KEY = 'ltk-scrapbook-cover-config';

export function loadCoverConfig(): ScrapbookCoverConfig {
  try {
    const raw = window.localStorage.getItem(COVER_STORAGE_KEY);
    if (!raw) return DEFAULT_COVER_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ScrapbookCoverConfig>;
    return {
      paletteId:
        typeof parsed.paletteId === 'string' &&
        COVER_PALETTES.some((p) => p.id === parsed.paletteId)
          ? parsed.paletteId
          : DEFAULT_COVER_CONFIG.paletteId,
      title: typeof parsed.title === 'string' ? parsed.title : DEFAULT_COVER_CONFIG.title,
      quoteIndex:
        typeof parsed.quoteIndex === 'number' && Number.isFinite(parsed.quoteIndex)
          ? Math.max(0, parsed.quoteIndex) % SCRAPBOOK_COVER_QUOTES.length
          : 0,
      showFrame: typeof parsed.showFrame === 'boolean' ? parsed.showFrame : true,
    };
  } catch {
    return DEFAULT_COVER_CONFIG;
  }
}

export function saveCoverConfig(config: ScrapbookCoverConfig): void {
  try {
    window.localStorage.setItem(COVER_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage limits
  }
}

interface ScrapbookCoverCardProps {
  pageCount: number;
  photoCount: number;
  config: ScrapbookCoverConfig;
  subtitle?: string;
  exportingPdf: boolean;
  onConfigChange: (patch: Partial<ScrapbookCoverConfig>) => void;
  onOpenBook: () => void;
  onDownloadPdf: () => void;
  onBackToShelf?: () => void;
}

export function ScrapbookCoverCard({
  pageCount,
  photoCount,
  config,
  subtitle,
  exportingPdf,
  onConfigChange,
  onOpenBook,
  onDownloadPdf,
  onBackToShelf,
}: ScrapbookCoverCardProps) {
  const palette =
    COVER_PALETTES.find((p) => p.id === config.paletteId) ?? COVER_PALETTES[0];
  const quote =
    SCRAPBOOK_COVER_QUOTES[config.quoteIndex % SCRAPBOOK_COVER_QUOTES.length];

  return (
    <div className="mx-auto max-w-[520px] space-y-6 py-2">
      {/* Ultra-minimal tactile clothbound hardcover book */}
      <div
        className="relative rounded-r-[22px] rounded-l-[8px] overflow-hidden shadow-[0_28px_64px_rgba(38,33,28,0.18),-5px_10px_22px_rgba(38,33,28,0.10)] aspect-[3/4] flex flex-col justify-between transition-colors duration-300"
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          border: `1px solid ${palette.border}`,
        }}
      >
        {/* Subtle bookcloth spine band & crease */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-7 sm:w-8 pointer-events-none"
          style={{
            background: `linear-gradient(to right, ${palette.spine} 0%, ${palette.spine} 68%, rgba(0,0,0,0.08) 76%, rgba(255,255,255,0.12) 84%, transparent 100%)`,
          }}
        />

        {/* Whisper-light linen weave texture (pure CSS, zero visual clutter) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-[0.035]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, currentColor 0px, currentColor 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, currentColor 0px, currentColor 1px, transparent 1px, transparent 4px)',
          }}
        />

        {/* Optional delicate foil-stamped border */}
        {config.showFrame && (
          <div
            aria-hidden="true"
            className="absolute inset-6 sm:inset-8 left-11 sm:left-12 rounded-[6px] pointer-events-none transition-opacity"
            style={{ border: `1px solid ${palette.border}` }}
          />
        )}

        {/* Top Emblem & Year Stamp */}
        <div className="relative z-10 pt-8 sm:pt-14 pl-5 flex flex-col items-center gap-2 sm:gap-2.5 text-center">
          <BrandLogo className="w-9 h-9 sm:w-10 sm:h-10" />
          <span
            className="text-[9px] sm:text-[10px] uppercase tracking-[0.22em] sm:tracking-[0.26em] px-4"
            style={{ color: palette.accent }}
          >
            {subtitle ? `${subtitle} · 2027` : 'Little Things, Kept Close · 2027'}
          </span>
        </div>

        {/* Center Editable Title & Serene Quote */}
        <div className="relative z-10 px-9 sm:px-16 pl-12 sm:pl-20 text-center space-y-4 sm:space-y-6 my-auto">
          <div className="space-y-2.5 sm:space-y-3">
            <input
              type="text"
              value={config.title}
              maxLength={40}
              aria-label="Scrapbook cover title"
              placeholder="My Scrapbook"
              onChange={(e) => onConfigChange({ title: e.target.value })}
              className="w-full bg-transparent text-center font-serif text-3xl sm:text-[2.75rem] leading-[1.1] font-normal focus:outline-none placeholder:opacity-45"
              style={{ color: palette.text }}
            />
            <div
              aria-hidden="true"
              className="w-10 h-px mx-auto opacity-70"
              style={{ backgroundColor: palette.accent }}
            />
          </div>

          <figure className="space-y-1.5 sm:space-y-2">
            <blockquote
              className="font-serif italic text-base sm:text-[1.28rem] leading-relaxed"
              style={{ color: palette.text, opacity: 0.92 }}
            >
              “{quote.text}”
            </blockquote>
            <figcaption
              className="text-[11px] tracking-wide"
              style={{ color: palette.muted }}
            >
              — {quote.author}
            </figcaption>
          </figure>
        </div>

        {/* Bottom Quiet Stats & Open / PDF Buttons */}
        <div className="relative z-10 pb-7 sm:pb-12 pl-5 px-6 sm:px-8 flex flex-col items-center gap-3 sm:gap-3.5 text-center">
          <p className="text-xs tabular-nums" style={{ color: palette.muted }}>
            {pageCount} {pageCount === 1 ? 'page' : 'pages'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenBook}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs sm:text-sm font-medium rounded-full hover:opacity-90 transition-opacity cursor-pointer"
              style={{ backgroundColor: palette.buttonBg, color: palette.buttonText }}
            >
              <BookOpen className="w-4 h-4" />
              {pageCount > 0 ? 'Open my book' : 'Write first page'}
            </button>
            <button
              type="button"
              disabled={exportingPdf}
              onClick={onDownloadPdf}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-full transition-opacity hover:opacity-80 disabled:opacity-50 cursor-pointer"
              style={{
                border: `1px solid ${palette.border}`,
                color: palette.text,
              }}
            >
              <Download className="w-3.5 h-3.5" />
              {exportingPdf ? 'Creating…' : 'PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Minimal customization bar tucked cleanly underneath the book */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl stationery-card border border-[#26211c]/8 dark:border-[#f1ebe1]/10">
        <div className="flex items-center gap-2" role="group" aria-label="Cover color">
          {COVER_PALETTES.map((p) => {
            const active = p.id === config.paletteId;
            return (
              <button
                key={p.id}
                type="button"
                title={p.label}
                aria-label={`${p.label} cover`}
                onClick={() => onConfigChange({ paletteId: p.id })}
                className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                  active
                    ? 'scale-115 ring-2 ring-[#b0893b]/55 ring-offset-2 ring-offset-[#fdfbf7] dark:ring-offset-[#211d19] border-[#26211c]/30'
                    : 'border-[#26211c]/20 dark:border-white/25 hover:scale-105'
                }`}
                style={{ backgroundColor: p.bg }}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onConfigChange({ showFrame: !config.showFrame })}
            className="px-3 py-1 rounded-full border border-[#26211c]/12 dark:border-[#f1ebe1]/14 text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
          >
            {config.showFrame ? 'Border: On' : 'Border: Off'}
          </button>
          <button
            type="button"
            onClick={() =>
              onConfigChange({
                quoteIndex: (config.quoteIndex + 1) % SCRAPBOOK_COVER_QUOTES.length,
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-[#26211c]/12 dark:border-[#f1ebe1]/14 text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            Quote
          </button>
          {onBackToShelf && (
            <button
              type="button"
              onClick={onBackToShelf}
              className="px-3 py-1 rounded-full border border-[#b0893b]/32 dark:border-[#e7c97e]/28 text-[#7d5e21] dark:text-[#e7c97e] hover:bg-[#faf2de]/70 dark:hover:bg-[#b0893b]/15 transition-colors cursor-pointer"
            >
              All journals
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
