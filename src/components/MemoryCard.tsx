import type { DecryptedMemory } from '@/src/types';

interface MemoryCardProps {
  memory: DecryptedMemory;
  index?: number;
  showJarLabel?: boolean;
  onSelect: (memory: DecryptedMemory) => void;
}

function formatShortDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function MemoryCard({
  memory,
  index = 0,
  showJarLabel = false,
  onSelect,
}: MemoryCardProps) {
  const isGratitude = memory.jarType === 'gratitude';
  const tiltClass =
    index % 3 === 0 ? 'sm:hover:-rotate-1' : index % 3 === 1 ? 'sm:hover:rotate-1' : 'sm:hover:-rotate-0.5';

  return (
    <button
      type="button"
      onClick={() => onSelect(memory)}
      className={`group w-full text-left rounded-xl p-6 transition-all duration-200 border cursor-pointer focus-keepsake shadow-[0_8px_24px_rgba(38,33,28,0.04)] hover:shadow-[0_14px_30px_rgba(38,33,28,0.08)] hover:-translate-y-0.5 ${tiltClass} ${
        isGratitude
          ? 'bg-[#fdfaf2] dark:bg-[#231f1a] border-[#b0893b]/18 dark:border-[#e7c97e]/16'
          : 'bg-[#faf8fc] dark:bg-[#211d24] border-[#74648f]/18 dark:border-[#cbc0de]/16'
      }`}
    >
      <div className="flex items-center flex-wrap gap-2 text-xs text-[#655d54] dark:text-[#aba195] mb-3">
        {showJarLabel && (
          <>
            <span
              className={
                isGratitude
                  ? 'text-[#9e7830] dark:text-[#e7c97e] font-medium'
                  : 'text-[#6c5c86] dark:text-[#cbc0de] font-medium'
              }
            >
              {isGratitude ? 'Gratitude' : 'Reflection'}
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <span className="tabular-nums">{formatShortDate(memory.memoryDate)}</span>
        {memory.memorable && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-[#6c7f67] dark:text-[#a8bca2]">Memorable</span>
          </>
        )}
      </div>

      {memory.title && (
        <h3 className="font-serif text-[1.4rem] leading-snug font-medium text-[#26211c] dark:text-[#f1ebe1] mb-2">
          {memory.title}
        </h3>
      )}

      <p className="text-sm leading-relaxed text-[#4b443d] dark:text-[#d5cdc1] line-clamp-4 whitespace-pre-wrap">
        {memory.content}
      </p>

      {memory.tags.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[#26211c]/6 dark:border-[#f1ebe1]/8 text-xs text-[#655d54] dark:text-[#aba195] truncate">
          {memory.tags.map((t) => `#${t}`).join('  ·  ')}
        </div>
      )}
    </button>
  );
}
