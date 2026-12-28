import type {
  ScrapbookCover,
  ScrapbookFont,
  ScrapbookFrame,
  ScrapbookPaper,
  StickerKind,
  WashiStyle,
} from '@/src/types';

export interface JournalSession {
  id: string;
  title: string;
  subtitle: string;
  questions: string[];
}

export const JOURNAL_SESSIONS: JournalSession[] = [
  {
    id: 'gentle-checkin',
    title: 'A Gentle Check-In',
    subtitle: 'Slow questions for an ordinary day.',
    questions: [
      'How is my heart really feeling today, without trying to fix it?',
      'What small, quiet moment brought me even a flicker of warmth lately?',
      'What have I been carrying this week that I am ready to set down gently?',
      'Who made my life feel a little softer or lighter recently?',
      'If I gave myself permission to do one comforting thing tomorrow, what would it be?',
      'What am I quietly proud of myself for right now?',
    ],
  },
  {
    id: 'growing-through',
    title: 'Growing Through It',
    subtitle: 'Honest reflection on change and resilience.',
    questions: [
      'What challenge taught me something about my own strength this season?',
      'What mistake am I ready to forgive myself for?',
      'How have I reacted differently lately compared to who I was a year ago?',
      'What boundary protected my peace recently, even if it felt hard?',
      'What truth do I need to hear gently from myself today?',
      'What lesson did an unexpected turn leave behind?',
    ],
  },
  {
    id: 'seasons-memories',
    title: 'Seasons & Little Details',
    subtitle: 'Capture the textures, places, and people of right now.',
    questions: [
      'Describe a favorite ordinary morning or evening you want to remember forever.',
      'What song, scent, drink, or corner feels like home to you right now?',
      'What conversation has lingered warmly in your mind?',
      'If today were a photograph in your album, what would be in the frame?',
      'What tiny detail made you smile unexpectedly this month?',
      'What does peace look and sound like in this chapter of your life?',
    ],
  },
  {
    id: 'becoming-2027',
    title: 'Becoming in 2027',
    subtitle: 'Hopes, gentle promises, and who you are stepping into.',
    questions: [
      'What kind of days do I hope to fill 2027 with?',
      'Which version of myself am I becoming more comfortable being?',
      'What old worry am I leaving behind before the next chapter?',
      'What dream feels tender and exciting when I admit it out loud?',
      'What do I hope December 2027 me remembers about who I was today?',
      'What small habit or ritual would make life feel more like mine?',
    ],
  },
];

export const PAPER_OPTIONS: {
  id: ScrapbookPaper;
  label: string;
  bg: string;
  text: string;
  muted: string;
  line: string;
  isDark?: boolean;
}[] = [
  {
    id: 'ivory',
    label: 'Warm Ivory',
    bg: '#fffdf8',
    text: '#26211c',
    muted: '#73685c',
    line: 'rgba(176, 137, 59, 0.14)',
  },
  {
    id: 'linen',
    label: 'Pressed Linen',
    bg: '#f4ede1',
    text: '#2a241d',
    muted: '#6e6255',
    line: 'rgba(110, 98, 85, 0.14)',
  },
  {
    id: 'blush',
    label: 'Blush Petal',
    bg: '#fbf2f3',
    text: '#382528',
    muted: '#7e6367',
    line: 'rgba(186, 124, 132, 0.18)',
  },
  {
    id: 'sage',
    label: 'Soft Sage',
    bg: '#f2f6f1',
    text: '#232e21',
    muted: '#5d6e5a',
    line: 'rgba(108, 127, 103, 0.18)',
  },
  {
    id: 'lavender',
    label: 'Moon Lavender',
    bg: '#f6f2fb',
    text: '#2a2236',
    muted: '#6c5f80',
    line: 'rgba(116, 100, 143, 0.18)',
  },
  {
    id: 'espresso',
    label: 'Candlelight',
    bg: '#231e1a',
    text: '#f2ece2',
    muted: '#afa598',
    line: 'rgba(231, 201, 126, 0.15)',
    isDark: true,
  },
];

