import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Search } from 'lucide-react';
import { MemoryJar } from '@/src/components/MemoryJar';
import { MemoryCard } from '@/src/components/MemoryCard';
import type { DecryptedMemory, JarType } from '@/src/types';

interface JarDetailPageProps {
  jarType: JarType;
  memories: DecryptedMemory[];
  onBack: () => void;
  onAddMemory: (jarType: JarType) => void;
  onSelectMemory: (memory: DecryptedMemory) => void;
}

const BACKDROPS: Record<JarType, string> = {
  gratitude: '/src/assets/images/jar_gratitude_backdrop_1798367364872.jpg',
  reflection: '/src/assets/images/jar_reflection_backdrop_1798367365036.jpg',
};

export function JarDetailPage({
  jarType,
  memories,
  onBack,
  onAddMemory,
  onSelectMemory,
}: JarDetailPageProps) {
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const isGratitude = jarType === 'gratitude';
  const jarMemories = useMemo(
    () => memories.filter((m) => m.jarType === jarType),
    [memories, jarType],
  );

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    jarMemories.forEach((m) => m.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [jarMemories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = jarMemories.filter((m) => {
      if (selectedTag !== 'all' && !m.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.content.toLowerCase().includes(q) ||
        m.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
    return [...list].sort((a, b) =>
      sortOrder === 'newest'
        ? b.memoryDate.localeCompare(a.memoryDate) || b.createdAtMs - a.createdAtMs
        : a.memoryDate.localeCompare(b.memoryDate) || a.createdAtMs - b.createdAtMs,
    );
  }, [jarMemories, search, selectedTag, sortOrder]);

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-12 space-y-10"
    >
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to both jars
      </button>

      {/* Open Jar Editorial Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#26211c]/10 dark:border-[#f1ebe1]/10 bg-[#fdfbf7] dark:bg-[#211d19]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-center space-y-4">
            <p
              className={`text-xs font-medium ${
                isGratitude
                  ? 'text-[#9e7830] dark:text-[#e7c97e]'
                  : 'text-[#6c5c86] dark:text-[#cbc0de]'
              }`}
            >
              {jarMemories.length}{' '}
              {jarMemories.length === 1 ? 'memory kept' : 'memories kept'}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
              {isGratitude ? 'The Gratitude Jar' : 'The Reflection Jar'}
            </h1>
            <p className="text-sm sm:text-base leading-relaxed text-[#655d54] dark:text-[#aba195] max-w-lg">
              {isGratitude
                ? 'Warmth, quiet kindnesses, small wins, and moments you want to smile at when the season turns.'
                : 'Mistakes, unexpected detours, honest feelings, and the strength you discovered along the way.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onAddMemory(jarType)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add to this jar
              </button>
            </div>
          </div>

          <div className="relative md:col-span-5 min-h-[220px] flex items-center justify-center overflow-hidden bg-[#efe8db] dark:bg-[#2a241f]">
            <img
              src={BACKDROPS[jarType]}
              alt={isGratitude ? 'Pressed golden chamomile on cotton paper' : 'Pressed lavender and sage leaves on cotton paper'}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55 dark:opacity-30"
            />
            <div className="relative z-10 py-6">
              <MemoryJar jarType={jarType} count={jarMemories.length} isOpen size="md" />
            </div>
          </div>
        </div>
      </section>

      {/* Search, Sort & Tag Filters */}
      {jarMemories.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#655d54] dark:text-[#aba195]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notes in this jar..."
                aria-label="Search memories"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-full bg-[#fdfbf7] dark:bg-[#211d19] text-[#26211c] dark:text-[#f1ebe1] border border-[#26211c]/12 dark:border-[#f1ebe1]/12 focus:outline-none focus:border-[#b0893b]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-full bg-[#26211c]/5 dark:bg-[#f1ebe1]/8 self-start">
              <button
                type="button"
                onClick={() => setSortOrder('newest')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  sortOrder === 'newest'
                    ? 'bg-[#fdfbf7] dark:bg-[#2b2621] text-[#26211c] dark:text-[#f1ebe1] shadow-sm'
                    : 'text-[#655d54] dark:text-[#aba195]'
                }`}
              >
                Newest first
              </button>
              <button
                type="button"
                onClick={() => setSortOrder('oldest')}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  sortOrder === 'oldest'
                    ? 'bg-[#fdfbf7] dark:bg-[#2b2621] text-[#26211c] dark:text-[#f1ebe1] shadow-sm'
                    : 'text-[#655d54] dark:text-[#aba195]'
                }`}
              >
                Oldest first
              </button>
            </div>
          </div>

          {availableTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSelectedTag('all')}
                className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                  selectedTag === 'all'
                    ? 'bg-[#26211c] text-[#f8f4ec] dark:bg-[#f1ebe1] dark:text-[#161311]'
                    : 'text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1]'
                }`}
              >
                All tags
              </button>
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    selectedTag === tag
                      ? isGratitude
                        ? 'bg-[#b0893b] text-white'
                        : 'bg-[#74648f] text-white'
                      : 'text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1]'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Scrapbook Grid or Empty State */}
      {jarMemories.length === 0 ? (
        <section className="py-16 text-center max-w-md mx-auto space-y-4">
          <h2 className="font-serif text-3xl text-[#26211c] dark:text-[#f1ebe1]">
            This jar is still waiting for its first note
          </h2>
          <p className="text-sm leading-relaxed text-[#655d54] dark:text-[#aba195]">
            {isGratitude
              ? 'Even the smallest kindness or quiet afternoon deserves to be kept.'
              : 'Whenever a day feels heavy or teaches you something new, tuck it gently here.'}
          </p>
          <button
            type="button"
            onClick={() => onAddMemory(jarType)}
            className="mt-2 px-6 py-2.5 text-sm font-medium rounded-full bg-[#26211c] text-[#f8f4ec] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 transition-opacity cursor-pointer"
          >
            Write the first memory
          </button>
        </section>
      ) : filtered.length === 0 ? (
        <section className="py-14 text-center space-y-2">
          <p className="font-serif text-2xl text-[#26211c] dark:text-[#f1ebe1]">
            No memories match that filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedTag('all');
            }}
            className="text-sm text-[#655d54] dark:text-[#aba195] underline underline-offset-4 cursor-pointer"
          >
            Clear search & filters
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((memory, idx) => (
            <MemoryCard
              key={memory.id}
              memory={memory}
              index={idx}
              onSelect={onSelectMemory}
            />
          ))}
        </section>
      )}
    </motion.main>
  );
}
