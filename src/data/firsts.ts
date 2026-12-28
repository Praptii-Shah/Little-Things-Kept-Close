export interface FirstsPreset {
  id: string;
  label: string;
}

export interface FirstsChapter {
  id: string;
  title: string;
  subtitle: string;
  accent: 'gold' | 'lavender' | 'sage' | 'rose';
  items: FirstsPreset[];
}

export const FIRSTS_CHAPTERS: FirstsChapter[] = [
  {
    id: 'quiet-joys',
    title: 'Quiet Joys & Little Moments',
    subtitle: 'Gentle ordinary things worth noticing for the first time.',
    accent: 'gold',
    items: [
      { id: 'sunrise-watch', label: 'Watched a sunrise all the way through without checking my phone' },
      { id: 'new-recipe', label: 'Cooked or baked something completely new from scratch' },
      { id: 'solo-cafe', label: 'Took myself to a café or meal alone and genuinely enjoyed it' },
      { id: 'guilt-free-rest', label: 'Spent a slow Sunday resting with zero guilt' },
      { id: 'changed-book', label: 'Read a book that shifted how I see myself or the world' },
      { id: 'kitchen-dance', label: 'Danced in my room or kitchen to a song I love' },
      { id: 'unsent-letter', label: 'Wrote a letter to get my feelings out without sending it' },
    ],
  },
  {
    id: 'places-experiences',
    title: 'New Places & First Steps',
    subtitle: 'Small adventures that widened your world.',
    accent: 'sage',
    items: [
      { id: 'new-place', label: 'Visited a place, neighborhood, or city I had never been to before' },
      { id: 'new-food', label: 'Tried a food or drink I used to hesitate to try' },
      { id: 'new-skill', label: 'Started learning a new hobby or small creative skill' },
      { id: 'live-event', label: 'Went to a concert, workshop, or live show' },
      { id: 'spontaneous-yes', label: 'Said yes to a spontaneous plan that turned out wonderfully' },
      { id: 'aimless-walk', label: 'Took a long walk with no destination and no rush' },
      { id: 'rain-watch', label: 'Stopped to watch the rain instead of rushing past it' },
    ],
  },
  {
    id: 'growth-courage',
    title: 'Growth, Courage & Letting Go',
    subtitle: 'Quiet bravery that changes who you become.',
    accent: 'lavender',
    items: [
      { id: 'set-boundary', label: 'Set an honest boundary and felt calm afterward' },
      { id: 'forgave-self', label: 'Forgave myself for a mistake I carried for too long' },
      { id: 'forgave-other', label: 'Quietly let go of resentment toward someone in my heart' },
      { id: 'asked-help', label: 'Asked for help when I truly needed it' },
      { id: 'walked-away', label: 'Stepped away from something that was draining my peace' },
      { id: 'spoke-up', label: 'Spoke up honestly even though my voice shook a little' },
      { id: 'started-unready', label: 'Started something meaningful before feeling completely ready' },
    ],
  },
  {
    id: 'connection-love',
    title: 'Connection & Warmth',
    subtitle: 'Moments shared with the people who mattered.',
    accent: 'rose',
    items: [
      { id: 'honest-appreciation', label: 'Told someone plainly how deeply they mean to me' },
      { id: 'reconnected', label: 'Reconnected with someone I had been missing' },
      { id: 'unexpected-friend', label: 'Made an unexpected new friend or warm connection' },
      { id: 'late-night-talk', label: 'Had a late-night conversation I will remember for years' },
      { id: 'thoughtful-surprise', label: 'Surprised someone with a small, thoughtful gesture' },
      { id: 'belly-laugh', label: 'Laughed so hard I nearly cried' },
      { id: 'celebrated-win', label: 'Celebrated a small win without shrinking or downplaying it' },
    ],
  },
];

export const ALL_PRESET_FIRSTS_COUNT = FIRSTS_CHAPTERS.reduce(
  (sum, chapter) => sum + chapter.items.length,
  0,
);
