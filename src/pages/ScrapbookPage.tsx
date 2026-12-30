import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Eraser,
  Highlighter,
  ImagePlus,
  Library,
  ListChecks,
  Mail,
  Move,
  Palette,
  PenTool,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { FutureLetterCard } from '@/src/components/FutureLetterCard';
import { JournalShelf } from '@/src/components/JournalShelf';
import {
  COVER_PALETTES,
  SCRAPBOOK_COVER_QUOTES,
  ScrapbookCoverCard,
  loadCoverConfig,
  saveCoverConfig,
  type ScrapbookCoverConfig,
} from '@/src/components/ScrapbookCoverCard';
import { ScrapbookDrawCanvas, type DrawTool } from '@/src/components/ScrapbookDrawCanvas';
import { ScrapbookStickerIcon } from '@/src/components/ScrapbookStickerIcon';
import { MyFirstsPage } from '@/src/pages/MyFirstsPage';
import {
  COVER_OPTIONS,
  FONT_OPTIONS,
  FRAME_OPTIONS,
  JOURNAL_SESSIONS,
  PAPER_OPTIONS,
  STICKER_OPTIONS,
  WASHI_OPTIONS,
} from '@/src/data/scrapbook';
import { compressPhotoToDataUrl } from '@/src/lib/imageCompress';
import { exportRichScrapbookPdf, saveLastSheetLayout } from '@/src/lib/scrapbookPdf';
import { getRitualCountdown } from '@/src/lib/ritualSchedule';
import { playGlassChime, playPaperRustle, unlockAudio } from '@/src/lib/sound';
import type {
  DecryptedScrapbookPage,
  FirstsChecklistState,
  JournalBook,
  PhotoAlign,
  PhotoFrameStyle,
  ScrapbookExtraSheet,
  ScrapbookLayoutSnapshot,
  ScrapbookPagePayload,
  ScrapbookPhoto,
  ScrapbookSticker,
  SealedFutureLetter,
  StickerKind,
  WashiStyle,
} from '@/src/types';

export type ScrapbookTab = 'book' | 'letter' | 'firsts';
export type ScrapbookSubView = 'cover' | 'shelf' | 'page';

interface ScrapbookPageProps {
  pages: DecryptedScrapbookPage[];
  journals?: JournalBook[];
  futureLetters: SealedFutureLetter[];
  firstsChecklist: FirstsChecklistState;
  initialTab?: ScrapbookTab;
  onSavePage: (
    pageId: string | null,
    payload: ScrapbookPagePayload,
    existingCreatedAtMs?: number,
  ) => Promise<DecryptedScrapbookPage>;
  onDeletePage: (pageId: string) => Promise<void>;
  onUpdateJournals?: (next: JournalBook[]) => Promise<void>;
  onAddFutureLetter: (letter: SealedFutureLetter) => Promise<void>;
  onDeleteFutureLetter: (letter: SealedFutureLetter) => Promise<void>;
  onUpdateFirsts: (next: FirstsChecklistState) => Promise<void>;
  onSubViewChange?: (
    sub: ScrapbookSubView,
    tab: ScrapbookTab,
    mode?: 'push' | 'replace',
  ) => void;
  onRegisterHistorySync?: (
    fn: ((sub: ScrapbookSubView | undefined, tab: ScrapbookTab) => void) | null,
  ) => void;
}

type ToolTab = 'prompts' | 'photos' | 'draw' | 'stickers' | 'style';

const DRAW_COLORS = [
  { id: 'ink', label: 'Ink', value: '#26211c' },
  { id: 'gold', label: 'Champagne Gold', value: '#d9ad4e' },
  { id: 'lavender', label: 'Lavender', value: '#947ec2' },
  { id: 'sage', label: 'Sage', value: '#6c8765' },
  { id: 'blush', label: 'Rose', value: '#cf7d8a' },
  { id: 'sky', label: 'Moon Blue', value: '#6f9ec4' },
  { id: 'cream', label: 'Ivory Glow', value: '#fff4cf' },
];

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createDraftPage(
  inheritStyle?: Pick<ScrapbookPagePayload, 'paper' | 'cover' | 'font' | 'frame'>,
  journalId = 'default',
): ScrapbookPagePayload {
  const session = JOURNAL_SESSIONS[0];
  return {
    journalId,
    title: '',
    sessionId: session.id,
    freeWrite: false,
    promptQuestion: session.questions[0],
    answer: '',
    dateIso: todayIso(),
    paper: inheritStyle?.paper ?? 'ivory',
    cover: inheritStyle?.cover ?? 'gold',
    font: inheritStyle?.font ?? 'serif',
    frame: inheritStyle?.frame ?? 'gold-rule',
    moodLabel: '',
    photos: [],
    stickers: [],
    extraSheets: [],
    drawingDataUrl: '',
    photoLayout: 'below',
  };
}

