import { useState, type FormEvent } from 'react';
import { Calendar, Lock, MailOpen, Plus, Trash2 } from 'lucide-react';
import { playGlassChime, unlockAudio } from '@/src/lib/sound';
import type { SealedFutureLetter } from '@/src/types';

interface FutureLetterCardProps {
  letters: SealedFutureLetter[];
  defaultUnlockYear?: number;
  onAddLetter: (letter: SealedFutureLetter) => Promise<void>;
  onDeleteLetter?: (letter: SealedFutureLetter) => Promise<void>;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDate(iso: string): string {
  const clean = iso.slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return clean;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function daysUntil(unlockIso: string): number {
  const [y, m, d] = unlockIso.slice(0, 10).split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  const now = new Date();
  const diff = target.getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function buildGoogleCalendarUrl(letter: SealedFutureLetter): string {
  const clean = letter.unlockDateIso.slice(0, 10).replace(/-/g, '');
  if (!/^\d{8}$/.test(clean)) return 'https://calendar.google.com/calendar/render';
  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const timeZone =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '';
  const title = 'Open your Letter to Future Me';
  const details = appUrl
    ? `Your wax-sealed letter is ready to open today. Visit Little Things, Kept Close:\n${appUrl}`
    : 'Your wax-sealed letter is ready to open today in Little Things, Kept Close.';

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${clean}T090000/${clean}T091500`,
    details,
  });
  if (timeZone) {
    params.set('ctz', timeZone);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function FutureLetterCard({
  letters,
  defaultUnlockYear = 2027,
  onAddLetter,
  onDeleteLetter,
}: FutureLetterCardProps) {
  const today = getTodayIso();
  const [showComposer, setShowComposer] = useState(letters.length === 0);
  const [salutation, setSalutation] = useState('Dear future me,');
  const [body, setBody] = useState('');
  const [unlockDateIso, setUnlockDateIso] = useState(`${defaultUnlockYear}-12-01`);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const presets = [
    { label: 'Next month', value: addDaysIso(30) },
    { label: 'In 6 months', value: addDaysIso(180) },
    { label: `December ${defaultUnlockYear}`, value: `${defaultUnlockYear}-12-01` },
    { label: '1 year from now', value: addDaysIso(365) },
  ];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!body.trim()) {
      setError('Write a few honest lines before sealing your envelope.');
      return;
    }
    if (!unlockDateIso) {
      setError('Choose a date when you would like to open this letter.');
      return;
    }
    setSaving(true);
    unlockAudio();
    try {
      await onAddLetter({
        id: `ltr-${Date.now()}`,
        salutation: salutation.trim() || 'Dear future me,',
        body: body.trim(),
        sealedAtIso: new Date().toISOString(),
        unlockDateIso,
      });
      playGlassChime('reflection');
      setBody('');
      setSalutation('Dear future me,');
      setShowComposer(false);
    } catch {
      setError('Unable to seal your letter right now. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-left">
      {/* Existing sealed / ready-to-open envelopes */}
      {letters.length > 0 && (
        <div className="space-y-4">
          {letters.map((letter, idx) => {
            const key = letter.id || `${letter.sealedAtIso}-${idx}`;
            const isReady = today >= letter.unlockDateIso;
            const remainingDays = daysUntil(letter.unlockDateIso);
            const isOpen = isReady && openedId === key;

            if (isOpen) {
              return (
                <article
                  key={key}
                  className="rounded-3xl p-8 sm:p-10 bg-[#fffcf5] dark:bg-[#231f1a] border border-[#b0893b]/28 dark:border-[#e7c97e]/24 shadow-[0_18px_48px_rgba(38,33,28,0.08)] space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
                    <span className="inline-flex items-center gap-1.5 text-[#9e7830] dark:text-[#e7c97e] font-medium">
                      <MailOpen className="w-3.5 h-3.5" />
                      Opened · Written {formatDate(letter.sealedAtIso)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpenedId(null)}
                      className="underline underline-offset-4 cursor-pointer"
                    >
                      Fold back
                    </button>
                  </div>
                  <h3 className="font-serif italic text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                    {letter.salutation}
                  </h3>
                  <p className="font-serif text-xl leading-[1.75] text-[#26211c]/92 dark:text-[#f1ebe1]/92 whitespace-pre-wrap">
                    {letter.body}
                  </p>
                </article>
              );
            }

            return (
              <div
                key={key}
                className="relative rounded-3xl p-7 sm:p-8 bg-gradient-to-b from-[#faf4e8] to-[#f2e8d7] dark:from-[#26211c] dark:to-[#1d1815] border border-[#b0893b]/26 dark:border-[#e7c97e]/22 shadow-[0_14px_34px_rgba(38,33,28,0.07)] overflow-hidden text-center space-y-3"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 96"
                  preserveAspectRatio="none"
                  className="w-full h-20 absolute inset-x-0 top-0 pointer-events-none opacity-40"
                >
                  <path
                    d="M0,0 L200,82 L400,0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    className="text-[#b0893b]/40 dark:text-[#e7c97e]/30"
                  />
                </svg>

                <div
                  className={`relative z-10 mx-auto w-12 h-12 rounded-full flex items-center justify-center shadow-md border border-[#d6988e]/30 ${
                    isReady
                      ? 'bg-gradient-to-br from-[#6c7f67] to-[#4c5e47]'
                      : 'bg-gradient-to-br from-[#9e4742] via-[#7f3430] to-[#5f2220]'
                  }`}
                >
                  {isReady ? (
                    <MailOpen className="w-5 h-5 text-[#f6f4ef]" />
                  ) : (
                    <Lock className="w-4 h-4 text-[#f7e5dc]" />
                  )}
                </div>

                <div className="relative z-10 space-y-1">
                  <h3 className="font-serif italic text-2xl sm:text-3xl text-[#26211c] dark:text-[#f1ebe1]">
                    {letter.salutation}
                  </h3>
                  <p className="text-xs text-[#655d54] dark:text-[#aba195] tabular-nums">
                    Sealed {formatDate(letter.sealedAtIso)} ·{' '}
                    {isReady
                      ? 'Ready to open'
                      : `Opens ${formatDate(letter.unlockDateIso)} (${remainingDays} ${remainingDays === 1 ? 'day' : 'days'})`}
                  </p>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 pt-1">
                  {isReady && (
                    <button
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        playGlassChime('gratitude');
                        setOpenedId(key);
                      }}
                      className="px-5 py-2 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] cursor-pointer"
                    >
                      Break seal & read
                    </button>
                  )}

                  {!isReady && (
                    <a
                      href={buildGoogleCalendarUrl(letter)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[11px] font-medium rounded-full border border-[#b0893b]/40 bg-[#fffaf0]/70 dark:bg-[#b0893b]/15 text-[#6e5118] dark:text-[#e7c97e] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <Calendar className="w-3 h-3" />
                      Add to Google Calendar
                    </a>
                  )}

                  {onDeleteLetter && confirmDeleteId !== key && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(key)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#7a6f64] hover:text-[#9c3d32] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Remove
                    </button>
                  )}

                  {onDeleteLetter && confirmDeleteId === key && (
                    <div className="inline-flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteLetter(letter);
                          setConfirmDeleteId(null);
                        }}
                        className="text-[#9c3d32] font-medium hover:underline cursor-pointer"
                      >
                        Remove envelope
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[#655d54] cursor-pointer"
                      >
                        Keep
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Toggle to write another letter */}
      {!showComposer ? (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setShowComposer(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-full border border-[#b0893b]/40 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#faf2de] dark:hover:bg-[#b0893b]/15 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Write another letter to future me
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl p-7 sm:p-9 stationery-card border border-[#b0893b]/22 dark:border-[#e7c97e]/20 shadow-[0_14px_38px_rgba(38,33,28,0.05)] space-y-5"
        >
          <div className="text-center space-y-1.5">
            <p className="text-xs text-[#9e7830] dark:text-[#e7c97e] font-medium">
              A time-capsule envelope
            </p>
            <h3 className="font-serif text-3xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
              Letter to Future Me
            </h3>
            <p className="text-xs leading-relaxed text-[#655d54] dark:text-[#aba195] max-w-md mx-auto">
              Write a hope, a promise, or a snapshot of today. Choose the day this wax seal opens.
            </p>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              value={salutation}
              onChange={(e) => setSalutation(e.target.value)}
              maxLength={100}
              aria-label="Letter greeting"
              className="w-full rounded-xl px-4 py-2.5 font-serif italic text-xl bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
            />
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={6000}
              placeholder="I wonder what feels lighter by the time you open this…"
              aria-label="Letter message"
              className="w-full rounded-xl p-4 text-sm leading-relaxed bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b] resize-y"
            />
          </div>

          {/* User-defined unlock date */}
          <div className="space-y-2.5 pt-1">
            <label
              htmlFor="future-letter-date"
              className="flex items-center gap-2 text-xs font-medium text-[#655d54] dark:text-[#aba195]"
            >
              <Calendar className="w-3.5 h-3.5 text-[#b0893b] dark:text-[#e7c97e]" />
              When should this letter open?
            </label>
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setUnlockDateIso(p.value)}
                  className={`px-3 py-1.5 text-[11px] rounded-full border transition-colors cursor-pointer ${
                    unlockDateIso === p.value
                      ? 'border-[#b0893b] bg-[#faf2de] dark:bg-[#b0893b]/20 text-[#6e5118] dark:text-[#e7c97e] font-medium'
                      : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <input
              id="future-letter-date"
              type="date"
              value={unlockDateIso}
              min={addDaysIso(1)}
              onChange={(e) => setUnlockDateIso(e.target.value)}
              className="rounded-xl px-4 py-2 text-xs bg-[#f8f4ec] dark:bg-[#161311] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b] tabular-nums"
            />
          </div>

          {error && (
            <p className="text-xs text-[#9c3d32] dark:text-[#f0a599]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
            <span className="text-[11px] text-[#655d54] dark:text-[#aba195]">
              Encrypted on your device
            </span>
            <div className="flex items-center gap-3">
              {letters.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowComposer(false)}
                  className="text-xs text-[#655d54] dark:text-[#aba195] cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium rounded-full bg-[#7f3430] text-[#faf2ed] hover:opacity-92 disabled:opacity-55 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                {saving ? 'Sealing…' : `Seal until ${formatDate(unlockDateIso)}`}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