export const COVER_OPTIONS: {
  id: ScrapbookCover;
  label: string;
  swatch: string;
  border: string;
  spine: string;
}[] = [
  { id: 'gold', label: 'Champagne Gold', swatch: '#cfa857', border: '#b0893b', spine: '#a98234' },
  { id: 'lavender', label: 'Dusty Lavender', swatch: '#9683b5', border: '#74648f', spine: '#6f5e8a' },
  { id: 'sage', label: 'Sage Cloth', swatch: '#788d73', border: '#5e7359', spine: '#556951' },
  { id: 'rose', label: 'Terracotta Rose', swatch: '#c2858c', border: '#9d6269', spine: '#925a61' },
  { id: 'ink', label: 'Midnight Linen', swatch: '#3d3630', border: '#26211c', spine: '#221d18' },
];

export const FONT_OPTIONS: {
  id: ScrapbookFont;
  label: string;
  family: string;
  sizeClass: string;
  lineHeight: string;
}[] = [
  {
    id: 'serif',
    label: 'Classic Serif',
    family: '"Cormorant Garamond", Georgia, serif',
    sizeClass: 'text-[1.35rem]',
    lineHeight: '36px',
  },
  {
    id: 'caveat',
    label: 'Flowing Script',
    family: '"Caveat", cursive',
    sizeClass: 'text-[1.6rem]',
    lineHeight: '36px',
  },
  {
    id: 'dancing',
    label: 'Soft Cursive',
    family: '"Dancing Script", cursive',
    sizeClass: 'text-[1.4rem]',
    lineHeight: '36px',
  },
  {
    id: 'patrick',
    label: 'Pen Journal',
    family: '"Patrick Hand", cursive',
    sizeClass: 'text-[1.28rem]',
    lineHeight: '36px',
  },
  {
    id: 'sans',
    label: 'Clean Modern',
    family: '"DM Sans", -apple-system, sans-serif',
    sizeClass: 'text-[15.5px]',
    lineHeight: '36px',
  },
];

export const FRAME_OPTIONS: { id: ScrapbookFrame; label: string }[] = [
  { id: 'none', label: 'Minimal' },
  { id: 'gold-rule', label: 'Fine Rule' },
  { id: 'stitch', label: 'Stitched' },
  { id: 'botanical', label: 'Corners' },
];

export const WASHI_OPTIONS: { id: WashiStyle; label: string; css: string }[] = [
  {
    id: 'gold',
    label: 'Gold Foil',
    css: 'linear-gradient(135deg, rgba(235, 206, 130, 0.85), rgba(208, 171, 86, 0.72))',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    css: 'linear-gradient(135deg, rgba(208, 194, 232, 0.86), rgba(169, 150, 201, 0.74))',
  },
  {
    id: 'sage',
    label: 'Sage Linen',
    css: 'linear-gradient(135deg, rgba(182, 201, 176, 0.85), rgba(137, 160, 131, 0.74))',
  },
  {
    id: 'blush',
    label: 'Blush Tape',
    css: 'linear-gradient(135deg, rgba(238, 198, 204, 0.86), rgba(212, 159, 167, 0.74))',
  },
  {
    id: 'none',
    label: 'No Tape',
    css: 'transparent',
  },
];

export const STICKER_OPTIONS: { kind: StickerKind; label: string }[] = [
  { kind: 'sparkle', label: 'Sparkle' },
  { kind: 'stars', label: 'Starlight' },
  { kind: 'butterfly', label: 'Butterfly' },
  { kind: 'lavender', label: 'Lavender' },
  { kind: 'daisy', label: 'Daisy' },
  { kind: 'leaf', label: 'Leaf' },
  { kind: 'heart-seal', label: 'Wax Seal' },
  { kind: 'bow', label: 'Ribbon' },
  { kind: 'stamp', label: 'Stamp' },
  { kind: 'moon', label: 'Moon' },
  { kind: 'sun', label: 'Sun' },
  { kind: 'cloud', label: 'Cloud' },
  { kind: 'rainbow', label: 'Rainbow' },
  { kind: 'teacup', label: 'Tea Cup' },
  { kind: 'coffee', label: 'Coffee' },
  { kind: 'book', label: 'Book' },
  { kind: 'music', label: 'Song' },
  { kind: 'camera', label: 'Camera' },
  { kind: 'envelope', label: 'Letter' },
  { kind: 'paperplane', label: 'Journey' },
];
