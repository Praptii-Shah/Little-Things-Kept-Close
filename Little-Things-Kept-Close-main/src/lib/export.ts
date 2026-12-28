import { jsPDF } from 'jspdf';
import type { DecryptedMemory, RitualPayload } from '@/src/types';

function formatReadableDate(iso: string): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function downloadBlob(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportMemoriesAsJson(memories: DecryptedMemory[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Little Things, Kept Close',
    totalCount: memories.length,
    memories: memories.map((m) => ({
      id: m.id,
      jarType: m.jarType,
      memoryDate: m.memoryDate,
      title: m.title,
      content: m.content,
      tags: m.tags,
      memorable: Boolean(m.memorable),
    })),
  };
  downloadBlob(
    JSON.stringify(payload, null, 2),
    `little-things-kept-${new Date().toISOString().slice(0, 10)}.json`,
    'application/json;charset=utf-8',
  );
}

export function exportMemoriesAsMarkdown(memories: DecryptedMemory[]): void {
  const gratitude = memories.filter((m) => m.jarType === 'gratitude');
  const reflection = memories.filter((m) => m.jarType === 'reflection');

  const renderSection = (heading: string, items: DecryptedMemory[]) => {
    const lines = [`## ${heading} (${items.length})`, ''];
    if (items.length === 0) {
      lines.push('*No memories recorded yet.*', '');
      return lines;
    }
    for (const m of items) {
      const titlePart = m.title ? ` — ${m.title}` : '';
      lines.push(`### ${formatReadableDate(m.memoryDate)}${titlePart}`);
      lines.push('');
      lines.push(m.content);
      if (m.tags.length > 0) {
        lines.push('', `Tags: ${m.tags.join(', ')}`);
      }
      lines.push('', '---', '');
    }
    return lines;
  };

  const md = [
    '# Little Things, Kept Close',
    '',
    `Exported on ${formatReadableDate(new Date().toISOString().slice(0, 10))}`,
    '',
    `Total memories: ${memories.length} (${gratitude.length} gratitude · ${reflection.length} reflection)`,
    '',
    ...renderSection('Gratitude Jar', gratitude),
    ...renderSection('Reflection Jar', reflection),
  ].join('\n');

  downloadBlob(
    md,
    `little-things-kept-${new Date().toISOString().slice(0, 10)}.md`,
    'text/markdown;charset=utf-8',
  );
}

export function exportKeepsakePdf(options: {
  title: string;
  subtitle?: string;
  memories: DecryptedMemory[];
  ritual?: RitualPayload | null;
  filename: string;
}): void {
  const { title, subtitle, memories, ritual, filename } = options;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 56;
  const contentWidth = pageWidth - margin * 2;

  const paintPaperBackground = () => {
    doc.setFillColor(248, 244, 236);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setDrawColor(214, 203, 186);
    doc.setLineWidth(0.75);
    doc.rect(28, 28, pageWidth - 56, pageHeight - 56);
  };

  paintPaperBackground();
  let y = 110;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin - 20) {
      doc.addPage();
      paintPaperBackground();
      y = margin + 20;
    }
  };

  const writeWrapped = (
    text: string,
    fontSize: number,
    fontStyle: 'normal' | 'bold' | 'italic',
    color: [number, number, number],
    fontName: 'times' | 'helvetica' = 'helvetica',
    lineHeightFactor = 1.48,
    indent = 0,
  ) => {
    doc.setFont(fontName, fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth - indent) as string[];
    const step = fontSize * lineHeightFactor;
    for (const line of lines) {
      ensureSpace(step);
      doc.text(line, margin + indent, y);
      y += step;
    }
  };

  // Cover Page
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(135, 118, 96);
  doc.text('LITTLE THINGS, KEPT CLOSE', pageWidth / 2, y, { align: 'center' });
  y += 42;

  doc.setFont('times', 'normal');
  doc.setFontSize(34);
  doc.setTextColor(38, 33, 28);
  const titleLines = doc.splitTextToSize(title, contentWidth) as string[];
  for (const line of titleLines) {
    doc.text(line, pageWidth / 2, y, { align: 'center' });
    y += 40;
  }

  if (subtitle) {
    y += 8;
    doc.setFont('times', 'italic');
    doc.setFontSize(14);
    doc.setTextColor(101, 93, 84);
    const subLines = doc.splitTextToSize(subtitle, contentWidth - 40) as string[];
    for (const line of subLines) {
      doc.text(line, pageWidth / 2, y, { align: 'center' });
      y += 22;
    }
  }

  const gratitude = memories.filter((m) => m.jarType === 'gratitude');
  const reflection = memories.filter((m) => m.jarType === 'reflection');

  y += 38;
  doc.setDrawColor(198, 185, 165);
  doc.line(pageWidth / 2 - 48, y, pageWidth / 2 + 48, y);
  y += 32;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(92, 82, 72);
  doc.text(
    `${memories.length} memories kept  ·  ${gratitude.length} gratitude  ·  ${reflection.length} reflection`,
    pageWidth / 2,
    y,
    { align: 'center' },
  );

  // Ritual Notes if present
  if (ritual) {
    const hasNotes =
      ritual.personalAchievements.trim() ||
      ritual.personalLessons.trim() ||
      ritual.yearEndLetter ||
      ritual.gratitudeInsights ||
      ritual.reflectionInsights;

    if (hasNotes) {
      doc.addPage();
      paintPaperBackground();
      y = margin + 24;

      writeWrapped('Year-End Notes & Reflections', 24, 'normal', [38, 33, 28], 'times', 1.35);
      y += 14;

      if (ritual.personalAchievements.trim()) {
        writeWrapped('Moments & Achievements', 12, 'bold', [156, 120, 52], 'helvetica', 1.4);
        y += 4;
        writeWrapped(ritual.personalAchievements.trim(), 11, 'normal', [48, 42, 36], 'helvetica', 1.55);
        y += 18;
      }

      if (ritual.personalLessons.trim()) {
        writeWrapped('Lessons Carried Forward', 12, 'bold', [108, 92, 134], 'helvetica', 1.4);
        y += 4;
        writeWrapped(ritual.personalLessons.trim(), 11, 'normal', [48, 42, 36], 'helvetica', 1.55);
        y += 18;
      }

      if (ritual.yearEndLetter) {
        ensureSpace(80);
        doc.setDrawColor(210, 200, 185);
        doc.line(margin, y, pageWidth - margin, y);
        y += 24;
        writeWrapped('A Letter to My Future Self', 19, 'italic', [38, 33, 28], 'times', 1.35);
        y += 10;
        writeWrapped(ritual.yearEndLetter.salutation, 12, 'italic', [60, 52, 45], 'times', 1.5);
        y += 8;
        for (const para of ritual.yearEndLetter.bodyParagraphs) {
          writeWrapped(para, 11.5, 'normal', [48, 42, 36], 'times', 1.6);
          y += 8;
        }
        writeWrapped(ritual.yearEndLetter.closing, 12, 'italic', [60, 52, 45], 'times', 1.5);
        y += 20;
      }
    }
  }

  const writeJarSection = (
    heading: string,
    accent: [number, number, number],
    items: DecryptedMemory[],
  ) => {
    doc.addPage();
    paintPaperBackground();
    y = margin + 24;

    writeWrapped(`${heading} (${items.length})`, 24, 'normal', accent, 'times', 1.3);
    y += 6;
    doc.setDrawColor(accent[0], accent[1], accent[2]);
    doc.setLineWidth(0.6);
    doc.line(margin, y, margin + 72, y);
    y += 24;

    if (items.length === 0) {
      writeWrapped('No memories placed in this jar yet.', 11, 'italic', [120, 110, 100], 'times');
      return;
    }

    for (const m of items) {
      ensureSpace(64);
      const meta = `${formatReadableDate(m.memoryDate)}${m.memorable ? '  ·  Memorable' : ''}`;
      writeWrapped(meta, 9.5, 'normal', [120, 110, 100], 'helvetica', 1.35);
      y += 2;
      if (m.title) {
        writeWrapped(m.title, 15, 'normal', [38, 33, 28], 'times', 1.3);
        y += 2;
      }
      writeWrapped(m.content, 10.5, 'normal', [48, 42, 36], 'helvetica', 1.55);
      if (m.tags.length > 0) {
        y += 2;
        writeWrapped(`Tags: ${m.tags.join(' · ')}`, 9, 'italic', [118, 108, 98], 'helvetica', 1.35);
      }
      y += 12;
      doc.setDrawColor(218, 208, 194);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 18;
    }
  };

  writeJarSection('The Gratitude Jar', [156, 120, 52], gratitude);
  writeJarSection('The Reflection Jar', [108, 92, 134], reflection);

  doc.save(filename);
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [248, 244, 236];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function detectImageFormat(dataUrl: string): 'JPEG' | 'PNG' | 'WEBP' {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'JPEG';
}