function formatDateNice(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatShortDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function ScrapbookPage({
  pages,
  journals = [],
  futureLetters,
  firstsChecklist,
  initialTab = 'book',
  onSavePage,
  onDeletePage,
  onUpdateJournals,
  onAddFutureLetter,
  onDeleteFutureLetter,
  onUpdateFirsts,
  onSubViewChange,
  onRegisterHistorySync,
}: ScrapbookPageProps) {
  const countdown = getRitualCountdown();
  const [viewTab, setViewTab] = useState<ScrapbookTab>(initialTab);
  const [toolTab, setToolTab] = useState<ToolTab>('prompts');
  const [coverConfig, setCoverConfig] = useState<ScrapbookCoverConfig>(() => loadCoverConfig());
  const [activeJournalId, setActiveJournalId] = useState<string>('default');
  const [showShelf, setShowShelf] = useState(false);
  const [openCreatorOnShelf, setOpenCreatorOnShelf] = useState(false);

  const allJournals = useMemo<JournalBook[]>(() => {
    const savedDefault = journals.find((j) => j.id === 'default');
    const defaultBook: JournalBook = savedDefault ?? {
      id: 'default',
      title: coverConfig.title || 'My Scrapbook',
      paletteId: coverConfig.paletteId,
      quoteIndex: coverConfig.quoteIndex,
      showFrame: coverConfig.showFrame,
      createdAtMs: 0,
    };
    const extras = journals
      .filter((j) => j.id !== 'default')
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
    return [defaultBook, ...extras];
  }, [journals, coverConfig]);

  const activeJournal = useMemo<JournalBook>(
    () => allJournals.find((j) => j.id === activeJournalId) ?? allJournals[0],
    [allJournals, activeJournalId],
  );

  const activeCoverConfig = useMemo<ScrapbookCoverConfig>(
    () => ({
      paletteId: activeJournal.paletteId,
      title: activeJournal.title,
      quoteIndex: activeJournal.quoteIndex,
      showFrame: activeJournal.showFrame,
    }),
    [activeJournal],
  );

  const journalPageCounts = useMemo<Record<string, number>>(() => {
    const counts: Record<string, number> = {};
    for (const p of pages) {
      const jid = p.journalId || 'default';
      counts[jid] = (counts[jid] ?? 0) + 1;
    }
    return counts;
  }, [pages]);

  // Chronological ordering scoped to the currently open journal
  const bookPages = useMemo(
    () =>
      [...pages]
        .filter((p) => (p.journalId || 'default') === activeJournalId)
        .sort(
          (a, b) => a.dateIso.localeCompare(b.dateIso) || a.createdAtMs - b.createdAtMs,
        ),
    [pages, activeJournalId],
  );

  const [activePageId, setActivePageId] = useState<string | null>(
    () => bookPages[bookPages.length - 1]?.id ?? null,
  );
  const [draft, setDraft] = useState<ScrapbookPagePayload>(() => {
    const last = bookPages[bookPages.length - 1];
    if (!last) return createDraftPage(undefined, 'default');
    return {
      journalId: last.journalId || 'default',
      title: last.title,
      sessionId: last.sessionId,
      freeWrite: Boolean(last.freeWrite),
      promptQuestion: last.promptQuestion,
      answer: last.answer,
      dateIso: last.dateIso,
      paper: last.paper,
      cover: last.cover,
      font: last.font,
      frame: last.frame,
      moodLabel: last.moodLabel || '',
      photos: last.photos,
      stickers: last.stickers,
      extraSheets: last.extraSheets ? [...last.extraSheets] : [],
      drawingDataUrl: last.drawingDataUrl || '',
      photoLayout: last.photoLayout || 'below',
      layout: last.layout ?? null,
    };
  });

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [showCover, setShowCover] = useState(true);
  const [stickerTargetPage, setStickerTargetPage] = useState<'left' | 'right'>('left');
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  // Annotation / Drawing state
  const [drawActive, setDrawActive] = useState(false);
  const [drawTool, setDrawTool] = useState<DrawTool>('pen');
  const [drawColor, setDrawColor] = useState<string>(DRAW_COLORS[1].value);
  const [drawSize, setDrawSize] = useState<number>(3);
  const [undoSignal, setUndoSignal] = useState(0);
  const [clearSignal, setClearSignal] = useState(0);

  const bookSurfaceRef = useRef<HTMLDivElement>(null);
  const metaRowRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const promptBoxRef = useRef<HTMLDivElement>(null);
  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const photosContainerRef = useRef<HTMLDivElement>(null);

  const dragStickerRef = useRef<{
    id: string;
    container: HTMLElement;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origYPx: number;
  } | null>(null);

  const dragPhotoRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origYPx: number;
    origWidthPct: number;
    wasCanvas: boolean;
    promoted: boolean;
    cleanup?: () => void;
  } | null>(null);

  const dragPhotoResizeRef = useRef<{
    id: string;
    corner: 'tl' | 'tr' | 'bl' | 'br';
    isCanvas: boolean;
    sheetW: number;
    sheetH: number;
    anchorX: number;
    anchorY: number;
    startDist: number;
    startWidthPct: number;
    startBoxW: number;
    startBoxH: number;
    startExtraH: number;
    imgAspect: number;
    origLeftPx: number;
    origTopPx: number;
  } | null>(null);

  const dragStickerResizeRef = useRef<{
    id: string;
    centerX: number;
    centerY: number;
    startDist: number;
    startScale: number;
  } | null>(null);

  useEffect(() => {
    setViewTab(initialTab);
  }, [initialTab]);

  // If pages finish loading after mount while draft is still blank, load latest page
  useEffect(() => {
    if (
      !dirty &&
      !activePageId &&
      bookPages.length > 0 &&
      !draft.answer &&
      draft.photos.length === 0 &&
      draft.stickers.length === 0
    ) {
      loadPage(bookPages[bookPages.length - 1]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookPages.length]);

  const loadPage = (page: DecryptedScrapbookPage) => {
    setActivePageId(page.id);
    setDraft({
      journalId: page.journalId || activeJournalId,
      title: page.title,
      sessionId: page.sessionId,
      freeWrite: Boolean(page.freeWrite),
      promptQuestion: page.promptQuestion,
      answer: page.answer,
      dateIso: page.dateIso,
      paper: page.paper,
      cover: page.cover,
      font: page.font,
      frame: page.frame,
      moodLabel: page.moodLabel || '',
      photos: page.photos,
      stickers: page.stickers,
      extraSheets: page.extraSheets ? [...page.extraSheets] : [],
      drawingDataUrl: page.drawingDataUrl || '',
      photoLayout: page.photoLayout || 'below',
      layout: page.layout ?? null,
    });
    setDirty(false);
    setConfirmDelete(false);
    setSelectedStickerId(null);
    setSelectedPhotoId(null);
    setErrorMsg('');
    setDrawActive(false);
    unlockAudio();
    playPaperRustle();
  };

  const lockStickersVerticalPx = (
    stickers: ScrapbookSticker[],
    refHeightOverride?: number,
  ): ScrapbookSticker[] => {
    const needsLock = stickers.some((s) => typeof s.yPx !== 'number' || !Number.isFinite(s.yPx));
    if (!needsLock) return stickers;
    const rectH = refHeightOverride ?? (bookSurfaceRef.current?.getBoundingClientRect().height || 0);
    if (rectH <= 120) return stickers;
    return stickers.map((s) =>
      typeof s.yPx === 'number' && Number.isFinite(s.yPx)
        ? s
        : { ...s, yPx: Math.round((s.y / 100) * rectH) },
    );
  };

  const lockPhotosVerticalPx = (
    photos: ScrapbookPhoto[],
    refHeightOverride?: number,
  ): ScrapbookPhoto[] => {
    const needsLock = photos.some(
      (p) => p.placement === 'canvas' && (typeof p.yPx !== 'number' || !Number.isFinite(p.yPx)),
    );
    if (!needsLock) return photos;
    const rectH = refHeightOverride ?? (bookSurfaceRef.current?.getBoundingClientRect().height || 0);
    if (rectH <= 120) return photos;
    return photos.map((p) =>
      p.placement === 'canvas' && (typeof p.yPx !== 'number' || !Number.isFinite(p.yPx))
        ? { ...p, yPx: Math.round((p.y / 100) * rectH) }
        : p,
    );
  };

  const updateDraft = (patch: Partial<ScrapbookPagePayload>) => {
    setDraft((prev) => {
      const nextStickers =
        patch.stickers !== undefined
          ? lockStickersVerticalPx(patch.stickers)
          : lockStickersVerticalPx(prev.stickers);
      const nextPhotos =
        patch.photos !== undefined
          ? lockPhotosVerticalPx(patch.photos)
          : lockPhotosVerticalPx(prev.photos);
      return {
        ...prev,
        ...patch,
        stickers: nextStickers,
        photos: nextPhotos,
      };
    });
    setDirty(true);
    setSaveMsg('');
  };

  const handleNewPage = (targetJournalId: string = activeJournalId) => {
    unlockAudio();
    playPaperRustle();
    setActivePageId(null);
    setDraft(
      createDraftPage(
        {
          paper: draft.paper,
          cover: draft.cover,
          font: draft.font,
          frame: draft.frame,
        },
        targetJournalId,
      ),
    );
    setDirty(false);
    setConfirmDelete(false);
    setSelectedStickerId(null);
    setSelectedPhotoId(null);
    setDrawActive(false);
    setErrorMsg('');
    setSaveMsg('');
  };

  const handleActiveCoverChange = (patch: Partial<ScrapbookCoverConfig>) => {
    const updatedBook: JournalBook = {
      ...activeJournal,
      ...patch,
    };
    const nextList = allJournals.some((j) => j.id === activeJournal.id)
      ? allJournals.map((j) => (j.id === activeJournal.id ? updatedBook : j))
      : [...allJournals, updatedBook];

    if (activeJournal.id === 'default') {
      const nextCfg: ScrapbookCoverConfig = {
        paletteId: updatedBook.paletteId,
        title: updatedBook.title,
        quoteIndex: updatedBook.quoteIndex,
        showFrame: updatedBook.showFrame,
      };
      setCoverConfig(nextCfg);
      saveCoverConfig(nextCfg);
    }
    if (onUpdateJournals) {
      void onUpdateJournals(nextList);
    }
  };

  const handleSelectJournal = async (journalId: string) => {
    if (dirty && hasContent(draft) && !saving) {
      await performSave(true);
    }
    const targetPages = [...pages]
      .filter((p) => (p.journalId || 'default') === journalId)
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.createdAtMs - b.createdAtMs);
    setActiveJournalId(journalId);
    if (targetPages.length > 0) {
      const last = targetPages[targetPages.length - 1];
      setActivePageId(last.id);
      setDraft({
        journalId,
        title: last.title,
        sessionId: last.sessionId,
        freeWrite: Boolean(last.freeWrite),
        promptQuestion: last.promptQuestion,
        answer: last.answer,
        dateIso: last.dateIso,
        paper: last.paper,
        cover: last.cover,
        font: last.font,
        frame: last.frame,
        moodLabel: last.moodLabel || '',
        photos: last.photos,
        stickers: last.stickers,
        extraSheets: last.extraSheets ? [...last.extraSheets] : [],
        drawingDataUrl: last.drawingDataUrl || '',
        photoLayout: last.photoLayout || 'below',
        layout: last.layout ?? null,
      });
    } else {
      handleNewPage(journalId);
    }
    setDirty(false);
    setConfirmDelete(false);
    setSelectedStickerId(null);
    setSelectedPhotoId(null);
    setDrawActive(false);
    setErrorMsg('');
    setSaveMsg('');
    setShowShelf(false);
    setOpenCreatorOnShelf(false);
    setShowCover(true);
    onSubViewChange?.('cover', 'book', 'replace');
    unlockAudio();
    playPaperRustle();
  };

  const handleCreateJournal = async (newJournal: JournalBook) => {
    if (dirty && hasContent(draft) && !saving) {
      await performSave(true);
    }
    const nextList = [...allJournals, newJournal];
    if (onUpdateJournals) {
      await onUpdateJournals(nextList);
    }
    setActiveJournalId(newJournal.id);
    handleNewPage(newJournal.id);
    setShowShelf(false);
    setOpenCreatorOnShelf(false);
    setShowCover(true);
    onSubViewChange?.('cover', 'book', 'replace');
    unlockAudio();
    playGlassChime('gratitude');
  };

  const handleDeleteJournal = async (journalId: string) => {
    if (journalId === 'default') return;
    const pagesToRemove = pages.filter((p) => (p.journalId || 'default') === journalId);
    for (const pg of pagesToRemove) {
      await onDeletePage(pg.id);
    }
    const nextList = allJournals.filter((j) => j.id !== journalId);
    if (onUpdateJournals) {
      await onUpdateJournals(nextList);
    }
    if (activeJournalId === journalId) {
      await handleSelectJournal('default');
    }
  };

  const hasContent = (p: ScrapbookPagePayload) =>
    Boolean(
      p.title.trim() ||
        p.answer.trim() ||
        p.photos.length > 0 ||
        p.stickers.length > 0 ||
        p.drawingDataUrl ||
        (p.extraSheets ?? []).some((s) => s.text.trim()),
    );

  const extractExactTextareaLines = (textarea: HTMLTextAreaElement): string[] => {
    const text = textarea.value;
    if (!text) return [];
    const style = window.getComputedStyle(textarea);
    const mirror = document.createElement('div');
    mirror.style.position = 'fixed';
    mirror.style.left = '-9999px';
    mirror.style.top = '0';
    mirror.style.visibility = 'hidden';
    mirror.style.pointerEvents = 'none';
    mirror.style.boxSizing = 'border-box';
    mirror.style.width = `${textarea.clientWidth}px`;
    mirror.style.paddingLeft = style.paddingLeft;
    mirror.style.paddingRight = style.paddingRight;
    mirror.style.paddingTop = style.paddingTop;
    mirror.style.paddingBottom = style.paddingBottom;
    mirror.style.borderWidth = '0px';
    mirror.style.fontFamily = style.fontFamily;
    mirror.style.fontSize = style.fontSize;
    mirror.style.fontWeight = style.fontWeight;
    mirror.style.fontStyle = style.fontStyle;
    mirror.style.fontKerning = style.fontKerning;
    mirror.style.fontFeatureSettings = style.fontFeatureSettings;
    mirror.style.fontVariationSettings = style.fontVariationSettings;
    mirror.style.textRendering = style.textRendering;
    mirror.style.letterSpacing = style.letterSpacing;
    mirror.style.wordSpacing = style.wordSpacing;
    mirror.style.lineHeight = style.lineHeight;
    mirror.style.textIndent = style.textIndent;
    mirror.style.tabSize = style.tabSize;
    mirror.style.whiteSpace = 'pre-wrap';
    mirror.style.overflowWrap = 'break-word';
    mirror.style.wordBreak = 'normal';
    document.body.appendChild(mirror);

    const lines: string[] = [];
    const range = document.createRange();
    try {
      const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
      for (const para of paragraphs) {
        if (!para.length) {
          lines.push('');
          continue;
        }
        const node = document.createTextNode(para);
        mirror.textContent = '';
        mirror.appendChild(node);

        // Tokenize by word+trailing whitespace so measuring is fast and accurate
        const tokens = para.match(/\S+\s*|\s+/g) ?? [para];
        let currentLine = '';
        let currentTop: number | null = null;
        let offset = 0;

        for (const tok of tokens) {
          const end = offset + tok.length;
          // Measure the non-whitespace core of the token so trailing spaces don't trigger false breaks
          const trimmedLen = tok.trimEnd().length;
          const measureEnd = trimmedLen > 0 ? offset + trimmedLen : end;
          range.setStart(node, offset);
          range.setEnd(node, Math.max(offset + 1, measureEnd));
          const rects = range.getClientRects();
          const rect = rects.length > 0 ? rects[rects.length - 1] : null;
          const topBucket: number | null = rect ? Math.round(rect.top / 4) : currentTop;

          if (currentTop !== null && topBucket !== null && topBucket > currentTop + 1 && currentLine) {
            lines.push(currentLine.trimEnd());
            currentLine = tok;
            currentTop = topBucket;
          } else {
            currentLine += tok;
            if (topBucket !== null) currentTop = topBucket;
          }
          offset = end;
        }
        if (currentLine.length > 0) {
          lines.push(currentLine.trimEnd());
        }
      }
    } finally {
      document.body.removeChild(mirror);
    }
    return lines;
  };

  const captureLayoutSnapshot = (): ScrapbookLayoutSnapshot | null => {
    const surface = bookSurfaceRef.current;
    const bodyEl = bodyTextareaRef.current;
    const titleEl = titleInputRef.current;
    if (!surface || !bodyEl || !titleEl) return null;
    const sRect = surface.getBoundingClientRect();
    if (sRect.width < 120 || sRect.height < 120) return null;

    const sStyle = window.getComputedStyle(surface);
    const bRect = bodyEl.getBoundingClientRect();
    const bStyle = window.getComputedStyle(bodyEl);
    const tRect = titleEl.getBoundingClientRect();
    const tStyle = window.getComputedStyle(titleEl);
    const mRect = metaRowRef.current?.getBoundingClientRect();

    let promptBox: ScrapbookLayoutSnapshot['promptBox'] = null;
    const pEl = promptBoxRef.current;
    if (pEl) {
      const pRect = pEl.getBoundingClientRect();
      promptBox = {
        x: pRect.left - sRect.left,
        y: pRect.top - sRect.top,
        w: pRect.width,
        h: pRect.height,
        labelY: pRect.top - sRect.top + 14,
        textY: pRect.top - sRect.top + 40,
      };
    }

    const bodyFontPx = Number.parseFloat(bStyle.fontSize) || 21.6;
    const bodyLineH = Number.parseFloat(bStyle.lineHeight) || 36;
    const titleFontPx = Number.parseFloat(tStyle.fontSize) || 36;
    const titleLineH = Number.parseFloat(tStyle.lineHeight) || Math.round(titleFontPx * 1.375);

    const snapshot: ScrapbookLayoutSnapshot = {
      sheetW: sRect.width,
      sheetH: sRect.height,
      padX: Number.parseFloat(sStyle.paddingLeft) || 24,
      padTop: Number.parseFloat(sStyle.paddingTop) || 24,
      bodyX: bRect.left - sRect.left,
      bodyY: bRect.top - sRect.top,
      bodyW: bRect.width,
      bodyFontPx,
      bodyLineH,
      bodyFontWeight: bStyle.fontWeight || '400',
      titleX: tRect.left - sRect.left,
      titleY: tRect.top - sRect.top,
      titleW: tRect.width,
      titleFontPx,
      titleLineH,
      titleFontWeight: tStyle.fontWeight || '400',
      titleLineBottomY: tRect.bottom - sRect.top,
      dateY: mRect ? mRect.top - sRect.top : Number.parseFloat(sStyle.paddingTop) || 24,
      promptBox,
      outerPad: window.innerWidth < 640 ? 10 : 16,
      bodyLines: extractExactTextareaLines(bodyEl),
    };
    saveLastSheetLayout(snapshot, activePageId ?? 'draft');
    return snapshot;
  };

  const performSave = async (silent = false) => {
    if (saving) return;
    setSaving(true);
    if (!silent) {
      setErrorMsg('');
      setSaveMsg('');
    }
    try {
      const existing = activePageId ? pages.find((p) => p.id === activePageId) : undefined;
      const liveLayout = captureLayoutSnapshot();
      const lockedStickers = lockStickersVerticalPx(draft.stickers, liveLayout?.sheetH);
      const lockedPhotos = lockPhotosVerticalPx(draft.photos, liveLayout?.sheetH);
      const cleanPayload: ScrapbookPagePayload = {
        ...draft,
        journalId: activeJournalId,
        stickers: lockedStickers,
        photos: lockedPhotos,
        title: draft.title.trim() || `Page ${bookPages.length + 1}`,
        layout: liveLayout ?? draft.layout ?? null,
      };
      const saved = await onSavePage(activePageId, cleanPayload, existing?.createdAtMs);
      setActivePageId(saved.id);
      setDraft((prev) => ({
        ...prev,
        stickers: lockStickersVerticalPx(prev.stickers, liveLayout?.sheetH),
        photos: lockPhotosVerticalPx(prev.photos, liveLayout?.sheetH),
        title: prev.title.trim() ? prev.title : saved.title,
        layout: saved.layout ?? prev.layout ?? null,
      }));
      setDirty(false);
      setSaveMsg(silent ? 'Autosaved' : 'Saved in your book');
      if (!silent) {
        unlockAudio();
        playGlassChime('gratitude');
      }
      window.setTimeout(() => setSaveMsg(''), 2600);
    } catch (err) {
      if (!silent) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not save this page right now.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => performSave(false);

  const historySyncStateRef = useRef({
    dirty,
    draft,
    saving,
    showCover,
    showShelf,
    viewTab,
    performSave,
    captureLayoutSnapshot,
    hasContent,
  });
  historySyncStateRef.current = {
    dirty,
    draft,
    saving,
    showCover,
    showShelf,
    viewTab,
    performSave,
    captureLayoutSnapshot,
    hasContent,
  };

  useEffect(() => {
    if (!onRegisterHistorySync) return;
    onRegisterHistorySync((sub, tab) => {
      const s = historySyncStateRef.current;
      const targetSub: ScrapbookSubView = sub ?? 'cover';
      const leavingOpenPage =
        s.viewTab === 'book' &&
        !s.showShelf &&
        !s.showCover &&
        (tab !== 'book' || targetSub !== 'page');

      if (leavingOpenPage) {
        const snap = s.captureLayoutSnapshot();
        if (snap) setDraft((prev) => ({ ...prev, layout: snap }));
        if (s.dirty && s.hasContent(s.draft) && !s.saving) {
          void s.performSave(true);
        }
        setDrawActive(false);
        setSelectedStickerId(null);
        setSelectedPhotoId(null);
      }

      setViewTab(tab);
      if (targetSub === 'shelf') {
        setOpenCreatorOnShelf(false);
        setShowShelf(true);
      } else if (targetSub === 'page') {
        setShowShelf(false);
        setOpenCreatorOnShelf(false);
        setShowCover(false);
      } else {
        setShowShelf(false);
        setOpenCreatorOnShelf(false);
        setShowCover(true);
      }
    });
    return () => {
      onRegisterHistorySync(null);
    };
  }, [onRegisterHistorySync]);

  const handleDownloadPdf = async () => {
    setExportingPdf(true);
    setErrorMsg('');
    try {
      if (typeof document !== 'undefined' && 'fonts' in document) {
        try {
          await document.fonts.ready;
        } catch {
          // proceed with available fonts
        }
      }
      const liveLayout = captureLayoutSnapshot();
      const effectiveLayout = liveLayout ?? draft.layout ?? null;
      const lockedDraftStickers = lockStickersVerticalPx(draft.stickers, effectiveLayout?.sheetH);
      const lockedDraftPhotos = lockPhotosVerticalPx(draft.photos, effectiveLayout?.sheetH);
      const targetId = activePageId ?? 'draft';
      const mergedPages = [...bookPages];
      if (hasContent(draft)) {
        const draftEntry = {
          id: targetId,
          title: draft.title.trim() || `Page ${mergedPages.length + 1}`,
          sessionId: draft.sessionId,
          dateIso: draft.dateIso,
          moodLabel: draft.moodLabel,
          freeWrite: draft.freeWrite,
          promptQuestion: draft.promptQuestion,
          answer: draft.answer,
          paper: draft.paper,
          cover: draft.cover,
          font: draft.font,
          frame: draft.frame,
          photos: lockedDraftPhotos,
          stickers: lockedDraftStickers,
          extraSheets: draft.extraSheets ?? [],
          drawingDataUrl: draft.drawingDataUrl,
          photoLayout: draft.photoLayout,
          layout: effectiveLayout,
        };
        const existingIdx = activePageId ? mergedPages.findIndex((p) => p.id === activePageId) : -1;
        if (existingIdx >= 0) {
          mergedPages[existingIdx] = { ...mergedPages[existingIdx], ...draftEntry };
        } else {
          mergedPages.push({
            ...draftEntry,
            createdAtMs: Date.now(),
            updatedAtMs: Date.now(),
          });
        }
      }
      const coverPalette =
        COVER_PALETTES.find((p) => p.id === activeCoverConfig.paletteId) ?? COVER_PALETTES[0];
      const safeSlug =
        activeJournalId === 'default'
          ? 'little-things-kept-close-scrapbook'
          : (activeJournal.title || 'journal')
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || 'journal';
      await exportRichScrapbookPdf({
        pages: mergedPages,
        activeLayoutOverride: effectiveLayout ? { id: targetId, layout: effectiveLayout } : null,
        coverQuote:
          SCRAPBOOK_COVER_QUOTES[activeCoverConfig.quoteIndex % SCRAPBOOK_COVER_QUOTES.length],
        coverStyle: {
          title: activeCoverConfig.title,
          bg: coverPalette.bg,
          spine: coverPalette.spine,
          text: coverPalette.text,
          muted: coverPalette.muted,
          accent: coverPalette.accent,
          showFrame: activeCoverConfig.showFrame,
        },
        filename: `${safeSlug}-${todayIso()}.pdf`,
      });
      setSaveMsg('Scrapbook PDF downloaded');
      window.setTimeout(() => setSaveMsg(''), 2600);
    } catch {
      setErrorMsg('Unable to generate the PDF right now. Please try again.');
    } finally {
      setExportingPdf(false);
    }
  };

  const switchToPage = async (page: DecryptedScrapbookPage) => {
    if (page.id === activePageId) return;
    if (dirty && hasContent(draft) && !saving) {
      await performSave(true);
    }
    loadPage(page);
  };

  const startNewPageSafely = async () => {
    if (dirty && hasContent(draft) && !saving) {
      await performSave(true);
    }
    handleNewPage();
  };

  // Gentle debounced autosave so your words & photos never vanish
  useEffect(() => {
    if (!dirty || saving || !hasContent(draft)) return;
    const timer = window.setTimeout(() => {
      void performSave(true);
    }, 2800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, draft]);

  // Warn before closing tab if changes are still unsaved
  useEffect(() => {
    if (!dirty || !hasContent(draft)) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty, draft]);

  // Cmd/Ctrl+S saves the current scrapbook page immediately
  useEffect(() => {
    if (viewTab !== 'book') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void performSave(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewTab, draft, activePageId, saving]);

  const syncAllTextareaHeights = () => {
    const surface = bookSurfaceRef.current;
    if (!surface) return;
    const scrollY = window.scrollY;

    const resizeEl = (el: HTMLTextAreaElement, minHeight: number) => {
      el.style.height = 'auto';
      const nextHeight = Math.max(minHeight, el.scrollHeight);
      el.style.height = `${nextHeight}px`;
    };

    if (bodyTextareaRef.current) {
      resizeEl(bodyTextareaRef.current, 340);
    }
    const extraEls = surface.querySelectorAll<HTMLTextAreaElement>(
      'textarea[data-extra-sheet-textarea="true"]',
    );
    extraEls.forEach((el) => resizeEl(el, 280));

    if (Math.abs(window.scrollY - scrollY) > 1) {
      window.scrollTo({ top: scrollY });
    }
  };

  // Auto-expand writing sheets so text never scrolls independently under stickers on mobile
  useLayoutEffect(() => {
    if (viewTab !== 'book' || showCover) return;
    const surface = bookSurfaceRef.current;
    if (!surface) return;

    const needsLock =
      draft.stickers.some((s) => typeof s.yPx !== 'number' || !Number.isFinite(s.yPx)) ||
      draft.photos.some(
        (p) => p.placement === 'canvas' && (typeof p.yPx !== 'number' || !Number.isFinite(p.yPx)),
      );
    if (needsLock) {
      const rectH = surface.getBoundingClientRect().height;
      if (rectH > 120) {
        setDraft((prev) => ({
          ...prev,
          stickers: lockStickersVerticalPx(prev.stickers, rectH),
          photos: lockPhotosVerticalPx(prev.photos, rectH),
        }));
      }
    }

    syncAllTextareaHeights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewTab, showCover, activePageId, draft.answer, draft.extraSheets, draft.font, draft.freeWrite]);

  useEffect(() => {
    if (viewTab !== 'book' || showCover) return;
    let rafId = 0;
    const scheduleSync = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncAllTextareaHeights);
    };
    window.addEventListener('resize', scheduleSync);
    if (document.fonts && 'ready' in document.fonts) {
      void document.fonts.ready.then(scheduleSync);
    }
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleSync);
    };
  }, [viewTab, showCover, activePageId]);

  const handleDeleteCurrent = async () => {
    if (!activePageId) {
      handleNewPage();
      return;
    }
    setSaving(true);
    try {
      const deletedId = activePageId;
      await onDeletePage(deletedId);
      const remaining = bookPages.filter((p) => p.id !== deletedId);
      if (remaining.length > 0) {
        loadPage(remaining[remaining.length - 1]);
      } else {
        handleNewPage();
      }
      setConfirmDelete(false);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg('');
    try {
      const dataUrl = await compressPhotoToDataUrl(file, 760, 0.74);
      const washiPalette: WashiStyle[] = ['gold', 'lavender', 'sage', 'blush'];
      const photo: ScrapbookPhoto = {
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dataUrl,
        caption: '',
        x: 0,
        y: 0,
        rotate: draft.photos.length % 2 === 0 ? -0.8 : 0.8,
        washi: washiPalette[draft.photos.length % washiPalette.length],
        frame: 'clean',
        align: 'center',
        widthPct: 60,
      };
      updateDraft({
        photos: [...draft.photos, photo],
      });
      setToolTab('photos');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add that photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Clean up any lingering window photo drag listeners on unmount
  useEffect(() => {
    return () => {
      dragPhotoRef.current?.cleanup?.();
    };
  }, []);

  const snapPhotoToFlow = (photo: ScrapbookPhoto, align: PhotoAlign) => {
    const surface = bookSurfaceRef.current;
    const outerEl = surface?.querySelector(
      `[data-photo-outer="${photo.id}"]`,
    ) as HTMLElement | null;
    let nextWidthPct = Math.max(25, Math.min(100, Math.round(photo.widthPct ?? 60)));
    if (photo.placement === 'canvas' && surface && outerEl) {
      const sStyle = window.getComputedStyle(surface);
      const padX = Number.parseFloat(sStyle.paddingLeft) || 24;
      const bodyW = Math.max(180, surface.getBoundingClientRect().width - padX * 2);
      nextWidthPct = Math.max(
        25,
        Math.min(100, Math.round((outerEl.getBoundingClientRect().width / bodyW) * 100)),
      );
    }
    setDraft((prev) => ({
      ...prev,
      stickers: lockStickersVerticalPx(prev.stickers),
      photos: lockPhotosVerticalPx(prev.photos).map((p) =>
        p.id === photo.id
          ? { ...p, placement: 'end', align, widthPct: nextWidthPct, x: 0, y: 0, yPx: undefined }
          : p,
      ),
    }));
    setDirty(true);
    setSaveMsg('');
    window.requestAnimationFrame(() => {
      const snap = captureLayoutSnapshot();
      if (snap) setDraft((prev) => ({ ...prev, layout: snap }));
    });
  };

  const startPhotoDrag = (e: ReactPointerEvent, photo: ScrapbookPhoto, forceTouchDrag = false) => {
    if (drawActive) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const container = bookSurfaceRef.current;
    if (!container) return;
    const target = e.target as HTMLElement;
    if (!forceTouchDrag && target.closest('button, input, textarea, [role="button"]')) return;

    // On touch devices, only hijack drag when already selected (or pressing the Move button)
    // so normal vertical page scrolling still feels effortless.
    if (e.pointerType === 'touch' && !forceTouchDrag && selectedPhotoId !== photo.id) {
      return;
    }

    const outerEl = (e.currentTarget as HTMLElement).closest(
      '[data-photo-outer]',
    ) as HTMLElement | null;
    if (!outerEl) return;

    const sRect = container.getBoundingClientRect();
    const oRect = outerEl.getBoundingClientRect();
    if (sRect.width === 0 || sRect.height === 0) return;

    const wasCanvas = photo.placement === 'canvas';
    const origX = wasCanvas ? photo.x : ((oRect.left - sRect.left) / sRect.width) * 100;
    const origYPx =
      wasCanvas && typeof photo.yPx === 'number' && Number.isFinite(photo.yPx)
        ? photo.yPx
        : wasCanvas && Number.isFinite(photo.y) && photo.y > 0
          ? (photo.y / 100) * sRect.height
          : oRect.top - sRect.top;
    const origWidthPct = wasCanvas
      ? Math.max(18, Math.min(100, photo.widthPct ?? 45))
      : Math.max(18, Math.min(100, Math.round((oRect.width / sRect.width) * 1000) / 10));

    e.stopPropagation();
    if (e.pointerType === 'mouse' || forceTouchDrag) {
      e.preventDefault();
    }

    setSelectedPhotoId(photo.id);
    setSelectedStickerId(null);

    dragPhotoRef.current?.cleanup?.();

    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const pointerId = e.pointerId;
    const boxW = oRect.width;
    const boxH = oRect.height;

    const onWindowMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const state = dragPhotoRef.current;
      if (!state) return;

      const dx = ev.clientX - state.startClientX;
      const dy = ev.clientY - state.startClientY;

      // Require a tiny movement before lifting a flow photo into free-move mode
      if (!state.wasCanvas && !state.promoted && Math.hypot(dx, dy) < 4) {
        return;
      }
      state.promoted = true;

      const liveRect = container.getBoundingClientRect();
      if (liveRect.width === 0 || liveRect.height === 0) return;

      const minXPx = 0;
      const maxXPx = Math.max(0, liveRect.width - Math.min(boxW, liveRect.width * 0.85));
      const origXPx = (state.origX / 100) * liveRect.width;
      const nextXPx = Math.max(minXPx, Math.min(maxXPx, origXPx + dx));
      const nextX = (nextXPx / liveRect.width) * 100;

      const maxYPx = Math.max(0, liveRect.height - Math.min(boxH, 120));
      const nextYPx = Math.round(Math.max(8, Math.min(maxYPx, state.origYPx + dy)));
      const nextY = (nextYPx / liveRect.height) * 100;

      setDraft((prev) => ({
        ...prev,
        stickers: lockStickersVerticalPx(prev.stickers, liveRect.height),
        photos: lockPhotosVerticalPx(prev.photos, liveRect.height).map((p) =>
          p.id === state.id
            ? {
                ...p,
                placement: 'canvas',
                x: nextX,
                y: nextY,
                yPx: nextYPx,
                widthPct: state.origWidthPct,
              }
            : p,
        ),
      }));
      setDirty(true);
      setSaveMsg('');
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
    };

    const onWindowUp = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const wasPromoted = Boolean(dragPhotoRef.current?.promoted);
      cleanup();
      dragPhotoRef.current = null;
      if (wasPromoted) {
        window.requestAnimationFrame(() => {
          const snap = captureLayoutSnapshot();
          if (snap) {
            setDraft((prev) => ({ ...prev, layout: snap }));
          }
        });
      }
    };

    dragPhotoRef.current = {
      id: photo.id,
      startClientX,
      startClientY,
      origX,
      origYPx,
      origWidthPct,
      wasCanvas,
      promoted: wasCanvas,
      cleanup,
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
  };

  const startPhotoResize = (
    e: ReactPointerEvent,
    photo: ScrapbookPhoto,
    corner: 'tl' | 'tr' | 'bl' | 'br',
  ) => {
    const wrapper = (e.currentTarget as HTMLElement).closest('[data-photo-box="true"]') as HTMLElement | null;
    const outerEl = (e.currentTarget as HTMLElement).closest('[data-photo-outer]') as HTMLElement | null;
    const surface = bookSurfaceRef.current;
    if (!wrapper || !outerEl || !surface) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const sRect = surface.getBoundingClientRect();
    const oRect = outerEl.getBoundingClientRect();
    const rect = wrapper.getBoundingClientRect();
    const imgEl = wrapper.querySelector('img');
    const imgRect = imgEl?.getBoundingClientRect();
    const imgAspect =
      imgEl && imgEl.naturalWidth > 0 ? imgEl.naturalHeight / imgEl.naturalWidth : 0.75;
    const startExtraH = Math.max(0, oRect.height - (imgRect?.height ?? oRect.height));
    const isCanvas = photo.placement === 'canvas';
    const align: PhotoAlign = photo.align ?? 'center';

    let anchorX = rect.left + rect.width / 2;
    let anchorY = rect.top + rect.height / 2;
    if (isCanvas) {
      // Pin opposite corner so freely moved photos resize naturally from any corner
      anchorX = corner === 'tl' || corner === 'bl' ? oRect.right : oRect.left;
      anchorY = corner === 'tl' || corner === 'tr' ? oRect.bottom : oRect.top;
    } else if (align === 'left' && (corner === 'tr' || corner === 'br')) {
      anchorX = rect.left;
      anchorY = corner === 'tr' ? rect.bottom : rect.top;
    } else if (align === 'right' && (corner === 'tl' || corner === 'bl')) {
      anchorX = rect.right;
      anchorY = corner === 'tl' ? rect.bottom : rect.top;
    }
    const startDist = Math.max(24, Math.hypot(e.clientX - anchorX, e.clientY - anchorY));
    dragPhotoResizeRef.current = {
      id: photo.id,
      corner,
      isCanvas,
      sheetW: sRect.width,
      sheetH: sRect.height,
      anchorX,
      anchorY,
      startDist,
      startWidthPct: photo.widthPct ?? (isCanvas ? 45 : 60),
      startBoxW: oRect.width,
      startBoxH: oRect.height,
      startExtraH,
      imgAspect,
      origLeftPx: oRect.left - sRect.left,
      origTopPx: oRect.top - sRect.top,
    };
    setSelectedPhotoId(photo.id);
    setSelectedStickerId(null);
  };

  const onPhotoResizeMove = (e: ReactPointerEvent) => {
    const state = dragPhotoResizeRef.current;
    if (!state) return;
    const dist = Math.hypot(e.clientX - state.anchorX, e.clientY - state.anchorY);
    const ratio = dist / state.startDist;
    const minWidth = state.isCanvas ? 18 : 25;
    const nextWidth = Math.max(minWidth, Math.min(100, Math.round(state.startWidthPct * ratio)));

    setDraft((prev) => ({
      ...prev,
      stickers: lockStickersVerticalPx(prev.stickers, state.sheetH),
      photos: lockPhotosVerticalPx(prev.photos, state.sheetH).map((p) => {
        if (p.id !== state.id) return p;
        if (!state.isCanvas || state.sheetW <= 0) {
          return { ...p, widthPct: nextWidth };
        }
        const scale = nextWidth / Math.max(state.startWidthPct, 1);
        const newBoxW = state.startBoxW * scale;
        const newBoxH = Math.max(40, (newBoxW - 12) * state.imgAspect + state.startExtraH);
        const origRight = state.origLeftPx + state.startBoxW;
        const origBottom = state.origTopPx + state.startBoxH;
        const nextLeftPx =
          state.corner === 'tl' || state.corner === 'bl' ? origRight - newBoxW : state.origLeftPx;
        const nextTopPx =
          state.corner === 'tl' || state.corner === 'tr' ? origBottom - newBoxH : state.origTopPx;
        const clampedLeft = Math.max(0, Math.min(state.sheetW - 60, nextLeftPx));
        const clampedTop = Math.round(Math.max(8, Math.min(state.sheetH - 60, nextTopPx)));
        return {
          ...p,
          widthPct: nextWidth,
          x: (clampedLeft / state.sheetW) * 100,
          yPx: clampedTop,
          y: state.sheetH > 0 ? (clampedTop / state.sheetH) * 100 : p.y,
        };
      }),
    }));
    setDirty(true);
    setSaveMsg('');
  };

  const endPhotoResize = () => {
    dragPhotoResizeRef.current = null;
    const snap = captureLayoutSnapshot();
    if (snap) {
      setDraft((prev) => ({ ...prev, layout: snap }));
    }
  };

  const addExtraSheet = (kind: 'ruled' | 'blank') => {
    unlockAudio();
    playPaperRustle();
    const sheet: ScrapbookExtraSheet = {
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind,
      text: '',
    };
    updateDraft({
      extraSheets: [...(draft.extraSheets ?? []), sheet],
    });
  };

  const updateExtraSheet = (sheetId: string, text: string) => {
    updateDraft({
      extraSheets: (draft.extraSheets ?? []).map((s) => (s.id === sheetId ? { ...s, text } : s)),
    });
  };

  const removeExtraSheet = (sheetId: string) => {
    updateDraft({
      extraSheets: (draft.extraSheets ?? []).filter((s) => s.id !== sheetId),
    });
  };

  const addSticker = (kind: StickerKind) => {
    setDrawActive(false);
    const count = draft.stickers.length;
    const sheetH = bookSurfaceRef.current?.getBoundingClientRect().height || 580;
    const yPct = 12 + ((count * 17) % 64);
    const yPx = Math.round((yPct / 100) * Math.min(sheetH, 760));
    const sticker: ScrapbookSticker = {
      id: `st-${Date.now()}-${count}`,
      kind,
      page: stickerTargetPage,
      x: 10 + ((count * 13) % 68),
      y: yPct,
      yPx,
      rotate: ((count % 5) - 2) * 5,
      scale: 1,
    };
    updateDraft({ stickers: [...lockStickersVerticalPx(draft.stickers, sheetH), sticker] });
    setSelectedStickerId(sticker.id);
    setSelectedPhotoId(null);
  };

  const startStickerDrag = (
    e: ReactPointerEvent,
    sticker: ScrapbookSticker,
  ) => {
    if (drawActive) return;
    const container = bookSurfaceRef.current;
    if (!container) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, [role="button"]')) return;

    const rect = container.getBoundingClientRect();
    const origYPx =
      typeof sticker.yPx === 'number' && Number.isFinite(sticker.yPx)
        ? sticker.yPx
        : (sticker.y / 100) * rect.height;

    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStickerRef.current = {
      id: sticker.id,
      container,
      startX: e.clientX,
      startY: e.clientY,
      origX: sticker.x,
      origY: sticker.y,
      origYPx,
    };
    setSelectedStickerId(sticker.id);
    setSelectedPhotoId(null);
  };

  const onStickerDragMove = (e: ReactPointerEvent) => {
    const state = dragStickerRef.current;
    if (!state) return;
    const rect = state.container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dxPct = ((e.clientX - state.startX) / rect.width) * 100;
    const nextX = Math.max(0, Math.min(90, state.origX + dxPct));
    const maxYPx = Math.max(0, rect.height - 48);
    const nextYPx = Math.round(
      Math.max(0, Math.min(maxYPx, state.origYPx + (e.clientY - state.startY))),
    );
    const nextY = (nextYPx / rect.height) * 100;

    setDraft((prev) => ({
      ...prev,
      stickers: lockStickersVerticalPx(prev.stickers, rect.height).map((s) =>
        s.id === state.id ? { ...s, x: nextX, y: nextY, yPx: nextYPx } : s,
      ),
    }));
    setDirty(true);
    setSaveMsg('');
  };

  const endStickerDrag = () => {
    dragStickerRef.current = null;
    const snap = captureLayoutSnapshot();
    if (snap) {
      setDraft((prev) => ({ ...prev, layout: snap }));
    }
  };

  const startStickerResize = (
    e: ReactPointerEvent,
    sticker: ScrapbookSticker,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const wrapper = (e.currentTarget as HTMLElement).closest('[data-sticker-box="true"]') as HTMLElement | null;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const startDist = Math.max(12, Math.hypot(e.clientX - centerX, e.clientY - centerY));
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStickerResizeRef.current = {
      id: sticker.id,
      centerX,
      centerY,
      startDist,
      startScale: sticker.scale || 1,
    };
    setSelectedStickerId(sticker.id);
    setSelectedPhotoId(null);
  };

  const onStickerResizeMove = (e: ReactPointerEvent) => {
    const state = dragStickerResizeRef.current;
    if (!state) return;
    const dist = Math.hypot(e.clientX - state.centerX, e.clientY - state.centerY);
    const ratio = dist / state.startDist;
    const nextScale = Math.max(0.45, Math.min(3.2, Number((state.startScale * ratio).toFixed(2))));
    updateDraft({
      stickers: draft.stickers.map((s) =>
        s.id === state.id ? { ...s, scale: nextScale } : s,
      ),
    });
  };

  const endStickerResize = () => {
    dragStickerResizeRef.current = null;
    const snap = captureLayoutSnapshot();
    if (snap) {
      setDraft((prev) => ({ ...prev, layout: snap }));
    }
  };

  const paperTheme = PAPER_OPTIONS.find((p) => p.id === draft.paper) ?? PAPER_OPTIONS[0];
  const coverTheme = COVER_OPTIONS.find((c) => c.id === draft.cover) ?? COVER_OPTIONS[0];
  const fontOption = FONT_OPTIONS.find((f) => f.id === draft.font) ?? FONT_OPTIONS[0];
  const currentSession =
    JOURNAL_SESSIONS.find((s) => s.id === draft.sessionId) ?? JOURNAL_SESSIONS[0];

  const activeIdx = activePageId ? bookPages.findIndex((p) => p.id === activePageId) : -1;
  const pageNumberLabel =
    activeIdx >= 0
      ? `Page ${activeIdx + 1} of ${bookPages.length}`
      : `New Page · #${bookPages.length + 1}`;

  const extraSheets = draft.extraSheets ?? [];

  const frameStyle =
    draft.frame === 'gold-rule'
      ? { border: `1px solid ${paperTheme.isDark ? 'rgba(231,201,126,0.28)' : 'rgba(176,137,59,0.28)'}` }
      : draft.frame === 'stitch'
        ? { border: `1.5px dashed ${paperTheme.isDark ? 'rgba(231,201,126,0.34)' : 'rgba(130,112,92,0.3)'}` }
        : { border: '1px solid transparent' };

  const renderCornerMarks = () => {
    if (draft.frame !== 'botanical') return null;
    const stroke = paperTheme.isDark ? 'rgba(231,201,126,0.36)' : 'rgba(176,137,59,0.42)';
    return (
      <>
        <svg viewBox="0 0 28 28" className="w-6 h-6 absolute top-3 left-3 pointer-events-none" fill="none">
          <path d="M2 22 L2 4 Q2 2 4 2 L22 2" stroke={stroke} strokeWidth="1.2" />
          <circle cx="6" cy="6" r="1.4" fill={stroke} />
        </svg>
        <svg viewBox="0 0 28 28" className="w-6 h-6 absolute top-3 right-3 rotate-90 pointer-events-none" fill="none">
          <path d="M2 22 L2 4 Q2 2 4 2 L22 2" stroke={stroke} strokeWidth="1.2" />
          <circle cx="6" cy="6" r="1.4" fill={stroke} />
        </svg>
        <svg viewBox="0 0 28 28" className="w-6 h-6 absolute bottom-3 left-3 -rotate-90 pointer-events-none" fill="none">
          <path d="M2 22 L2 4 Q2 2 4 2 L22 2" stroke={stroke} strokeWidth="1.2" />
          <circle cx="6" cy="6" r="1.4" fill={stroke} />
        </svg>
        <svg viewBox="0 0 28 28" className="w-6 h-6 absolute bottom-3 right-3 rotate-180 pointer-events-none" fill="none">
          <path d="M2 22 L2 4 Q2 2 4 2 L22 2" stroke={stroke} strokeWidth="1.2" />
          <circle cx="6" cy="6" r="1.4" fill={stroke} />
        </svg>
      </>
    );
  };

  const renderPhotoCard = (photo: ScrapbookPhoto, isCanvas = false) => {
    const washi = WASHI_OPTIONS.find((w) => w.id === photo.washi) ?? WASHI_OPTIONS[0];
    const pFrame: PhotoFrameStyle = photo.frame ?? 'clean';
    const align: PhotoAlign = photo.align ?? 'center';
    const widthPct = Math.max(isCanvas ? 18 : 25, Math.min(100, photo.widthPct ?? (isCanvas ? 45 : 60)));
    const alignClass =
      align === 'left' ? 'mr-auto' : align === 'right' ? 'ml-auto' : 'mx-auto';
    const wrapperClass =
      pFrame === 'polaroid'
        ? 'bg-[#fffdf9] p-2.5 pb-4 rounded-[3px] shadow-[0_12px_26px_rgba(32,24,16,0.14)] border border-[#26211c]/10'
        : pFrame === 'mat'
          ? 'bg-[#f6f1e7] p-2 rounded-lg shadow-[0_8px_22px_rgba(32,24,16,0.10)] border border-[#b0893b]/20'
          : 'rounded-xl';

    const updatePhoto = (patch: Partial<ScrapbookPhoto>) => {
      updateDraft({
        photos: draft.photos.map((p) => (p.id === photo.id ? { ...p, ...patch } : p)),
      });
    };

    const photoSelected = selectedPhotoId === photo.id && !drawActive;
    const handleClass =
      'absolute w-3.5 h-3.5 rounded-full bg-[#fdfbf7] border-[1.5px] border-[#b0893b] shadow-sm transition-opacity touch-none z-20';

    const topStyle =
      typeof photo.yPx === 'number' && Number.isFinite(photo.yPx)
        ? `${photo.yPx}px`
        : `${photo.y}%`;

    return (
      <div
        key={photo.id}
        data-photo-outer={photo.id}
        style={
          isCanvas
            ? { left: `${photo.x}%`, top: topStyle, width: `${widthPct}%` }
            : { width: `${widthPct}%` }
        }
        className={
          isCanvas
            ? `absolute max-w-full ${photoSelected ? 'z-[35]' : 'z-20'}`
            : `max-w-full transition-[margin] duration-150 ${alignClass}`
        }
      >
        <figure
          onClick={(e) => {
            e.stopPropagation();
            if (!drawActive) {
              setSelectedPhotoId(photo.id);
              setSelectedStickerId(null);
            }
          }}
          onPointerDown={(e) => startPhotoDrag(e, photo)}
          style={{ transform: pFrame === 'clean' ? undefined : `rotate(${photo.rotate}deg)` }}
          className={`relative group transition-transform ${wrapperClass} ${
            drawActive
              ? 'pointer-events-none'
              : photoSelected
                ? 'cursor-grab active:cursor-grabbing touch-none'
                : 'cursor-grab active:cursor-grabbing'
          }`}
        >
          {photo.washi !== 'none' && pFrame !== 'clean' && (
            <div
              aria-hidden="true"
              style={{ background: washi.css }}
              className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 -rotate-2 rounded-[1px] shadow-sm opacity-90 pointer-events-none z-10"
            />
          )}

          <div data-photo-box="true" className="relative">
            {/* Border highlight on hover or selection — matches sticker resize UX */}
            {!drawActive && (
              <div
                aria-hidden="true"
                className={`absolute -inset-1 rounded-xl border transition-opacity pointer-events-none z-10 ${
                  photoSelected
                    ? 'border-[#b0893b]/80 opacity-100'
                    : 'border-[#b0893b]/45 border-dashed opacity-0 group-hover:opacity-100'
                }`}
              />
            )}

            <img
              src={photo.dataUrl}
              alt={photo.caption || 'Scrapbook keepsake photo'}
              draggable={false}
              className={`w-full h-auto block select-none ${
                pFrame === 'clean'
                  ? 'rounded-xl shadow-[0_10px_24px_rgba(32,24,16,0.12)]'
                  : 'rounded-[2px]'
              }`}
            />

            {/* 4 Corner Resize Handles with native diagonal arrow cursors */}
            {!drawActive && (
              <>
                <span
                  role="button"
                  aria-label="Resize photo from top-left"
                  title="Drag corner to resize"
                  onPointerDown={(e) => startPhotoResize(e, photo, 'tl')}
                  onPointerMove={onPhotoResizeMove}
                  onPointerUp={endPhotoResize}
                  onPointerCancel={endPhotoResize}
                  className={`${handleClass} -top-2 -left-2 cursor-nwse-resize ${
                    photoSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                />
                <span
                  role="button"
                  aria-label="Resize photo from top-right"
                  title="Drag corner to resize"
                  onPointerDown={(e) => startPhotoResize(e, photo, 'tr')}
                  onPointerMove={onPhotoResizeMove}
                  onPointerUp={endPhotoResize}
                  onPointerCancel={endPhotoResize}
                  className={`${handleClass} -top-2 -right-2 cursor-nesw-resize ${
                    photoSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                />
                <span
                  role="button"
                  aria-label="Resize photo from bottom-left"
                  title="Drag corner to resize"
                  onPointerDown={(e) => startPhotoResize(e, photo, 'bl')}
                  onPointerMove={onPhotoResizeMove}
                  onPointerUp={endPhotoResize}
                  onPointerCancel={endPhotoResize}
                  className={`${handleClass} -bottom-2 -left-2 cursor-nesw-resize ${
                    photoSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                />
                <span
                  role="button"
                  aria-label="Resize photo from bottom-right"
                  title="Drag corner to resize"
                  onPointerDown={(e) => startPhotoResize(e, photo, 'br')}
                  onPointerMove={onPhotoResizeMove}
                  onPointerUp={endPhotoResize}
                  onPointerCancel={endPhotoResize}
                  className={`${handleClass} -bottom-2 -right-2 cursor-nwse-resize ${
                    photoSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                />
              </>
            )}
          </div>

          <figcaption className={pFrame === 'clean' ? 'mt-2 px-1' : 'mt-2'}>
            <input
              type="text"
              value={photo.caption}
              maxLength={80}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => updatePhoto({ caption: e.target.value })}
              placeholder="Write a caption…"
              style={{
                fontFamily: fontOption.family,
                color: pFrame === 'polaroid' || pFrame === 'mat' ? '#3a322a' : paperTheme.muted,
              }}
              className="w-full bg-transparent text-center text-base focus:outline-none placeholder:opacity-50"
            />
          </figcaption>

          {/* Compact move, alignment, size readout, frame, tape, and remove controls */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className={`mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[10px] transition-opacity ${
              photoSelected
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
          >
            <button
              type="button"
              aria-label="Drag to move photo anywhere on page"
              title="Drag to move anywhere"
              onPointerDown={(e) => startPhotoDrag(e, photo, true)}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full cursor-grab active:cursor-grabbing touch-none ${
                isCanvas
                  ? 'bg-[#faf2de] text-[#6f521a] ring-1 ring-[#b0893b]/40'
                  : 'bg-[#26211c]/8 text-[#4f473e] hover:bg-[#26211c]/15'
              }`}
            >
              <Move className="w-2.5 h-2.5" />
              {isCanvas ? 'Moving freely' : 'Move'}
            </button>

            <div className="inline-flex items-center rounded-full bg-[#26211c]/8 p-0.5">
              {(
                [
                  { id: 'left' as PhotoAlign, label: 'Align left', icon: AlignLeft },
                  { id: 'center' as PhotoAlign, label: 'Align center', icon: AlignCenter },
                  { id: 'right' as PhotoAlign, label: 'Align right', icon: AlignRight },
                ]
              ).map((opt) => {
                const Icon = opt.icon;
                const active = !isCanvas && align === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={isCanvas ? `Snap photo ${opt.id}` : opt.label}
                    title={isCanvas ? `Snap back to ${opt.id}` : opt.label}
                    onClick={() => snapPhotoToFlow(photo, opt.id)}
                    className={`p-1 rounded-full cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#faf2de] text-[#6f521a] shadow-xs'
                        : 'text-[#4f473e] hover:text-[#26211c]'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                  </button>
                );
              })}
            </div>

            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#26211c]/8 text-[#4f473e] tabular-nums">
              {Math.round(widthPct)}%
            </span>

            <button
              type="button"
              onClick={() => {
                const order: PhotoFrameStyle[] = ['clean', 'mat', 'polaroid'];
                const next = order[(order.indexOf(pFrame) + 1) % order.length];
                updatePhoto({ frame: next });
              }}
              className="px-2 py-0.5 rounded-full bg-[#26211c]/8 text-[#4f473e] hover:bg-[#26211c]/15 cursor-pointer"
            >
              Frame: {pFrame}
            </button>

            {pFrame !== 'clean' && (
              <button
                type="button"
                onClick={() => {
                  const idx = WASHI_OPTIONS.findIndex((w) => w.id === photo.washi);
                  const next = WASHI_OPTIONS[(idx + 1) % WASHI_OPTIONS.length].id;
                  updatePhoto({ washi: next });
                }}
                className="px-2 py-0.5 rounded-full bg-[#26211c]/8 text-[#4f473e] hover:bg-[#26211c]/15 cursor-pointer"
              >
                Tape
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                updateDraft({
                  photos: draft.photos.filter((p) => p.id !== photo.id),
                });
                if (selectedPhotoId === photo.id) setSelectedPhotoId(null);
              }}
              aria-label="Remove photo"
              className="px-2 py-0.5 rounded-full bg-[#9c3d32]/12 text-[#9c3d32] hover:bg-[#9c3d32]/20 cursor-pointer"
            >
              Remove
            </button>
          </div>
        </figure>
      </div>
    );
  };

  const flowPhotos = draft.photos.filter((p) => p.placement !== 'canvas');
  const canvasPhotos = draft.photos.filter((p) => p.placement === 'canvas');

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 space-y-7">
      {/* Header + 3 quiet sub-tabs inside Scrapbook */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-xs text-[#655d54] dark:text-[#aba195]">
            Private keepsake · Encrypted on your device
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#26211c] dark:text-[#f1ebe1]">
            {viewTab === 'book'
              ? showShelf
                ? 'My Journals'
                : activeJournal.title || 'My Scrapbook'
              : viewTab === 'letter'
                ? 'Letter to Future Me'
                : 'My 2027 Firsts'}
          </h1>
          {viewTab === 'book' && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <button
                type="button"
                onClick={() => {
                  if (showShelf && !openCreatorOnShelf) {
                    setShowShelf(false);
                    onSubViewChange?.(showCover ? 'cover' : 'page', 'book', 'replace');
                  } else {
                    setOpenCreatorOnShelf(false);
                    setShowShelf(true);
                    onSubViewChange?.('shelf', 'book', showShelf ? 'replace' : 'push');
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                  showShelf && !openCreatorOnShelf
                    ? 'bg-[#26211c] text-[#faf6ef] border-[#26211c] dark:bg-[#e7c97e] dark:text-[#161311] dark:border-[#e7c97e]'
                    : 'border-[#26211c]/14 dark:border-[#f1ebe1]/16 text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1]'
                }`}
              >
                <Library className="w-3.5 h-3.5" />
                All journals ({allJournals.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenCreatorOnShelf(true);
                  setShowShelf(true);
                  onSubViewChange?.('shelf', 'book', showShelf ? 'replace' : 'push');
                }}
                className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-full border border-[#b0893b]/40 dark:border-[#e7c97e]/35 bg-[#faf2de]/70 dark:bg-[#b0893b]/14 text-[#7d5e21] dark:text-[#e7c97e] hover:bg-[#faf2de] dark:hover:bg-[#b0893b]/22 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New journal
              </button>
            </div>
          )}
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#26211c]/6 dark:bg-[#f1ebe1]/10 self-start">
          {[
            { id: 'book' as ScrapbookTab, label: 'Journal Book', icon: BookOpen },
            { id: 'letter' as ScrapbookTab, label: 'Future Letters', icon: Mail },
            { id: 'firsts' as ScrapbookTab, label: '2027 Firsts', icon: ListChecks },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = viewTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (viewTab === tab.id) return;
                  if (viewTab === 'book' && !showShelf && !showCover && dirty && hasContent(draft) && !saving) {
                    const snap = captureLayoutSnapshot();
                    if (snap) setDraft((prev) => ({ ...prev, layout: snap }));
                    void performSave(true);
                  }
                  setViewTab(tab.id);
                  onSubViewChange?.(
                    showShelf ? 'shelf' : showCover ? 'cover' : 'page',
                    tab.id,
                    'push',
                  );
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#fdfbf7] dark:bg-[#2b2621] text-[#26211c] dark:text-[#f1ebe1] shadow-sm'
                    : 'text-[#655d54] dark:text-[#aba195]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {viewTab === 'letter' ? (
        <motion.div
          key="letter-view"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="py-4"
        >
          <FutureLetterCard
            letters={futureLetters}
            defaultUnlockYear={countdown.year}
            onAddLetter={onAddFutureLetter}
            onDeleteLetter={onDeleteFutureLetter}
          />
        </motion.div>
      ) : viewTab === 'firsts' ? (
        <motion.div
          key="firsts-view"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <MyFirstsPage checklist={firstsChecklist} year={2027} onChange={onUpdateFirsts} />
        </motion.div>
      ) : showShelf ? (
        <motion.div
          key={`shelf-view-${openCreatorOnShelf ? 'new' : 'browse'}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <JournalShelf
            journals={allJournals}
            activeJournalId={activeJournalId}
            pageCounts={journalPageCounts}
            initialCreating={openCreatorOnShelf}
            onSelectJournal={(id) => void handleSelectJournal(id)}
            onCreateJournal={handleCreateJournal}
            onDeleteJournal={handleDeleteJournal}
          />
        </motion.div>
      ) : showCover ? (
        <motion.div
          key={`hardcover-view-${activeJournalId}`}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <ScrapbookCoverCard
            pageCount={bookPages.length}
            photoCount={bookPages.reduce((sum, p) => sum + p.photos.length, 0)}
            config={activeCoverConfig}
            subtitle={activeJournal.subtitle}
            exportingPdf={exportingPdf}
            onConfigChange={handleActiveCoverChange}
            onOpenBook={() => {
              unlockAudio();
              playPaperRustle();
              setShowCover(false);
              onSubViewChange?.('page', 'book', 'push');
            }}
            onDownloadPdf={() => void handleDownloadPdf()}
            onBackToShelf={() => {
              setOpenCreatorOnShelf(false);
              setShowShelf(true);
              onSubViewChange?.('shelf', 'book', 'push');
            }}
          />
        </motion.div>
      ) : (
        <div className="space-y-6">
          {/* Continuous Book Pages Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 stationery-card border border-[#26211c]/8 dark:border-[#f1ebe1]/10">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const snap = captureLayoutSnapshot();
                  if (snap) setDraft((prev) => ({ ...prev, layout: snap }));
                  if (dirty && hasContent(draft) && !saving) {
                    void performSave(true);
                  }
                  unlockAudio();
                  playPaperRustle();
                  setShowCover(true);
                  onSubViewChange?.('cover', 'book', 'replace');
                }}
                title="View hardcover book cover"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border border-[#26211c]/14 dark:border-[#f1ebe1]/14 text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1] transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Cover
              </button>

              <button
                type="button"
                onClick={() => void startNewPageSafely()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full bg-[#faf2de] dark:bg-[#b0893b]/18 border border-[#b0893b]/35 text-[#6f521a] dark:text-[#e7c97e] hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add new page
              </button>

              <div className="flex items-center gap-1 text-xs text-[#655d54] dark:text-[#aba195]">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={activeIdx <= 0}
                  onClick={() => {
                    if (activeIdx > 0) void switchToPage(bookPages[activeIdx - 1]);
                  }}
                  className="p-1.5 rounded-full hover:bg-[#26211c]/6 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="tabular-nums px-1 font-medium text-[#26211c] dark:text-[#f1ebe1]">
                  {pageNumberLabel}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={activeIdx === -1 || activeIdx >= bookPages.length - 1}
                  onClick={() => {
                    if (activeIdx >= 0 && activeIdx < bookPages.length - 1) {
                      void switchToPage(bookPages[activeIdx + 1]);
                    }
                  }}
                  className="p-1.5 rounded-full hover:bg-[#26211c]/6 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                disabled={exportingPdf}
                onClick={() => void handleDownloadPdf()}
                title="Download your entire scrapbook as a PDF keepsake"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full border border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                {exportingPdf ? 'Creating PDF…' : 'Download PDF'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !drawActive;
                  setDrawActive(next);
                  if (next) setToolTab('draw');
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                  drawActive
                    ? 'border-[#b0893b] bg-[#b0893b] text-[#fffaf0]'
                    : 'border-[#26211c]/15 dark:border-[#f1ebe1]/15 text-[#26211c] dark:text-[#f1ebe1] hover:bg-[#26211c]/5'
                }`}
              >
                <PenTool className="w-3.5 h-3.5" />
                {drawActive ? 'Done drawing' : 'Draw'}
              </button>

              {saveMsg && (
                <span className="inline-flex items-center gap-1 text-xs text-[#4e6149] dark:text-[#a8bca2]">
                  <Check className="w-3.5 h-3.5" />
                  {saveMsg}
                </span>
              )}

              {activePageId && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1 text-xs text-[#655d54] hover:text-[#9c3d32] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {confirmDelete && (
                <div className="inline-flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => void handleDeleteCurrent()}
                    className="text-[#9c3d32] font-medium hover:underline cursor-pointer"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-[#655d54] cursor-pointer"
                  >
                    Keep
                  </button>
                </div>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="px-5 py-2 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-55 cursor-pointer whitespace-nowrap"
              >
                {saving ? 'Saving…' : dirty ? 'Save page *' : 'Save page'}
              </button>
            </div>
          </div>

          {/* Horizontal clickable chapter/page spine strip for your growing thick book */}
          {bookPages.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {bookPages.map((p, idx) => {
                const active = p.id === activePageId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => void switchToPage(p)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs border transition-all cursor-pointer flex items-center gap-1.5 ${
                      active
                        ? 'border-[#b0893b] bg-[#fffcf4] dark:bg-[#2a241d] text-[#26211c] dark:text-[#f1ebe1] font-medium shadow-sm'
                        : 'border-[#26211c]/8 dark:border-[#f1ebe1]/10 text-[#655d54] dark:text-[#aba195] hover:border-[#26211c]/22'
                    }`}
                  >
                    <span className="opacity-60 tabular-nums">{idx + 1}.</span>
                    <span className="max-w-[120px] truncate">{p.title || 'Untitled'}</span>
                    <span className="text-[10px] opacity-55 tabular-nums">
                      {formatShortDate(p.dateIso)}
                    </span>
                    {p.photos.length > 0 && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-[#b0893b]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-[#9c3d32] dark:text-[#f0a599] px-1" role="alert">
              {errorMsg}
            </p>
          )}

          {/* Linen-Bound Scrapbook Page Surface with gentle page-turn glide */}
          <div
            className="rounded-[26px] p-2.5 sm:p-4 shadow-[0_28px_68px_rgba(38,33,28,0.16)] transition-colors duration-300"
            style={{
              background: `linear-gradient(135deg, ${coverTheme.swatch}, ${coverTheme.spine})`,
              border: `1px solid ${coverTheme.border}`,
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activePageId ?? 'new-draft'}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                ref={bookSurfaceRef}
                onClick={() => {
                  setSelectedStickerId(null);
                  setSelectedPhotoId(null);
                }}
                style={{ backgroundColor: paperTheme.bg, color: paperTheme.text }}
                className="relative rounded-[18px] p-6 sm:p-10 lg:p-12 min-h-[580px] overflow-hidden transition-colors duration-300"
              >
              {/* Frame decoration */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-xl"
                style={frameStyle}
              />
              {renderCornerMarks()}

              {/* Drawing / Annotation Canvas Overlay (Pen, Highlighter, Glow Marker, Eraser) */}
              <ScrapbookDrawCanvas
                active={drawActive}
                tool={drawTool}
                color={drawColor}
                size={drawSize}
                initialDataUrl={draft.drawingDataUrl}
                undoSignal={undoSignal}
                clearSignal={clearSignal}
                onChange={(url) => updateDraft({ drawingDataUrl: url })}
              />

              {/* Subtle notice while drawing mode is active */}
              {drawActive && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1 rounded-full bg-[#26211c]/88 text-[#faf6ef] text-[11px] pointer-events-none">
                  Drawing mode — use the tray below to change marker, glow, or eraser
                </div>
              )}

              {/* Freely positioned photos dragged anywhere on the page */}
              {canvasPhotos.map((photo) => renderPhotoCard(photo, true))}

              {/* Draggable & Resizable keepsake stickers */}
              {draft.stickers.map((s) => {
                const selected = selectedStickerId === s.id && !drawActive;
                const safeScale = Math.max(0.45, Math.min(3.2, s.scale || 1));
                const boxSize = Math.round(48 * safeScale);
                const centerOffset = -Math.round(((safeScale - 1) * 48) / 2);
                const handleClass =
                  'absolute w-3.5 h-3.5 rounded-full bg-[#fdfbf7] border-[1.5px] border-[#b0893b] shadow-sm transition-opacity touch-none z-40';
                return (
                  <div
                    key={s.id}
                    data-sticker-box="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!drawActive) {
                        setSelectedStickerId(s.id);
                        setSelectedPhotoId(null);
                      }
                    }}
                    onPointerDown={(e) => startStickerDrag(e, s)}
                    onPointerMove={onStickerDragMove}
                    onPointerUp={endStickerDrag}
                    onPointerCancel={endStickerDrag}
                    style={{
                      left: `${s.x}%`,
                      top:
                        typeof s.yPx === 'number' && Number.isFinite(s.yPx)
                          ? `${s.yPx}px`
                          : `${s.y}%`,
                      width: `${boxSize}px`,
                      height: `${boxSize}px`,
                      marginLeft: `${centerOffset}px`,
                      marginTop: `${centerOffset}px`,
                    }}
                    className={`group absolute z-30 select-none touch-none ${
                      drawActive ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    {/* Border highlight on hover or selection */}
                    <div
                      aria-hidden="true"
                      className={`absolute -inset-1 rounded-lg border transition-opacity pointer-events-none ${
                        selected
                          ? 'border-[#b0893b]/80 opacity-100 bg-[#fffaf0]/15'
                          : 'border-[#b0893b]/45 border-dashed opacity-0 group-hover:opacity-100'
                      }`}
                    />

                    {/* Sticker graphic rotated inside the unscaled-handle container */}
                    <div
                      style={{ transform: `rotate(${s.rotate}deg)` }}
                      className="w-full h-full flex items-center justify-center pointer-events-none"
                    >
                      <ScrapbookStickerIcon kind={s.kind} className="w-full h-full drop-shadow-sm" />
                    </div>

                    {/* 4 Corner Resize Handles with native diagonal arrow cursors */}
                    {!drawActive && (
                      <>
                        <span
                          role="button"
                          aria-label="Resize sticker from top-left"
                          title="Drag corner to resize"
                          onPointerDown={(e) => startStickerResize(e, s)}
                          onPointerMove={onStickerResizeMove}
                          onPointerUp={endStickerResize}
                          onPointerCancel={endStickerResize}
                          className={`${handleClass} -top-2 -left-2 cursor-nwse-resize ${
                            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        />
                        <span
                          role="button"
                          aria-label="Resize sticker from top-right"
                          title="Drag corner to resize"
                          onPointerDown={(e) => startStickerResize(e, s)}
                          onPointerMove={onStickerResizeMove}
                          onPointerUp={endStickerResize}
                          onPointerCancel={endStickerResize}
                          className={`${handleClass} -top-2 -right-2 cursor-nesw-resize ${
                            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        />
                        <span
                          role="button"
                          aria-label="Resize sticker from bottom-left"
                          title="Drag corner to resize"
                          onPointerDown={(e) => startStickerResize(e, s)}
                          onPointerMove={onStickerResizeMove}
                          onPointerUp={endStickerResize}
                          onPointerCancel={endStickerResize}
                          className={`${handleClass} -bottom-2 -left-2 cursor-nesw-resize ${
                            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        />
                        <span
                          role="button"
                          aria-label="Resize sticker from bottom-right"
                          title="Drag corner to resize"
                          onPointerDown={(e) => startStickerResize(e, s)}
                          onPointerMove={onStickerResizeMove}
                          onPointerUp={endStickerResize}
                          onPointerCancel={endStickerResize}
                          className={`${handleClass} -bottom-2 -right-2 cursor-nwse-resize ${
                            selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        />
                      </>
                    )}

                    {/* Floating Rotate / Remove Toolbar (always crisp 1:1 scale) */}
                    {selected && (
                      <div className="absolute -top-9 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full bg-[#26211c] text-[#faf6ef] px-2 py-1 shadow-md whitespace-nowrap z-50">
                        <span className="text-[10px] tabular-nums opacity-75 pr-0.5">
                          {Math.round(safeScale * 100)}%
                        </span>
                        <button
                          type="button"
                          aria-label="Rotate sticker"
                          title="Rotate 15°"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDraft({
                              stickers: draft.stickers.map((st) =>
                                st.id === s.id ? { ...st, rotate: st.rotate + 15 } : st,
                              ),
                            });
                          }}
                          className="p-0.5 hover:text-[#e7c97e] cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label="Remove sticker"
                          title="Remove sticker"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateDraft({
                              stickers: draft.stickers.filter((st) => st.id !== s.id),
                            });
                            setSelectedStickerId(null);
                          }}
                          className="p-0.5 hover:text-[#f0a599] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Page Meta Row */}
              <div
                ref={metaRowRef}
                className="relative z-10 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3 text-xs pb-4"
                style={{ color: paperTheme.muted }}
              >
                <input
                  type="date"
                  value={draft.dateIso}
                  onChange={(e) => updateDraft({ dateIso: e.target.value })}
                  aria-label="Journal entry date"
                  className="bg-transparent focus:outline-none tabular-nums cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={draft.moodLabel || ''}
                  onChange={(e) => updateDraft({ moodLabel: e.target.value })}
                  maxLength={32}
                  placeholder="today feels like…"
                  aria-label="Mood note"
                  className="bg-transparent sm:text-right focus:outline-none w-full sm:w-44 min-w-0 placeholder:opacity-55"
                />
              </div>

              {/* Page Title in chosen handwriting font! */}
              <input
                ref={titleInputRef}
                type="text"
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                maxLength={90}
                placeholder="Give this page a title…"
                aria-label="Page title"
                style={{
                  fontFamily: fontOption.family,
                  borderColor: paperTheme.line,
                }}
                className="relative z-10 w-full bg-transparent text-3xl sm:text-4xl leading-snug focus:outline-none border-b pb-2 mb-5 placeholder:opacity-45"
              />

              {/* Optional Guided Prompt Card (hidden in Free Write mode!) */}
              {!draft.freeWrite && (
                <div
                  ref={promptBoxRef}
                  className="relative z-10 rounded-2xl px-5 py-3.5 mb-6 space-y-1.5"
                  style={{
                    backgroundColor: paperTheme.isDark
                      ? 'rgba(255,248,235,0.06)'
                      : 'rgba(176,137,59,0.07)',
                  }}
                >
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px]"
                    style={{ color: paperTheme.muted }}
                  >
                    <span>{currentSession.title}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const qs = currentSession.questions;
                          const curr = qs.indexOf(draft.promptQuestion);
                          const next = qs[(curr + 1) % qs.length];
                          updateDraft({ promptQuestion: next });
                        }}
                        className="underline underline-offset-4 hover:opacity-100 opacity-80 cursor-pointer"
                      >
                        Another question
                      </button>
                      <button
                        type="button"
                        onClick={() => updateDraft({ freeWrite: true })}
                        className="hover:opacity-100 opacity-75 cursor-pointer"
                      >
                        Write freely instead
                      </button>
                    </div>
                  </div>
                  <p className="font-serif italic text-xl sm:text-[1.35rem] leading-snug">
                    “{draft.promptQuestion}”
                  </p>
                </div>
              )}

              {/* Main Writing Sheet */}
              <div className="relative z-10">
                <textarea
                  ref={bodyTextareaRef}
                  value={draft.answer}
                  onChange={(e) => updateDraft({ answer: e.target.value })}
                  placeholder={
                    draft.freeWrite
                      ? 'Write whatever is on your heart today…'
                      : 'Start writing your story here… add photos or extra ruled and blank pages below.'
                  }
                  aria-label="Journal entry text"
                  style={{
                    fontFamily: fontOption.family,
                    lineHeight: fontOption.lineHeight,
                    backgroundImage: `repeating-linear-gradient(to bottom, transparent, transparent 35px, ${paperTheme.line} 36px)`,
                  }}
                  className={`w-full bg-transparent resize-none overflow-hidden focus:outline-none placeholder:opacity-40 min-h-[340px] ${fontOption.sizeClass}`}
                />
              </div>

              {/* Flowing Photos — drag any photo to move it freely, or align Left / Center / Right */}
              {flowPhotos.length > 0 && (
                <div
                  ref={photosContainerRef}
                  className="relative z-10 mt-6 space-y-6"
                >
                  {flowPhotos.map((photo) => renderPhotoCard(photo, false))}
                </div>
              )}

              {/* Continuous Extra Ruled / Blank Sheets right below this entry */}
              {extraSheets.length > 0 && (
                <div className="relative z-10 mt-8 space-y-8">
                  {extraSheets.map((sheet, idx) => (
                    <div
                      key={sheet.id}
                      className="pt-6 border-t"
                      style={{ borderColor: paperTheme.line }}
                    >
                      <div
                        className="flex items-center justify-between gap-2 mb-3 text-[11px]"
                        style={{ color: paperTheme.muted }}
                      >
                        <span className="capitalize">
                          {sheet.kind} page · {idx + 2}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeExtraSheet(sheet.id)}
                          aria-label={`Remove ${sheet.kind} page ${idx + 2}`}
                          className="inline-flex items-center gap-1 opacity-70 hover:opacity-100 hover:text-[#9c3d32] transition-opacity cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove sheet
                        </button>
                      </div>
                      <textarea
                        data-extra-sheet-textarea="true"
                        value={sheet.text}
                        onChange={(e) => updateExtraSheet(sheet.id, e.target.value)}
                        placeholder={
                          sheet.kind === 'ruled'
                            ? 'Keep writing on this lined page…'
                            : 'An open blank page for thoughts, lists, or notes…'
                        }
                        aria-label={`${sheet.kind} sheet ${idx + 2}`}
                        style={{
                          fontFamily: fontOption.family,
                          lineHeight: fontOption.lineHeight,
                          ...(sheet.kind === 'ruled'
                            ? {
                                backgroundImage: `repeating-linear-gradient(to bottom, transparent, transparent 35px, ${paperTheme.line} 36px)`,
                              }
                            : {}),
                        }}
                        className={`w-full bg-transparent resize-none overflow-hidden focus:outline-none placeholder:opacity-40 min-h-[280px] ${
                          sheet.kind === 'blank' ? 'px-1 py-2' : ''
                        } ${fontOption.sizeClass}`}
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Append continuous ruled or blank sheets directly below this entry */}
              <div
                className="relative z-10 mt-8 pt-5 border-t border-dashed flex flex-wrap items-center justify-center gap-3"
                style={{ borderColor: paperTheme.line }}
              >
                <button
                  type="button"
                  onClick={() => addExtraSheet('ruled')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-full border border-[#b0893b]/40 bg-[#faf2de]/70 dark:bg-[#b0893b]/15 text-[#6f521a] dark:text-[#e7c97e] hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add ruled page
                </button>
                <button
                  type="button"
                  onClick={() => addExtraSheet('blank')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs rounded-full border border-[#26211c]/18 dark:border-[#f1ebe1]/20 hover:bg-[#26211c]/5 dark:hover:bg-[#f1ebe1]/8 transition-colors cursor-pointer"
                  style={{ color: paperTheme.text }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add blank page
                </button>
              </div>

              <div
                className="relative z-10 mt-8 flex items-center justify-between text-[11px] opacity-55"
                style={{ color: paperTheme.muted }}
              >
                <span>{pageNumberLabel}</span>
                <span className="tabular-nums">{formatDateNice(draft.dateIso)}</span>
              </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Creative Studio Tray */}
          <section className="rounded-3xl stationery-card border border-[#26211c]/10 dark:border-[#f1ebe1]/10 overflow-hidden">
            <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1 border-b border-[#26211c]/8 dark:border-[#f1ebe1]/8 px-3 sm:px-4 pt-3">
              {[
                { id: 'prompts' as ToolTab, label: 'Writing', icon: Sparkles },
                { id: 'photos' as ToolTab, label: 'Photos', icon: ImagePlus },
                { id: 'draw' as ToolTab, label: 'Draw & Glow', icon: PenTool },
                { id: 'stickers' as ToolTab, label: 'Stickers', icon: Plus },
                { id: 'style' as ToolTab, label: 'Book Style', icon: Palette },
              ].map((t) => {
                const Icon = t.icon;
                const active = toolTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setToolTab(t.id);
                      if (t.id === 'draw') setDrawActive(true);
                      else setDrawActive(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-[#b0893b] text-[#26211c] dark:text-[#f1ebe1]'
                        : 'border-transparent text-[#655d54] dark:text-[#aba195] hover:text-[#26211c] dark:hover:text-[#f1ebe1]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5 sm:p-6">
              {toolTab === 'prompts' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateDraft({ freeWrite: true })}
                      className={`px-3.5 py-1.5 text-xs rounded-full border transition-colors cursor-pointer ${
                        draft.freeWrite
                          ? 'border-[#b0893b] bg-[#faf2de] dark:bg-[#b0893b]/18 text-[#6f521a] dark:text-[#e7c97e] font-medium'
                          : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                      }`}
                    >
                      Write my own (blank page)
                    </button>
                    {JOURNAL_SESSIONS.map((session) => {
                      const active = !draft.freeWrite && session.id === draft.sessionId;
                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() =>
                            updateDraft({
                              freeWrite: false,
                              sessionId: session.id,
                              promptQuestion: session.questions[0],
                            })
                          }
                          className={`px-3.5 py-1.5 text-xs rounded-full border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#b0893b] bg-[#faf2de] dark:bg-[#b0893b]/18 text-[#6f521a] dark:text-[#e7c97e] font-medium'
                              : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                          }`}
                        >
                          {session.title}
                        </button>
                      );
                    })}
                  </div>

                  {!draft.freeWrite && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {currentSession.questions.map((q) => {
                        const selected = q === draft.promptQuestion;
                        return (
                          <button
                            key={q}
                            type="button"
                            onClick={() => updateDraft({ promptQuestion: q, freeWrite: false })}
                            className={`text-left rounded-xl px-4 py-3 text-xs sm:text-sm leading-relaxed border transition-colors cursor-pointer ${
                              selected
                                ? 'border-[#b0893b]/60 bg-[#fdf8ec] dark:bg-[#b0893b]/12 text-[#26211c] dark:text-[#f1ebe1]'
                                : 'border-[#26211c]/8 dark:border-[#f1ebe1]/8 text-[#5c534a] dark:text-[#c7bdb0] hover:border-[#26211c]/20'
                            }`}
                          >
                            {q}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {toolTab === 'photos' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#26211c] dark:text-[#f1ebe1]">
                      Photos{draft.photos.length > 0 ? ` (${draft.photos.length})` : ''}
                    </p>
                    <p className="text-xs text-[#655d54] dark:text-[#aba195]">
                      Add as many photos as you’d like. Drag any photo to move it anywhere on the
                      page, drag its corners to resize it, or snap it left, center, or right.
                    </p>
                  </div>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium rounded-full bg-[#26211c] text-[#faf6ef] dark:bg-[#e7c97e] dark:text-[#161311] hover:opacity-90 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                    >
                      <ImagePlus className="w-4 h-4" />
                      {uploadingPhoto ? 'Adding photo…' : 'Upload photo'}
                    </button>
                  </div>
                </div>
              )}

              {toolTab === 'draw' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: 'pen' as DrawTool, label: 'Fine Pen', icon: PenTool },
                      { id: 'highlighter' as DrawTool, label: 'Highlighter', icon: Highlighter },
                      { id: 'glow' as DrawTool, label: 'Glow Marker', icon: Sparkles },
                      { id: 'eraser' as DrawTool, label: 'Eraser', icon: Eraser },
                    ].map((toolItem) => {
                      const Icon = toolItem.icon;
                      const active = drawTool === toolItem.id;
                      return (
                        <button
                          key={toolItem.id}
                          type="button"
                          onClick={() => {
                            setDrawActive(true);
                            setDrawTool(toolItem.id);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs rounded-full border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#b0893b] bg-[#faf2de] dark:bg-[#b0893b]/20 text-[#6f521a] dark:text-[#e7c97e] font-medium'
                              : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {toolItem.label}
                        </button>
                      );
                    })}

                    <div className="flex items-center gap-1.5 pl-2">
                      <button
                        type="button"
                        onClick={() => setUndoSignal((n) => n + 1)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-full border border-[#26211c]/12 dark:border-[#f1ebe1]/12 hover:bg-[#26211c]/5 cursor-pointer"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Undo
                      </button>
                      <button
                        type="button"
                        onClick={() => setClearSignal((n) => n + 1)}
                        className="px-3 py-1.5 text-xs rounded-full border border-[#9c3d32]/25 text-[#9c3d32] dark:text-[#f0a599] hover:bg-[#9c3d32]/8 cursor-pointer"
                      >
                        Clear marks
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#655d54] dark:text-[#aba195]">Color:</span>
                      {DRAW_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          aria-label={c.label}
                          onClick={() => {
                            setDrawColor(c.value);
                            if (drawTool === 'eraser') setDrawTool('pen');
                          }}
                          style={{ backgroundColor: c.value }}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                            drawColor === c.value
                              ? 'border-[#26211c] dark:border-white scale-115'
                              : 'border-[#26211c]/20'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#655d54] dark:text-[#aba195]">Size:</span>
                      {[
                        { label: 'Thin', value: 2 },
                        { label: 'Medium', value: 4 },
                        { label: 'Thick', value: 7 },
                      ].map((sz) => (
                        <button
                          key={sz.label}
                          type="button"
                          onClick={() => setDrawSize(sz.value)}
                          className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${
                            drawSize === sz.value
                              ? 'border-[#b0893b] text-[#26211c] dark:text-[#f1ebe1] font-medium'
                              : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {toolTab === 'stickers' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#655d54] dark:text-[#aba195]">
                    <span>Tap any sticker to place it—drag to move, or drag any corner to resize.</span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStickerTargetPage('left')}
                        className={`px-2.5 py-1 rounded-full border cursor-pointer ${
                          stickerTargetPage === 'left' ? 'border-[#b0893b] font-medium' : 'border-transparent'
                        }`}
                      >
                        Top area
                      </button>
                      <button
                        type="button"
                        onClick={() => setStickerTargetPage('right')}
                        className={`px-2.5 py-1 rounded-full border cursor-pointer ${
                          stickerTargetPage === 'right' ? 'border-[#b0893b] font-medium' : 'border-transparent'
                        }`}
                      >
                        Side area
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
                    {STICKER_OPTIONS.map((st) => (
                      <button
                        key={st.kind}
                        type="button"
                        onClick={() => addSticker(st.kind)}
                        className="flex flex-col items-center gap-1 p-2 rounded-2xl border border-[#26211c]/8 dark:border-[#f1ebe1]/10 hover:border-[#b0893b]/55 hover:-translate-y-0.5 transition-all bg-[#fdfbf7] dark:bg-[#1f1b18] cursor-pointer"
                      >
                        <ScrapbookStickerIcon kind={st.kind} className="w-8 h-8" />
                        <span className="text-[10px] text-[#655d54] dark:text-[#aba195] truncate max-w-full">
                          {st.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {toolTab === 'style' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                      Book cover color
                    </h3>
                    <div className="flex flex-wrap gap-2.5">
                      {COVER_OPTIONS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          aria-label={c.label}
                          onClick={() => updateDraft({ cover: c.id })}
                          style={{ backgroundColor: c.swatch }}
                          className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform ${
                            draft.cover === c.id
                              ? 'border-[#26211c] dark:border-white scale-110'
                              : 'border-white/70'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                      Paper shade
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {PAPER_OPTIONS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updateDraft({ paper: p.id })}
                          className={`px-2.5 py-1 text-[11px] rounded-full border cursor-pointer ${
                            draft.paper === p.id
                              ? 'border-[#b0893b] font-medium text-[#26211c] dark:text-[#f1ebe1]'
                              : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                      Handwriting font
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {FONT_OPTIONS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => updateDraft({ font: f.id })}
                          style={{ fontFamily: f.family }}
                          className={`px-3 py-1 text-sm rounded-full border cursor-pointer ${
                            draft.font === f.id
                              ? 'border-[#b0893b] bg-[#faf2de] dark:bg-[#b0893b]/18 font-medium text-[#26211c] dark:text-[#f1ebe1]'
                              : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-medium text-[#655d54] dark:text-[#aba195]">
                      Page border
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {FRAME_OPTIONS.map((fr) => (
                        <button
                          key={fr.id}
                          type="button"
                          onClick={() => updateDraft({ frame: fr.id })}
                          className={`px-3 py-1 text-xs rounded-full border cursor-pointer ${
                            draft.frame === fr.id
                              ? 'border-[#b0893b] font-medium text-[#26211c] dark:text-[#f1ebe1]'
                              : 'border-[#26211c]/12 dark:border-[#f1ebe1]/12 text-[#655d54] dark:text-[#aba195]'
                          }`}
                        >
                          {fr.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
