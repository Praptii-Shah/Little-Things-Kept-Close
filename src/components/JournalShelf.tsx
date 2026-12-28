import { useState, type FormEvent } from 'react';
import { BookOpen, Plus, Trash2, X } from 'lucide-react';
import { BrandLogo } from '@/src/components/BrandLogo';
import { COVER_PALETTES, SCRAPBOOK_COVER_QUOTES } from '@/src/components/ScrapbookCoverCard';
import type { JournalBook } from '@/src/types';

interface JournalShelfProps {
  journals: JournalBook[];
  activeJournalId: string;
  pageCounts: Record<string, number>;
  onSelectJournal: (journalId: string) => void;
  onCreateJournal: (journal: JournalBook) => Promise<void>;
  onDeleteJournal: (journalId: string) => Promise<void>;
  initialCreating?: boolean;
}

const SUGGESTED_LABELS = ['Poetry', 'Daily Notes', 'Travel', 'Gratitude', 'Letters'];

export function JournalShelf({
  journals,
  activeJournalId,
  pageCounts,
  onSelectJournal,
  onCreateJournal,
  onDeleteJournal,
  initialCreating = false,
}: JournalShelfProps) {
  const [creating, setCreating] = useState(initialCreating);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [paletteId, setPaletteId] = useState<string>('lavender');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle || busy) return;
    setBusy(true);
    try {
      const next: JournalBook = {
        id: `j-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        subtitle: subtitle.trim() || undefined,
        paletteId,
        quoteIndex: journals.length % SCRAPBOOK_COVER_QUOTES.length,
        showFrame: true,
        createdAtMs: Date.now(),
      };
      await onCreateJournal(next);
      setTitle('');
      setSubtitle('');
      setCreating(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs text-[#655d54] dark:text-[#aba195]">
            Your private library · {journals.length}{' '}
            {journals.length === 1 ? 'journal' : 'journals'}
          </p>
          <p className="text-sm text-[#4b443d] dark:text-[#d5cdc1]">
            Keep separate books for poetry, daily pages, travel notes, or anything else—each with its own cover and endless pages.
          </p>
        </div>

        {!creating && (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New journal
          </button>
        )}
      </div>

      {/* Inline New Journal Creator */}
      {creating && (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-3xl p-5 sm:p-6 stationery-card border border-[#b0893b]/28 dark:border-[#e7c97e]/24 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
              Create a new journal
            </h2>
            <button
              type="button"
              onClick={() => {
                setCreating(false);
                setTitle('');
                setSubtitle('');
              }}
              aria-label="Cancel creating journal"
              className="p-1.5 rounded-full text-[#655d54] dark:text-[#aba195] hover:bg-[#26211c]/8 dark:hover:bg-[#f1ebe1]/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="new-journal-title"
                className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]"
              >
                Journal title
              </label>
              <input
                id="new-journal-title"
                type="text"
                required
                autoFocus
                maxLength={40}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Poems in the Rain"
                className="w-full rounded-xl px-4 py-2.5 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="new-journal-subtitle"
                className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]"
              >
                Collection label (optional)
              </label>
              <input
                id="new-journal-subtitle"
                type="text"
                maxLength={28}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Poetry, Travel, Late Nights"
                className="w-full rounded-xl px-4 py-2.5 text-sm bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SUGGESTED_LABELS.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setSubtitle(label);
                  if (!title.trim()) setTitle(label === 'Poetry' ? 'My Poetry' : `${label} Journal`);
                }}
                className="px-3 py-1 text-[11px] rounded-full border border-[#26211c]/12 dark:border-[#f1ebe1]/14 text-[#655d54] dark:text-[#aba195] hover:border-[#b0893b]/50 hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2.5">
              <span className="text-xs text-[#655d54] dark:text-[#aba195]">Cover color</span>
              <div className="flex items-center gap-2">
                {COVER_PALETTES.map((p) => {
                  const active = p.id === paletteId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      title={p.label}
                      aria-label={`${p.label} cover`}
                      onClick={() => setPaletteId(p.id)}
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
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="px-4 py-2 text-xs text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !title.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {busy ? 'Creating…' : 'Create & open cover'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tactile Hardcover Bookshelf Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {journals.map((journal) => {
          const palette =
            COVER_PALETTES.find((p) => p.id === journal.paletteId) ?? COVER_PALETTES[0];
          const count = pageCounts[journal.id] ?? 0;
          const isCurrent = journal.id === activeJournalId;
          const canDelete = journal.id !== 'default';
          const isConfirming = confirmDeleteId === journal.id;

          return (
            <div key={journal.id} className="group relative flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onSelectJournal(journal.id)}
                className={`relative w-full aspect-[3/4] rounded-r-[16px] rounded-l-[6px] overflow-hidden text-center flex flex-col justify-between p-4 pl-6 sm:p-5 sm:pl-7 transition-all duration-300 hover:-translate-y-1 active:scale-[0.99] cursor-pointer shadow-[0_14px_30px_rgba(38,33,28,0.14),-3px_6px_14px_rgba(38,33,28,0.08)] ${
                  isCurrent ? 'ring-2 ring-[#b0893b]/70 ring-offset-2 ring-offset-[#faf6ef] dark:ring-offset-[#161311]' : ''
                }`}
                style={{
                  backgroundColor: palette.bg,
                  color: palette.text,
                  border: `1px solid ${palette.border}`,
                }}
              >
                {/* Mini clothbound spine */}
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-4 sm:w-5 pointer-events-none"
                  style={{
                    background: `linear-gradient(to right, ${palette.spine} 0%, ${palette.spine} 68%, rgba(0,0,0,0.09) 78%, rgba(255,255,255,0.12) 86%, transparent 100%)`,
                  }}
                />
                {/* Optional foil border */}
                {journal.showFrame && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-3 left-6 sm:inset-3.5 sm:left-7 rounded-[4px] pointer-events-none"
                    style={{ border: `1px solid ${palette.border}` }}
                  />
                )}

                <div className="relative z-10 flex flex-col items-center gap-1 pt-2">
                  <BrandLogo className="w-6 h-6 opacity-90" />
                  {journal.subtitle && (
                    <span
                      className="text-[9px] uppercase tracking-[0.2em] line-clamp-1"
                      style={{ color: palette.accent }}
                    >
                      {journal.subtitle}
                    </span>
                  )}
                </div>

                <div className="relative z-10 my-auto space-y-2 px-1">
                  <h3
                    className="font-serif text-lg sm:text-xl leading-snug font-normal line-clamp-3 break-words"
                    style={{ color: palette.text }}
                  >
                    {journal.title || 'Untitled Journal'}
                  </h3>
                  <div
                    aria-hidden="true"
                    className="w-6 h-px mx-auto opacity-65"
                    style={{ backgroundColor: palette.accent }}
                  />
                </div>

                <div className="relative z-10 pb-1">
                  <span className="text-[11px] tabular-nums" style={{ color: palette.muted }}>
                    {count === 0 ? 'Empty journal' : `${count} ${count === 1 ? 'page' : 'pages'}`}
                  </span>
                </div>
              </button>

              {canDelete && (
                <div className="flex items-center justify-center min-h-[24px]">
                  {isConfirming ? (
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          void onDeleteJournal(journal.id);
                        }}
                        className="text-[#9c3d32] dark:text-[#f0a599] font-medium hover:underline cursor-pointer"
                      >
                        Delete{count > 0 ? ` (${count}p)` : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[#655d54] dark:text-[#aba195] hover:underline cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(journal.id)}
                      aria-label={`Delete ${journal.title}`}
                      className="inline-flex items-center gap-1 text-[11px] text-[#7a6f64] dark:text-[#9c9286] hover:text-[#9c3d32] dark:hover:text-[#f0a599] opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Serene "+ New Journal" placeholder slot */}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="w-full aspect-[3/4] rounded-r-[16px] rounded-l-[6px] border border-dashed border-[#b0893b]/42 dark:border-[#e7c97e]/34 bg-[#faf5ea]/60 dark:bg-[#211d19]/50 hover:bg-[#faf2de]/80 dark:hover:bg-[#b0893b]/12 hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center gap-3 p-5 text-center cursor-pointer"
        >
          <span className="w-10 h-10 rounded-full flex items-center justify-center bg-[#b0893b]/14 dark:bg-[#e7c97e]/14 text-[#8c6925] dark:text-[#e7c97e]">
            <Plus className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <span className="block font-serif text-lg text-[#26211c] dark:text-[#f1ebe1]">
              New journal
            </span>
            <span className="block text-[11px] leading-snug text-[#655d54] dark:text-[#aba195]">
              Start a separate book for poetry, notes, or memories
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