function loadImageDimensions(dataUrl: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

export async function exportScrapbookPdf(options: {
  pages: Array<{
    id: string;
    title: string;
    dateIso: string;
    moodLabel?: string;
    freeWrite?: boolean;
    promptQuestion?: string;
    answer: string;
    paper: string;
    photos: Array<{
      dataUrl: string;
      caption?: string;
      align?: 'left' | 'center' | 'right';
      widthPct?: number;
    }>;
    extraSheets?: Array<{
      kind: 'ruled' | 'blank';
      text: string;
    }>;
    drawingDataUrl?: string;
  }>;
  paperPalette: Array<{
    id: string;
    bg: string;
    text: string;
    muted: string;
    isDark?: boolean;
  }>;
  coverQuote?: { text: string; author: string };
  coverStyle?: {
    title: string;
    bg: string;
    spine: string;
    text: string;
    muted: string;
    accent: string;
    showFrame: boolean;
  };
  filename?: string;
}): Promise<void> {
  const { pages, paperPalette, coverQuote, coverStyle, filename } = options;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 52;
  const contentWidth = pageWidth - margin * 2;
  const sorted = [...pages].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  const totalPhotos = sorted.reduce((sum, p) => sum + p.photos.length, 0);

  const paintSheet = (bgRgb: [number, number, number], borderRgb: [number, number, number]) => {
    doc.setFillColor(bgRgb[0], bgRgb[1], bgRgb[2]);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
    doc.setLineWidth(0.75);
    doc.rect(26, 26, pageWidth - 52, pageHeight - 52);
  };

  // Minimal Clothbound Hardcover Cover Page
  const cBg = hexToRgb(coverStyle?.bg ?? '#f7f2e8');
  const cSpine = hexToRgb(coverStyle?.spine ?? '#e6dccb');
  const cText = hexToRgb(coverStyle?.text ?? '#26211c');
  const cMuted = hexToRgb(coverStyle?.muted ?? '#6e6357');
  const cAccent = hexToRgb(coverStyle?.accent ?? '#a98439');

  doc.setFillColor(cBg[0], cBg[1], cBg[2]);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  // Subtle vertical bookcloth spine band
  doc.setFillColor(cSpine[0], cSpine[1], cSpine[2]);
  doc.rect(0, 0, 26, pageHeight, 'F');

  if (coverStyle?.showFrame ?? true) {
    doc.setDrawColor(cAccent[0], cAccent[1], cAccent[2]);
    doc.setLineWidth(0.8);
    doc.rect(46, 36, pageWidth - 78, pageHeight - 72);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(cAccent[0], cAccent[1], cAccent[2]);
  doc.text('LITTLE THINGS, KEPT CLOSE  ·  2027', pageWidth / 2 + 6, 195, { align: 'center' });

  doc.setFont('times', 'normal');
  doc.setFontSize(40);
  doc.setTextColor(cText[0], cText[1], cText[2]);
  const coverTitle = coverStyle?.title?.trim() || 'My Scrapbook';
  const cTitleLines = doc.splitTextToSize(coverTitle, contentWidth - 40) as string[];
  let cty = 278;
  for (const line of cTitleLines) {
    doc.text(line, pageWidth / 2 + 6, cty, { align: 'center' });
    cty += 46;
  }

  doc.setDrawColor(cAccent[0], cAccent[1], cAccent[2]);
  doc.setLineWidth(0.8);
  doc.line(pageWidth / 2 - 28, cty - 14, pageWidth / 2 + 40, cty - 14);

  if (coverQuote?.text) {
    doc.setFont('times', 'italic');
    doc.setFontSize(14.5);
    doc.setTextColor(cText[0], cText[1], cText[2]);
    const quoteLines = doc.splitTextToSize(`“${coverQuote.text}”`, contentWidth - 88) as string[];
    let qy = cty + 28;
    for (const ql of quoteLines) {
      doc.text(ql, pageWidth / 2 + 6, qy, { align: 'center' });
      qy += 24;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(cMuted[0], cMuted[1], cMuted[2]);
    doc.text(`— ${coverQuote.author}`, pageWidth / 2 + 6, qy + 10, { align: 'center' });
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(cMuted[0], cMuted[1], cMuted[2]);
  doc.text(
    `${sorted.length} ${sorted.length === 1 ? 'page' : 'pages'}`,
    pageWidth / 2 + 6,
    pageHeight - 108,
    { align: 'center' },
  );

  doc.setFont('times', 'italic');
  doc.setFontSize(10);
  doc.setTextColor(cMuted[0], cMuted[1], cMuted[2]);
  doc.text(
    `Exported ${formatReadableDate(new Date().toISOString().slice(0, 10))}`,
    pageWidth / 2 + 6,
    pageHeight - 86,
    { align: 'center' },
  );

  if (sorted.length === 0) {
    doc.addPage();
    paintSheet([255, 253, 248], [214, 203, 186]);
    doc.setFont('times', 'italic');
    doc.setFontSize(14);
    doc.setTextColor(115, 104, 92);
    doc.text('Your scrapbook has no saved pages yet.', pageWidth / 2, 220, { align: 'center' });
  }

  for (let pIdx = 0; pIdx < sorted.length; pIdx++) {
    const entry = sorted[pIdx];
    const theme = paperPalette.find((t) => t.id === entry.paper) ?? paperPalette[0];
    const bgRgb = hexToRgb(theme.bg);
    const textRgb = hexToRgb(theme.text);
    const mutedRgb = hexToRgb(theme.muted);
    const ruleRgb: [number, number, number] = theme.isDark ? [92, 82, 72] : [220, 210, 194];
    const borderRgb: [number, number, number] = theme.isDark ? [112, 96, 74] : [214, 200, 178];

    doc.addPage();
    paintSheet(bgRgb, borderRgb);
    let y = margin + 12;

    const ensureSpace = (needed: number) => {
      if (y + needed > pageHeight - margin - 24) {
        doc.addPage();
        paintSheet(bgRgb, borderRgb);
        y = margin + 18;
      }
    };

    const drawFooter = () => {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
      doc.text(`Page ${pIdx + 1} of ${sorted.length}`, margin, pageHeight - 36);
      doc.text(formatReadableDate(entry.dateIso), pageWidth - margin, pageHeight - 36, {
        align: 'right',
      });
    };

    drawFooter();

    // Date & Mood header
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
    doc.text(formatReadableDate(entry.dateIso), margin, y);
    if (entry.moodLabel?.trim()) {
      doc.text(entry.moodLabel.trim(), pageWidth - margin, y, { align: 'right' });
    }
    y += 28;

    // Entry Title
    doc.setFont('times', 'normal');
    doc.setFontSize(26);
    doc.setTextColor(textRgb[0], textRgb[1], textRgb[2]);
    const titleLines = doc.splitTextToSize(
      entry.title.trim() || `Page ${pIdx + 1}`,
      contentWidth,
    ) as string[];
    for (const line of titleLines) {
      ensureSpace(32);
      doc.text(line, margin, y);
      y += 30;
    }

    doc.setDrawColor(ruleRgb[0], ruleRgb[1], ruleRgb[2]);
    doc.setLineWidth(0.6);
    doc.line(margin, y - 10, pageWidth - margin, y - 10);
    y += 10;

    // Optional guided prompt
    if (!entry.freeWrite && entry.promptQuestion?.trim()) {
      doc.setFont('times', 'italic');
      doc.setFontSize(12.5);
      doc.setTextColor(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
      const pLines = doc.splitTextToSize(`“${entry.promptQuestion.trim()}”`, contentWidth) as string[];
      for (const line of pLines) {
        ensureSpace(19);
        doc.text(line, margin, y);
        y += 18;
      }
      y += 10;
    }

    // Main Entry Text
    if (entry.answer.trim()) {
      doc.setFont('times', 'normal');
      doc.setFontSize(12.5);
      doc.setTextColor(textRgb[0], textRgb[1], textRgb[2]);
      const paragraphs = entry.answer.split(/\r?\n/);
      for (const para of paragraphs) {
        if (!para.trim()) {
          y += 10;
          continue;
        }
        const lines = doc.splitTextToSize(para, contentWidth) as string[];
        for (const line of lines) {
          ensureSpace(20);
          doc.setDrawColor(ruleRgb[0], ruleRgb[1], ruleRgb[2]);
          doc.setLineWidth(0.3);
          doc.line(margin, y + 4, pageWidth - margin, y + 4);
          doc.text(line, margin, y);
          y += 20;
        }
      }
      y += 14;
    }

    // Photos with exact natural aspect ratio, widthPct, and left/center/right alignment
    for (const photo of entry.photos) {
      const dims = await loadImageDimensions(photo.dataUrl);
      if (!dims) continue;
      const pct = Math.max(25, Math.min(100, photo.widthPct ?? 60)) / 100;
      const maxImgHeight = pageHeight - margin * 2 - 80;
      let drawW = contentWidth * pct;
      let drawH = (drawW * dims.height) / dims.width;
      if (drawH > maxImgHeight) {
        drawH = maxImgHeight;
        drawW = (drawH * dims.width) / dims.height;
      }
      const captionH = photo.caption?.trim() ? 22 : 0;
      ensureSpace(drawH + captionH + 18);

      const x =
        photo.align === 'left'
          ? margin
          : photo.align === 'right'
            ? pageWidth - margin - drawW
            : (pageWidth - drawW) / 2;

      try {
        doc.addImage(photo.dataUrl, detectImageFormat(photo.dataUrl), x, y, drawW, drawH);
      } catch {
        continue;
      }
      y += drawH + 14;

      if (photo.caption?.trim()) {
        doc.setFont('times', 'italic');
        doc.setFontSize(10.5);
        doc.setTextColor(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
        doc.text(photo.caption.trim(), x + drawW / 2, y, { align: 'center' });
        y += 16;
      }
      y += 8;
    }

    // Hand-drawn annotation snapshot if present
    if (entry.drawingDataUrl) {
      const drawDims = await loadImageDimensions(entry.drawingDataUrl);
      if (drawDims) {
        let drawW = Math.min(contentWidth, 340);
        let drawH = (drawW * drawDims.height) / drawDims.width;
        if (drawH > 220) {
          drawH = 220;
          drawW = (drawH * drawDims.width) / drawDims.height;
        }
        ensureSpace(drawH + 28);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
        doc.text('Sketches & highlights', margin, y);
        y += 8;
        try {
          doc.addImage(entry.drawingDataUrl, 'PNG', margin, y, drawW, drawH);
          y += drawH + 16;
        } catch {
          // Skip invalid drawing snapshot safely
        }
      }
    }

    // Continuous Extra Ruled / Blank Sheets
    for (let sIdx = 0; sIdx < (entry.extraSheets ?? []).length; sIdx++) {
      const sheet = entry.extraSheets![sIdx];
      if (!sheet.text.trim()) continue;
      ensureSpace(48);
      doc.setDrawColor(ruleRgb[0], ruleRgb[1], ruleRgb[2]);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageWidth - margin, y);
      y += 16;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(mutedRgb[0], mutedRgb[1], mutedRgb[2]);
      doc.text(
        `${sheet.kind === 'ruled' ? 'Ruled' : 'Blank'} page · ${sIdx + 2}`,
        margin,
        y,
      );
      y += 18;

      doc.setFont('times', 'normal');
      doc.setFontSize(12.5);
      doc.setTextColor(textRgb[0], textRgb[1], textRgb[2]);
      const paragraphs = sheet.text.split(/\r?\n/);
      for (const para of paragraphs) {
        if (!para.trim()) {
          y += 10;
          continue;
        }
        const lines = doc.splitTextToSize(para, contentWidth) as string[];
        for (const line of lines) {
          ensureSpace(20);
          if (sheet.kind === 'ruled') {
            doc.setDrawColor(ruleRgb[0], ruleRgb[1], ruleRgb[2]);
            doc.setLineWidth(0.3);
            doc.line(margin, y + 4, pageWidth - margin, y + 4);
          }
          doc.text(line, margin, y);
          y += 20;
        }
      }
      y += 12;
    }
  }

  doc.save(
    filename || `little-things-kept-scrapbook-${new Date().toISOString().slice(0, 10)}.pdf`,
  );
}
