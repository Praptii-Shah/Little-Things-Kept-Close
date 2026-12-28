import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Sparkles, Trash2, Undo2 } from 'lucide-react';
import { ALL_PRESET_FIRSTS_COUNT, FIRSTS_CHAPTERS, type FirstsChapter } from '@/src/data/firsts';
import { playGlassChime, unlockAudio } from '@/src/lib/sound';
import type { CustomFirstItem, FirstsChecklistState } from '@/src/types';

interface MyFirstsPageProps {
  checklist: FirstsChecklistState;
  year: number;
  onChange: (next: FirstsChecklistState) => Promise<void>;
}

type FirstsTab = 'all' | 'lived';

const CHIP_ACCENTS: Record<FirstsChapter['accent'], string> = {
  gold: 'bg-[#faf1d8] dark:bg-[#b0893b]/22 text-[#6f521a] dark:text-[#ecd28d] border-[#c8a24e]/55',
  sage: 'bg-[#e7efe4] dark:bg-[#6c7f67]/24 text-[#3d5238] dark:text-[#bdd1b7] border-[#789172]/55',
  lavender:
    'bg-[#eee9f6] dark:bg-[#74648f]/24 text-[#52426d] dark:text-[#d6c9ea] border-[#8b79ab]/55',
  rose: 'bg-[#f6e8ea] dark:bg-[#ba7c84]/24 text-[#734047] dark:text-[#ebbcc2] border-[#ba7c84]/55',
};

const DOT_ACCENTS: Record<FirstsChapter['accent'], string> = {
  gold: 'bg-[#cfa244]',
  sage: 'bg-[#6c7f67]',
  lavender: 'bg-[#8b79ab]',
  rose: 'bg-[#ba7c84]',
};

function formatDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatShortDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function MyFirstsPage({ checklist, year, onChange }: MyFirstsPageProps) {
  const [tab, setTab] = useState<FirstsTab>('all');
  const [customText, setCustomText] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [addingCustom, setAddingCustom] = useState(false);

  const livedMoments = useMemo(() => {
    const entries: Array<{
      id: string;
      label: string;
      dateIso: string;
      chapterTitle: string;
      accent: FirstsChapter['accent'];
      isCustom: boolean;
    }> = [];

    for (const chapter of FIRSTS_CHAPTERS) {
      for (const item of chapter.items) {
        const dateIso = checklist.checkedDates[item.id];
        if (dateIso) {
          entries.push({
            id: item.id,
            label: item.label,
            dateIso,
            chapterTitle: chapter.title,
            accent: chapter.accent,
            isCustom: false,
          });
        }
      }
    }

    for (const item of checklist.customItems) {
      if (item.checkedAtIso) {
        entries.push({
          id: item.id,
          label: item.label,
          dateIso: item.checkedAtIso,
          chapterTitle: 'Your own first',
          accent: 'sage',
          isCustom: true,
        });
      }
    }

    return entries.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  }, [checklist]);

  const totalCount = ALL_PRESET_FIRSTS_COUNT + checklist.customItems.length;

  const togglePreset = async (id: string) => {
    setSavingId(id);
    const nextDates = { ...checklist.checkedDates };
    const marking = !nextDates[id];
    if (marking) {
      nextDates[id] = todayIso();
      unlockAudio();
      playGlassChime('gratitude');
    } else {
      delete nextDates[id];
    }
    try {
      await onChange({ ...checklist, checkedDates: nextDates });
    } finally {
      setSavingId(null);
    }
  };

  const toggleCustom = async (item: CustomFirstItem) => {
    setSavingId(item.id);
    const marking = !item.checkedAtIso;
    if (marking) {
      unlockAudio();
      playGlassChime('gratitude');
    }
    const nextItems = checklist.customItems.map((c) =>
      c.id === item.id ? { ...c, checkedAtIso: marking ? todayIso() : undefined } : c,
    );
    try {
      await onChange({ ...checklist, customItems: nextItems });
    } finally {
      setSavingId(null);
    }
  };

  const handleAddCustom = async (e: FormEvent) => {
    e.preventDefault();
    const label = customText.trim();
    if (!label || addingCustom) return;
    setAddingCustom(true);
    const newItem: CustomFirstItem = {
      id: `custom-${Date.now()}`,
      label,
      checkedAtIso: todayIso(),
    };
    try {
      await onChange({
        ...checklist,
        customItems: [newItem, ...checklist.customItems],
      });
      unlockAudio();
      playGlassChime('gratitude');
      setCustomText('');
    } finally {
      setAddingCustom(false);
    }
  };

  const removeCustom = async (id: string) => {
    setSavingId(id);
    try {
      await onChange({
        ...checklist,
        customItems: checklist.customItems.filter((c) => c.id !== id),
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-4 space-y-10">
      {/* Calm intro + clean view switcher to see all moments vs ONLY lived firsts */}
      <section className="text-center space-y-5">
        <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195] max-w-lg mx-auto">
          Tap any moment you experienced for the first time in {year}. It softly lights up and is
          gathered into your <strong className="font-medium text-[#26211c] dark:text-[#f1ebe1]">Lived</strong> collection.
        </p>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#26211c]/6 dark:bg-[#f1ebe1]/10">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-4 py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer ${
              tab === 'all'
                ? 'bg-[#fdfbf7] dark:bg-[#2b2621] text-[#26211c] dark:text-[#f1ebe1] shadow-sm'
                : 'text-[#655d54] dark:text-[#aba195]'
            }`}
          >
            All moments ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('lived')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer ${
              tab === 'lived'
                ? 'bg-[#fdfbf7] dark:bg-[#2b2621] text-[#26211c] dark:text-[#f1ebe1] shadow-sm'
                : 'text-[#655d54] dark:text-[#aba195]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            Lived ({livedMoments.length})
          </button>
        </div>
      </section>

      {/* Quiet single-line input to add your own first */}
      <form onSubmit={handleAddCustom} className="flex flex-col sm:flex-row gap-2.5 max-w-xl mx-auto">
        <input
          type="text"
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          maxLength={140}
          placeholder="Add a first of your own…"
          aria-label="Add your own first"
          className="flex-1 rounded-full px-5 py-2.5 text-sm bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
        />
        <button
          type="submit"
          disabled={!customText.trim() || addingCustom}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>

      {tab === 'lived' ? (
        /* Serene keepsake list showing ONLY the firsts actually experienced */
        livedMoments.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <p className="font-serif italic text-2xl text-[#655d54] dark:text-[#aba195]">
              Your lived firsts will gather here quietly.
            </p>
            <button
              type="button"
              onClick={() => setTab('all')}
              className="text-xs text-[#9e7830] dark:text-[#e7c97e] underline underline-offset-4 cursor-pointer"
            >
              Browse moments to tap
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#26211c]/8 dark:divide-[#f1ebe1]/8 border-t border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8">
            {livedMoments.map((entry) => (
              <li
                key={entry.id}
                className="py-4 flex items-center justify-between gap-4 group"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`mt-2 w-2 h-2 rounded-full shrink-0 ${DOT_ACCENTS[entry.accent]}`}
                  />
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-serif text-xl sm:text-[1.35rem] leading-snug text-[#26211c] dark:text-[#f1ebe1]">
                      {entry.label}
                    </p>
                    <p className="text-[11px] text-[#655d54] dark:text-[#aba195]">
                      {entry.chapterTitle} · {formatDate(entry.dateIso)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button
                    type="button"
                    disabled={savingId === entry.id}
                    onClick={() => {
                      if (entry.isCustom) {
                        const found = checklist.customItems.find((c) => c.id === entry.id);
                        if (found) void toggleCustom(found);
                      } else {
                        void togglePreset(entry.id);
                      }
                    }}
                    title="Unmark"
                    className="p-1.5 rounded-full text-[#655d54] hover:text-[#26211c] dark:text-[#aba195] dark:hover:text-[#f1ebe1] cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  {entry.isCustom && (
                    <button
                      type="button"
                      disabled={savingId === entry.id}
                      onClick={() => void removeCustom(entry.id)}
                      title="Delete custom first"
                      className="p-1.5 rounded-full text-[#655d54] hover:text-[#9c3d32] dark:text-[#aba195] dark:hover:text-[#f0a599] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        /* Ultra-minimal tappable moments grouped openly by chapter — zero checkboxes! */
        <div className="space-y-12">
          {checklist.customItems.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-serif text-2xl font-normal text-[#26211c] dark:text-[#f1ebe1] border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8 pb-2">
                Your own firsts
              </h2>
              <div className="flex flex-wrap gap-2.5">
                {checklist.customItems.map((item) => {
                  const lived = Boolean(item.checkedAtIso);
                  return (
                    <div key={item.id} className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => void toggleCustom(item)}
                        className={`px-4 py-2 rounded-full text-xs sm:text-sm border transition-all cursor-pointer inline-flex items-center gap-2 ${
                          lived
                            ? CHIP_ACCENTS.sage
                            : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#5c544b] dark:text-[#cfc6b9] hover:border-[#26211c]/28'
                        }`}
                      >
                        {lived && <span className="w-1.5 h-1.5 rounded-full bg-[#6c7f67]" />}
                        <span>{item.label}</span>
                        {lived && item.checkedAtIso && (
                          <span className="text-[10px] opacity-70 tabular-nums">
                            {formatShortDate(item.checkedAtIso)}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.label}`}
                        disabled={savingId === item.id}
                        onClick={() => void removeCustom(item.id)}
                        className="p-1 text-[#7a6f64] hover:text-[#9c3d32] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {FIRSTS_CHAPTERS.map((chapter) => (
            <section key={chapter.id} className="space-y-4">
              <div className="flex items-baseline justify-between gap-2 border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8 pb-2">
                <h2 className="font-serif text-2xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
                  {chapter.title}
                </h2>
                <span className="text-[11px] text-[#7a6f64] dark:text-[#9c9286]">
                  {chapter.items.filter((i) => Boolean(checklist.checkedDates[i.id])).length} /{' '}
                  {chapter.items.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {chapter.items.map((item) => {
                  const dateIso = checklist.checkedDates[item.id];
                  const lived = Boolean(dateIso);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => void togglePreset(item.id)}
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm border transition-all duration-200 cursor-pointer inline-flex items-center gap-2 text-left ${
                        lived
                          ? CHIP_ACCENTS[chapter.accent]
                          : 'bg-transparent border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#5c544b] dark:text-[#cfc6b9] hover:border-[#26211c]/30 dark:hover:border-[#f1ebe1]/30'
                      }`}
                    >
                      {lived && (
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_ACCENTS[chapter.accent]}`}
                        />
                      )}
                      <span>{item.label}</span>
                      {lived && dateIso && (
                        <span className="text-[10px] opacity-70 tabular-nums shrink-0">
                          {formatShortDate(dateIso)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
