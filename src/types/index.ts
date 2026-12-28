export type JarType = 'gratitude' | 'reflection';

export type AppView =
  | 'jars'
  | 'pick'
  | 'scrapbook'
  | 'firsts'
  | 'jar-detail'
  | 'memories'
  | 'ritual'
  | 'settings';

export type ThemeMode = 'light' | 'dark';

export const VAULT_LIMITS = {
  TITLE_MAX: 160,
  CONTENT_MAX: 10000,
  TAG_MAX: 32,
  TAGS_COUNT_MAX: 10,
  PASSPHRASE_MIN: 12,
  PBKDF2_ITERATIONS: 310000,
  CIPHERTEXT_MAX: 120000,
  RITUAL_CIPHERTEXT_MAX: 200000,
  SCRAPBOOK_CIPHERTEXT_MAX: 900000,
} as const;

export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export interface UserProfile {
  ownerId: string;
  theme: ThemeMode;
  aiConsentEnabled: boolean;
  hasVault: boolean;
}

export interface VaultConfigDoc {
  ownerId: string;
  version: 1;
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  passphraseSalt: string;
  passphraseIv: string;
  passphraseWrappedKey: string;
  recoverySalt: string;
  recoveryIv: string;
  recoveryWrappedKey: string;
  verifierIv: string;
  verifierCiphertext: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MemoryPayload {
  title: string;
  content: string;
  memoryDate: string; // YYYY-MM-DD
  tags: string[];
  memorable?: boolean;
}

export interface DecryptedMemory extends MemoryPayload {
  id: string;
  jarType: JarType;
  memoryYear: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GratitudeOrReflectionInsight {
  overview: string;
  themes: string[];
  highlights: string[];
  closingThought: string;
}

export interface YearEndLetter {
  salutation: string;
  bodyParagraphs: string[];
  closing: string;
}

export interface SealedFutureLetter {
  id?: string;
  salutation: string;
  body: string;
  sealedAtIso: string;
  unlockDateIso: string; // YYYY-MM-DD (chosen by user)
}

export interface DailyPickLog {
  dateIso: string; // YYYY-MM-DD (local date)
  memoryIds: string[];
}

export interface CustomFirstItem {
  id: string;
  label: string;
  checkedAtIso?: string;
}

export interface FirstsChecklistState {
  checkedDates: Record<string, string>; // presetId -> YYYY-MM-DD
  customItems: CustomFirstItem[];
}

export interface JournalBook {
  id: string;
  title: string;
  subtitle?: string;
  paletteId: string;
  quoteIndex: number;
  showFrame: boolean;
  createdAtMs: number;
}

export interface RitualPayload {
  memorableIds: string[];
  personalAchievements: string;
  personalLessons: string;
  gratitudeInsights?: GratitudeOrReflectionInsight | null;
  reflectionInsights?: GratitudeOrReflectionInsight | null;
  yearEndLetter?: YearEndLetter | null;
  futureLetter?: SealedFutureLetter | null;
  futureLetters?: SealedFutureLetter[];
  firstsChecklist?: FirstsChecklistState | null;
  journals?: JournalBook[];
  dailyPicks?: DailyPickLog | null;
  lastRevisitedAt?: string;
}

export type ScrapbookPaper = 'ivory' | 'linen' | 'blush' | 'sage' | 'lavender' | 'espresso';
export type ScrapbookCover = 'gold' | 'lavender' | 'sage' | 'rose' | 'ink';
export type ScrapbookFont = 'serif' | 'caveat' | 'dancing' | 'patrick' | 'sans';
export type ScrapbookFrame = 'none' | 'gold-rule' | 'stitch' | 'botanical';
export type WashiStyle = 'gold' | 'lavender' | 'sage' | 'blush' | 'none';
export type PhotoPlacement = 'side' | 'end' | 'canvas';
export type PhotoFrameStyle = 'clean' | 'mat' | 'polaroid';
export type PhotoAlign = 'left' | 'center' | 'right';
export type StickerKind =
  | 'sparkle'
  | 'lavender'
  | 'butterfly'
  | 'heart-seal'
  | 'moon'
  | 'leaf'
  | 'sun'
  | 'stamp'
  | 'bow'
  | 'daisy'
  | 'teacup'
  | 'book'
  | 'music'
  | 'camera'
  | 'envelope'
  | 'cloud'
  | 'rainbow'
  | 'stars'
  | 'coffee'
  | 'paperplane';

export interface ScrapbookPhoto {
  id: string;
  dataUrl: string;
  caption: string;
  x: number; // % from left of sheet when placement === 'canvas'
  y: number; // legacy % from top of sheet when placement === 'canvas'
  yPx?: number; // fixed px from top of sheet when placement === 'canvas'
  rotate: number; // degrees (-10..10)
  washi: WashiStyle;
  placement?: PhotoPlacement;
  frame?: PhotoFrameStyle;
  align?: PhotoAlign;
  widthPct?: number; // 18..100 for free resizing
}

export interface ScrapbookExtraSheet {
  id: string;
  kind: 'ruled' | 'blank';
  text: string;
}

export interface ScrapbookSticker {
  id: string;
  kind: StickerKind;
  page: 'left' | 'right';
  x: number; // % (0-90)
  y: number; // legacy % (0-90), fallback when yPx is not set
  yPx?: number; // fixed px from top of sheet so resizing photos/text never moves stickers
  rotate: number;
  scale: number;
}

export interface ScrapbookLayoutSnapshot {
  sheetW: number;
  sheetH: number;
  padX: number;
  padTop: number;
  bodyX: number;
  bodyY: number;
  bodyW: number;
  bodyFontPx: number;
  bodyLineH: number;
  bodyFontWeight?: string;
  titleX: number;
  titleY: number;
  titleW: number;
  titleFontPx: number;
  titleLineH: number;
  titleFontWeight?: string;
  titleLineBottomY: number;
  dateY: number;
  promptBox?: {
    x: number;
    y: number;
    w: number;
    h: number;
    labelY: number;
    textY: number;
  } | null;
  outerPad?: number;
  bodyLines?: string[];
}

export interface ScrapbookPagePayload {
  journalId?: string;
  title: string;
  sessionId: string;
  freeWrite?: boolean;
  promptQuestion: string;
  answer: string;
  dateIso: string;
  paper: ScrapbookPaper;
  cover: ScrapbookCover;
  font: ScrapbookFont;
  frame: ScrapbookFrame;
  moodLabel?: string;
  photos: ScrapbookPhoto[];
  stickers: ScrapbookSticker[];
  extraSheets?: ScrapbookExtraSheet[];
  drawingDataUrl?: string; // transparent PNG overlay for pen, highlighter & glow marks
  photoLayout?: 'beside' | 'below' | 'none';
  layout?: ScrapbookLayoutSnapshot | null;
}

export interface DecryptedScrapbookPage extends ScrapbookPagePayload {
  id: string;
  createdAtMs: number;
  updatedAtMs: number;
}
