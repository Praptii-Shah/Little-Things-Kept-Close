import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, X } from 'lucide-react';
import { WRITING_PROMPTS, getDailyPromptIndex } from '@/src/data/prompts';
import { playGlassChime, unlockAudio } from '@/src/lib/sound';
import { TuckChitAnimation } from './TuckChitAnimation';
import { VAULT_LIMITS, type DecryptedMemory, type JarType, type MemoryPayload } from '@/src/types';

function todayLocalIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface AddMemoryModalProps {
  open: boolean;
  defaultJarType?: JarType;
  editingMemory?: DecryptedMemory | null;
  jarCounts: Record<JarType, number>;
  onClose: () => void;
  onSave: (jarType: JarType, payload: MemoryPayload, editingId?: string) => Promise<void>;
}

const JAR_META: Record<JarType, { label: string; hint: string }> = {
  gratitude: {
    label: 'Gratitude Jar',
    hint: 'A quiet kindness, an ordinary joy, a moment you want to hold onto.',
  },
  reflection: {
    label: 'Reflection Jar',
    hint: 'A challenge, a misstep, a turning point, or a quiet lesson carried forward.',
  },
};

export function AddMemoryModal({
  open,
  defaultJarType = 'gratitude',
  editingMemory = null,
  jarCounts,
  onClose,
  onSave,
}: AddMemoryModalProps) {
  const [jarType, setJarType] = useState<JarType>(defaultJarType);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [memoryDate, setMemoryDate] = useState(todayLocalIso());
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [promptOffset, setPromptOffset] = useState(0);
  const [tuckingSnapshot, setTuckingSnapshot] = useState<{
    jarType: JarType;
    title: string;
    content: string;
    memoryDate: string;
    newCount: number;
    isEdit: boolean;
  } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setTuckingSnapshot(null);
    setPromptOffset(0);
    if (editingMemory) {
      setJarType(editingMemory.jarType);
      setTitle(editingMemory.title);
      setContent(editingMemory.content);
      setMemoryDate(editingMemory.memoryDate);
      setTags(editingMemory.tags);
    } else {
      setJarType(defaultJarType);
      setTitle('');
      setContent('');
      setMemoryDate(todayLocalIso());
      setTags([]);
    }
    setTagDraft('');
    const focusTimer = window.setTimeout(() => textareaRef.current?.focus(), 80);
    return () => window.clearTimeout(focusTimer);
  }, [open, defaultJarType, editingMemory]);

  useEffect(() => {
    if (!open || tuckingSnapshot) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, tuckingSnapshot, onClose]);

  const addTag = (raw: string) => {
    const cleaned = raw.trim().slice(0, VAULT_LIMITS.TAG_MAX);
    if (!cleaned) return;
    setTags((prev) => {
      if (prev.includes(cleaned) || prev.length >= VAULT_LIMITS.TAGS_COUNT_MAX) return prev;
      return [...prev, cleaned];
    });
    setTagDraft('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagDraft);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError('Please write a few words before tucking this memory away.');
      return;
    }

    const finalTags = [...tags];
    if (
      tagDraft.trim() &&
      !finalTags.includes(tagDraft.trim()) &&
      finalTags.length < VAULT_LIMITS.TAGS_COUNT_MAX
    ) {
      finalTags.push(tagDraft.trim().slice(0, VAULT_LIMITS.TAG_MAX));
    }

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    const isEdit = Boolean(editingMemory);
    const sameJarEdit = editingMemory && editingMemory.jarType === jarType;
    const expectedNewCount = sameJarEdit ? jarCounts[jarType] : jarCounts[jarType] + 1;

    setSaving(true);
    setError('');
    try {
      await onSave(
        jarType,
        {
          title: trimmedTitle,
          content: trimmedContent,
          memoryDate,
          tags: finalTags,
          memorable: editingMemory?.memorable ?? false,
        },
        editingMemory?.id,
      );
      if (!isEdit) {
        unlockAudio();
        playGlassChime(jarType);
      }
      setTuckingSnapshot({
        jarType,
        title: trimmedTitle,
        content: trimmedContent,
        memoryDate,
        newCount: expectedNewCount,
        isEdit,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save this memory right now.');
    } finally {
      setSaving(false);
    }
  };

  const isGratitude = jarType === 'gratitude';
  const promptList = WRITING_PROMPTS[jarType];
  const activePrompt = promptList[(getDailyPromptIndex(jarType) + promptOffset) % promptList.length];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#3b3228]/35 dark:bg-black/62 backdrop-blur-sm"
          onClick={() => {
            if (!tuckingSnapshot) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="memory-modal-heading"
            className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl stationery-card border border-[#26211c]/12 dark:border-[#f1ebe1]/12 shadow-2xl p-6 sm:p-9"
          >
            {tuckingSnapshot ? (
              <TuckChitAnimation
                jarType={tuckingSnapshot.jarType}
                title={tuckingSnapshot.title}
                content={tuckingSnapshot.content}
                memoryDate={tuckingSnapshot.memoryDate}
                newCount={tuckingSnapshot.newCount}
                isEdit={tuckingSnapshot.isEdit}
                onComplete={onClose}
              />
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2
                      id="memory-modal-heading"
                      className="font-serif text-3xl sm:text-4xl font-medium text-[#26211c] dark:text-[#f1ebe1]"
                    >
                      {editingMemory ? 'Edit this memory' : 'Write a little chit'}
                    </h2>
                    <p className="mt-1 text-sm text-[#655d54] dark:text-[#aba195]">
                      {JAR_META[jarType].hint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-full text-[#655d54] hover:text-[#26211c] dark:text-[#aba195] dark:hover:text-[#f1ebe1] hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/10 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Two equal selectable jar options */}
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                  role="radiogroup"
                  aria-label="Select jar"
                >
                  {(['gratitude', 'reflection'] as JarType[]).map((type) => {
                    const active = jarType === type;
                    const activeClasses =
                      type === 'gratitude'
                        ? 'border-[#b0893b] bg-[#fcf5e3] dark:bg-[#b0893b]/16 text-[#26211c] dark:text-[#f1ebe1]'
                        : 'border-[#74648f] bg-[#f2eef8] dark:bg-[#74648f]/18 text-[#26211c] dark:text-[#f1ebe1]';
                    return (
                      <button
                        key={type}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setJarType(type)}
                        className={`text-left px-4 py-3.5 rounded-2xl border transition-all cursor-pointer focus-keepsake ${
                          active
                            ? activeClasses
                            : 'border-[#26211c]/10 dark:border-[#f1ebe1]/12 bg-transparent text-[#655d54] dark:text-[#aba195] hover:border-[#26211c]/24 dark:hover:border-[#f1ebe1]/24'
                        }`}
                      >
                        <div className="font-serif text-xl font-medium">
                          {JAR_META[type].label}
                        </div>
                        <div className="text-xs mt-0.5 opacity-80">
                          {type === 'gratitude'
                            ? 'Warmth, joy & small wins'
                            : 'Lessons, growth & honesty'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Gentle rotating writing prompt */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="memory-content"
                      className="block font-serif italic text-xl text-[#26211c] dark:text-[#f1ebe1]"
                    >
                      {activePrompt}
                    </label>
                    <button
                      type="button"
                      onClick={() => setPromptOffset((prev) => prev + 1)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Another prompt
                    </button>
                  </div>
                  <textarea
                    ref={textareaRef}
                    id="memory-content"
                    rows={6}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !saving) {
                        e.preventDefault();
                        void handleSubmit(e as unknown as FormEvent);
                      }
                    }}
                    maxLength={VAULT_LIMITS.CONTENT_MAX}
                    placeholder="Write freely. Once sealed, this note is encrypted in your browser before entering your jar..."
                    className={`w-full rounded-2xl px-4 py-3.5 text-[15px] leading-relaxed bg-[#faf6ee] dark:bg-[#191512] text-[#26211c] dark:text-[#f1ebe1] placeholder:text-[#655d54]/60 dark:placeholder:text-[#aba195]/50 border transition-colors focus:outline-none ${
                      isGratitude
                        ? 'border-[#b0893b]/25 focus:border-[#b0893b]'
                        : 'border-[#74648f]/25 focus:border-[#74648f]'
                    }`}
                  />
                  {content.trim().length > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-[#7a6f64] dark:text-[#9c9286] px-1">
                      <span className="tabular-nums">
                        {content.trim().split(/\s+/).length}{' '}
                        {content.trim().split(/\s+/).length === 1 ? 'word' : 'words'}
                      </span>
                      <span className="hidden sm:inline opacity-75">Tip: Ctrl/⌘ + Enter to save</span>
                    </div>
                  )}
                </div>

                {/* Optional title & date */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1.5">
                    <label
                      htmlFor="memory-title"
                      className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]"
                    >
                      Title (optional)
                    </label>
                    <input
                      id="memory-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={VAULT_LIMITS.TITLE_MAX}
                      placeholder="A short line for the top of the chit…"
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#faf6ee] dark:bg-[#191512] text-[#26211c] dark:text-[#f1ebe1] placeholder:text-[#655d54]/55 border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="memory-date"
                      className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]"
                    >
                      Date of memory
                    </label>
                    <input
                      id="memory-date"
                      type="date"
                      value={memoryDate}
                      onChange={(e) => setMemoryDate(e.target.value)}
                      className="w-full rounded-xl px-3.5 py-2.5 text-sm bg-[#faf6ee] dark:bg-[#191512] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                    />
                  </div>
                </div>

                {/* Optional tags */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="memory-tags"
                    className="block text-xs font-medium text-[#655d54] dark:text-[#aba195]"
                  >
                    Tags (optional — press Enter to add)
                  </label>
                  <input
                    id="memory-tags"
                    type="text"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={() => {
                      if (tagDraft.trim()) addTag(tagDraft);
                    }}
                    maxLength={VAULT_LIMITS.TAG_MAX}
                    placeholder="family, quiet morning, growth…"
                    className="w-full rounded-xl px-3.5 py-2 text-sm bg-[#faf6ee] dark:bg-[#191512] text-[#26211c] dark:text-[#f1ebe1] placeholder:text-[#655d54]/55 border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
                  />
                  {tags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-[#655d54] dark:text-[#aba195]">
                      {tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                          className="inline-flex items-center gap-1 hover:text-[#26211c] dark:hover:text-[#f1ebe1] cursor-pointer"
                          title="Remove tag"
                        >
                          <span>#{tag}</span>
                          <X className="w-3 h-3 opacity-65" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {error && (
                  <p className="text-sm text-[#9c3d32] dark:text-[#f0a599]" role="alert">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#26211c]/8 dark:border-[#f1ebe1]/10">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={saving}
                    className="px-4 py-2 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
                  >
                    {saving
                      ? 'Sealing & encrypting…'
                      : editingMemory
                        ? 'Save changes'
                        : 'Tuck it away'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
