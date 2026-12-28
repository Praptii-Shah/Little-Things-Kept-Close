import type { JarType } from '@/src/types';

export const WRITING_PROMPTS: Record<JarType, string[]> = {
  gratitude: [
    'What made today a little more beautiful?',
    'A small kindness I noticed—or received—today.',
    'One ordinary moment I wish I could bottle up.',
    'Who made me smile recently, even for a second?',
    'A tiny comfort that felt like a warm hug today.',
    'Something simple that went quietly right.',
    'A sound, smell, or piece of light I loved today.',
    'A small thing I am quietly proud of myself for.',
  ],
  reflection: [
    'What happened, and what would you like to learn from it?',
    'Something that felt heavy today—and what it is teaching me.',
    'A moment I wish I had handled differently, met with kindness.',
    'A boundary I noticed I needed today.',
    'What drained my energy, and how can I protect my peace next time?',
    'A feeling I sat with instead of running away from.',
    'What would I tell a close friend going through this exact moment?',
    'One small truth I realized about myself today.',
  ],
};

export function getDailyPromptIndex(jarType: JarType, date: Date = new Date()): number {
  const list = WRITING_PROMPTS[jarType];
  const day = Math.floor(date.getTime() / (1000 * 60 * 60 * 24));
  return Math.abs(day + (jarType === 'reflection' ? 3 : 0)) % list.length;
}
