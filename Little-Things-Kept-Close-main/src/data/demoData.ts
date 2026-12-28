import type {
  DecryptedMemory,
  DecryptedScrapbookPage,
  RitualPayload,
} from '@/src/types';

function daysAgoIso(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function daysAheadIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDemoMemories(): DecryptedMemory[] {
  const now = Date.now();
  return [
    {
      id: 'demo-g1',
      jarType: 'gratitude',
      memoryYear: new Date().getFullYear(),
      title: 'Sunday morning window light',
      content:
        'Made coffee before the rest of the street woke up. Ten quiet minutes by the window with warm sun on the floor and nowhere I needed to rush to.',
      memoryDate: daysAgoIso(3),
      tags: ['morning', 'quiet'],
      memorable: true,
      createdAtMs: now - 86400000 * 3,
      updatedAtMs: now - 86400000 * 3,
    },
    {
      id: 'demo-g2',
      jarType: 'gratitude',
      memoryYear: new Date().getFullYear(),
      title: 'The walk right after rain',
      content:
        'Stepped outside just as the rain cleared. The pavement smelled like wet earth and cedar, and a stranger held the door at the bakery with a genuine smile.',
      memoryDate: daysAgoIso(9),
      tags: ['outside', 'small-joy'],
      memorable: false,
      createdAtMs: now - 86400000 * 9,
      updatedAtMs: now - 86400000 * 9,
    },
    {
      id: 'demo-g3',
      jarType: 'gratitude',
      memoryYear: new Date().getFullYear(),
      title: 'A friend who texted just to check in',
      content:
        'Right when the week felt loud, a short message popped up: “Saw a song that reminded me of you. Hope you’re doing okay.” It shifted my entire evening.',
      memoryDate: daysAgoIso(16),
      tags: ['friendship', 'kindness'],
      memorable: true,
      createdAtMs: now - 86400000 * 16,
      updatedAtMs: now - 86400000 * 16,
    },
    {
      id: 'demo-g4',
      jarType: 'gratitude',
      memoryYear: new Date().getFullYear(),
      title: 'First playlist for a calm afternoon',
      content:
        'Spent an hour making tea, tidying my desk, and listening to acoustic guitar straight through without checking my phone once.',
      memoryDate: daysAgoIso(24),
      tags: ['slow-day', 'music'],
      memorable: false,
      createdAtMs: now - 86400000 * 24,
      updatedAtMs: now - 86400000 * 24,
    },
    {
      id: 'demo-r1',
      jarType: 'reflection',
      memoryYear: new Date().getFullYear(),
      title: 'Letting go of rushing everything',
      content:
        'Noticed how often I try to finish things just to cross them off. When I slowed down on one afternoon, the work actually felt lighter—and turned out better.',
      memoryDate: daysAgoIso(5),
      tags: ['pace', 'lesson'],
      memorable: true,
      createdAtMs: now - 86400000 * 5,
      updatedAtMs: now - 86400000 * 5,
    },
    {
      id: 'demo-r2',
      jarType: 'reflection',
      memoryYear: new Date().getFullYear(),
      title: 'Asking for help a little sooner',
      content:
        'I waited two days trying to solve something alone, then finally asked a teammate. It took fifteen minutes together. I want to remember that asking is smart, not weak.',
      memoryDate: daysAgoIso(12),
      tags: ['growth', 'honesty'],
      memorable: false,
      createdAtMs: now - 86400000 * 12,
      updatedAtMs: now - 86400000 * 12,
    },
    {
      id: 'demo-r3',
      jarType: 'reflection',
      memoryYear: new Date().getFullYear(),
      title: 'How much lighter last season feels now',
      content:
        'Something that kept me awake months ago barely registers today. Good reminder that heavy chapters really do loosen their grip with time.',
      memoryDate: daysAgoIso(21),
      tags: ['perspective'],
      memorable: false,
      createdAtMs: now - 86400000 * 21,
      updatedAtMs: now - 86400000 * 21,
    },
  ];
}

export function createDemoScrapbookPages(): DecryptedScrapbookPage[] {
  const now = Date.now();
  return [
    {
      id: 'demo-page-1',
      title: 'A quiet page to keep',
      sessionId: 'little-joys',
      freeWrite: true,
      promptQuestion: 'What small moment made this week feel softer?',
      answer:
        'Today I kept a page for the ordinary joys.\n\nMorning sun, slow tea, and quiet minutes.\n\nDrag a sticker, add a photo, or doodle here.',
      dateIso: daysAgoIso(1),
      paper: 'ivory',
      cover: 'gold',
      font: 'caveat',
      frame: 'gold-rule',
      moodLabel: 'calm & curious',
      photos: [],
      stickers: [
        {
          id: 'demo-st-1',
          kind: 'sparkle',
          page: 'left',
          x: 84,
          y: 2,
          yPx: 14,
          rotate: 12,
          scale: 0.82,
        },
        {
          id: 'demo-st-2',
          kind: 'paperplane',
          page: 'right',
          x: 78,
          y: 74,
          yPx: 468,
          rotate: -10,
          scale: 0.9,
        },
      ],
      extraSheets: [],
      drawingDataUrl: '',
      photoLayout: 'below',
      layout: null,
      createdAtMs: now - 86400000,
      updatedAtMs: now - 3600000,
    },
  ];
}

export function createDemoRitualPayload(): RitualPayload {
  return {
    memorableIds: ['demo-g1', 'demo-g3', 'demo-r1'],
    personalAchievements: '',
    personalLessons: '',
    futureLetter: {
      id: 'demo-ltr-1',
      salutation: 'Dear future me,',
      body: 'I hope you kept making time for slow mornings, honest check-ins, and noticing the small good moments before rushing to the next goal.',
      sealedAtIso: new Date().toISOString(),
      unlockDateIso: daysAheadIso(180),
    },
    futureLetters: [
      {
        id: 'demo-ltr-1',
        salutation: 'Dear future me,',
        body: 'I hope you kept making time for slow mornings, honest check-ins, and noticing the small good moments before rushing to the next goal.',
        sealedAtIso: new Date().toISOString(),
        unlockDateIso: daysAheadIso(180),
      },
    ],
    firstsChecklist: {
      checkedDates: {
        'watched-sunrise': daysAgoIso(10),
        'cooked-new-recipe': daysAgoIso(4),
      },
      customItems: [],
    },
    dailyPicks: null,
  };
}
