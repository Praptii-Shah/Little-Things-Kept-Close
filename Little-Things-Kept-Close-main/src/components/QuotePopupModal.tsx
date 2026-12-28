import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, RefreshCw, Sparkles, X } from 'lucide-react';
import { CURATED_QUOTES, getDailyQuoteIndex } from '@/src/data/quotes';

interface QuotePopupModalProps {
  open: boolean;
  onClose: () => void;
}

export function QuotePopupModal({ open, onClose }: QuotePopupModalProps) {
  const [quoteIdx, setQuoteIdx] = useState<number>(() => getDailyQuoteIndex());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setQuoteIdx(getDailyQuoteIndex());
      setCopied(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const quote = CURATED_QUOTES[quoteIdx] ?? CURATED_QUOTES[0];
  const isTodayQuote = quoteIdx === getDailyQuoteIndex();
  const formattedToday = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const handleNextQuote = () => {
    setCopied(false);
    setQuoteIdx((prev) => (prev + 1) % CURATED_QUOTES.length);
  };

  const handleCopyQuote = async () => {
    try {
      await navigator.clipboard.writeText(
        quote.author ? `“${quote.text}” — ${quote.author}` : `“${quote.text}”`,
      );
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-[#26211c]/42 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-popup-heading"
            className="relative w-full max-w-lg rounded-[2rem] p-8 sm:p-12 bg-[#fdfaf3] dark:bg-[#221e1a] border border-[#b0893b]/25 dark:border-[#e7c97e]/20 shadow-[0_28px_80px_rgba(38,33,28,0.24)] text-center overflow-hidden"
          >
            {/* Soft warm golden & lavender corner washes */}
            <div
              aria-hidden="true"
              className="absolute -top-16 -left-16 w-48 h-48 rounded-full blur-3xl bg-[#ecd28a]/28 dark:bg-[#e7c97e]/10 pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full blur-3xl bg-[#cec0e6]/28 dark:bg-[#9b8bb8]/12 pointer-events-none"
            />

            {/* Delicate inner hairline frame */}
            <div
              aria-hidden="true"
              className="absolute inset-3.5 rounded-[1.5rem] border border-[#b0893b]/14 dark:border-[#e7c97e]/12 pointer-events-none"
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close quote of the day"
              className="absolute top-4 right-4 sm:top-5 sm:right-5 z-30 w-10 h-10 rounded-full flex items-center justify-center text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] hover:bg-[#26211c]/8 dark:hover:bg-[#f1ebe1]/12 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative z-10 pt-3 sm:pt-0 space-y-6">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-[#9e7830] dark:text-[#e7c97e]">
                  <Sparkles className="w-3 h-3" />
                  <span>{isTodayQuote ? 'Quote of the Day' : 'A Quiet Whisper'}</span>
                </div>
                <p
                  id="quote-popup-heading"
                  className="text-xs text-[#655d54] dark:text-[#aba195]"
                >
                  {formattedToday}
                </p>
              </div>

              {/* Tiny decorative divider */}
              <div
                aria-hidden="true"
                className="w-12 h-px mx-auto bg-gradient-to-r from-transparent via-[#b0893b]/45 to-transparent"
              />

              <AnimatePresence mode="wait">
                <motion.figure
                  key={quoteIdx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.24 }}
                  className="space-y-4 min-h-[112px] flex flex-col justify-center"
                >
                  <blockquote className="font-serif italic text-[1.75rem] sm:text-[2.1rem] leading-[1.32] text-[#26211c] dark:text-[#f1ebe1]">
                    “{quote.text}”
                  </blockquote>
                  {quote.author && (
                    <figcaption className="text-xs tracking-wide text-[#655d54] dark:text-[#aba195]">
                      — {quote.author}
                    </figcaption>
                  )}
                </motion.figure>
              </AnimatePresence>

              <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-7 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Begin today
                </button>
                <button
                  type="button"
                  onClick={handleNextQuote}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Read another
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyQuote()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-[#6c7f67]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
