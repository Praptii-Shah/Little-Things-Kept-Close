import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, Bookmark, Pencil, Trash2, X } from 'lucide-react';
import type { DecryptedMemory, JarType } from '@/src/types';

interface MemoryDetailModalProps {
  memory: DecryptedMemory | null;
  onClose: () => void;
  onEdit: (memory: DecryptedMemory) => void;
  onMove: (memory: DecryptedMemory, targetJar: JarType) => Promise<void>;
  onToggleMemorable: (memory: DecryptedMemory) => Promise<void>;
  onDelete: (memory: DecryptedMemory) => Promise<void>;
}

function formatLongDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function MemoryDetailModal({
  memory,
  onClose,
  onEdit,
  onMove,
  onToggleMemorable,
  onDelete,
}: MemoryDetailModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!memory) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConfirmDelete(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [memory, onClose]);

  if (!memory) return null;

  const isGratitude = memory.jarType === 'gratitude';
  const targetJar: JarType = isGratitude ? 'reflection' : 'gratitude';

  const handleMove = async () => {
    setBusy(true);
    try {
      await onMove(memory, targetJar);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMemorable = async () => {
    setBusy(true);
    try {
      await onToggleMemorable(memory);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(memory);
      setConfirmDelete(false);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#26211c]/42 dark:bg-black/68 backdrop-blur-sm"
        onClick={() => {
          setConfirmDelete(false);
          onClose();
        }}
      >
        <motion.article
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#fdfbf7] dark:bg-[#211d19] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 shadow-2xl p-6 sm:p-10 space-y-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="text-xs text-[#655d54] dark:text-[#aba195] flex flex-wrap items-center gap-2">
              <span
                className={
                  isGratitude
                    ? 'text-[#9e7830] dark:text-[#e7c97e] font-medium'
                    : 'text-[#6c5c86] dark:text-[#cbc0de] font-medium'
                }
              >
                {isGratitude ? 'Gratitude Jar' : 'Reflection Jar'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatLongDate(memory.memoryDate)}</span>
              {memory.memorable && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#6c7f67] dark:text-[#a8bca2] font-medium">
                    Most memorable
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setConfirmDelete(false);
                onClose();
              }}
              aria-label="Close memory"
              className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#655d54] hover:text-[#26211c] dark:text-[#aba195] dark:hover:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-4">
            {memory.title && (
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1] leading-tight">
                {memory.title}
              </h2>
            )}
            <p className="text-[16px] leading-[1.85] text-[#26211c]/90 dark:text-[#f1ebe1]/90 whitespace-pre-wrap max-w-prose">
              {memory.content}
            </p>
          </div>

          {memory.tags.length > 0 && (
            <div className="text-xs text-[#655d54] dark:text-[#aba195] pt-2">
              {memory.tags.map((t) => `#${t}`).join('  ·  ')}
            </div>
          )}

          <div className="pt-5 border-t border-[#26211c]/10 dark:border-[#f1ebe1]/10">
            {confirmDelete ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-[#655d54] dark:text-[#aba195]">
                  Permanently remove this memory from your jar? This cannot be undone.
                </p>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmDelete(false)}
                    className="px-3.5 py-2 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDelete}
                    className="px-4 py-2 text-sm font-medium rounded-full bg-[#9c3d32] text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? 'Removing...' : 'Delete memory'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onEdit(memory)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border border-[#26211c]/14 dark:border-[#f1ebe1]/14 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/8 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleMove}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border border-[#26211c]/14 dark:border-[#f1ebe1]/14 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/8 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    Move to {targetJar === 'gratitude' ? 'Gratitude' : 'Reflection'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleToggleMemorable}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full border transition-colors cursor-pointer whitespace-nowrap ${
                      memory.memorable
                        ? 'border-[#6c7f67] bg-[#6c7f67]/12 text-[#475942] dark:text-[#b4c8ae]'
                        : 'border-[#26211c]/14 dark:border-[#f1ebe1]/14 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/8'
                    }`}
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    {memory.memorable ? 'Saved in Keepsakes' : 'Keep in Keepsakes'}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#9c3d32] dark:text-[#f0a599] hover:bg-[#9c3d32]/8 rounded-full transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </motion.article>
      </motion.div>
    </AnimatePresence>
  );
}
