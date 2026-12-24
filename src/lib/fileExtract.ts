import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';
import JSZip from 'jszip';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface ExtractedSection {
  title: string;
  content: string;
  reference: string;
}

export interface ExtractionResult {
  sections: ExtractedSection[];
  pageCount: number;
  fileType: string;
}

export const ACCEPTED_TYPES = {
  'application/pdf': ['pdf'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['pptx'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['docx'],
  'application/msword': ['doc'],
  'application/vnd.ms-powerpoint': ['ppt'],
};

export function detectFileType(fileName: string): 'pdf' | 'docx' | 'pptx' | 'doc' | 'ppt' | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx' || ext === 'doc') return ext;
  if (ext === 'pptx' || ext === 'ppt') return ext;
  return null;
}

function cleanText(text: string): string {
  return text.replace(/\u0000/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

/* ---------- PDF: one section per page ---------- */

async function extractPdf(file: File, onProgress?: (pct: number) => void): Promise<ExtractionResult> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const sections: ExtractedSection[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const lines = cleanText(
      textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
    );
    if (lines.length > 20) {
      const firstLine = lines.split(/[.،!؟\n]/)[0].trim();
      sections.push({
        title: firstLine.slice(0, 80) || `صفحة ${i}`,
        content: lines,
        reference: `صفحة ${i}`,
      });
    }
    onProgress?.(Math.round((i / pdf.numPages) * 100));
  }

  return { sections, pageCount: pdf.numPages, fileType: 'pdf' };
}

/* ---------- DOCX: split by headings ---------- */

function stripHtml(html: string): string {
  return cleanText(
    html
      .replace(/<li[^>]*>/g, '• ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
  );
}

async function extractDocx(file: File, onProgress?: (pct: number) => void): Promise<ExtractionResult> {
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });

  const parts = html.split(/(<h[1-6][^>]*>.*?<\/h[1-6]>)/s).filter((p) => p.trim());
  const sections: ExtractedSection[] = [];
  let currentTitle = 'مقدمة';
  let buffer: string[] = [];

  const flush = () => {
    const content = stripHtml(buffer.join(' '));
    if (content.length > 20) {
      sections.push({ title: currentTitle.slice(0, 80), content, reference: `قسم: ${currentTitle.slice(0, 40)}` });
    }
    buffer = [];
  };

  let done = 0;
  for (const part of parts) {
    const headingMatch = part.match(/^<h[1-6][^>]*>(.*?)<\/h[1-6]>$/s);
    if (headingMatch) {
      flush();
      currentTitle = stripHtml(headingMatch[1]) || 'قسم';
    } else {
      buffer.push(part);
    }
    done++;
    onProgress?.(Math.min(95, Math.round((done / parts.length) * 100)));
  }
  flush();

  if (sections.length === 0) {
    const plain = stripHtml(html);
    if (plain.length > 20) {
      sections.push({ title: file.name, content: plain, reference: 'المستند كاملاً' });
    }
  }

  onProgress?.(100);
  return { sections, pageCount: sections.length, fileType: 'docx' };
}

/* ---------- PPT/PPTX: one section per slide ---------- */

function xmlText(xml: string): string {
  return cleanText(
    Array.from(xml.matchAll(/<a:t>([^<]*)<\/a:t>/g))
      .map((m) => m[1])
      .join(' ')
  );
}

async function extractPptx(file: File, onProgress?: (pct: number) => void): Promise<ExtractionResult> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)/)?.[1] ?? 0);
      const nb = Number(b.match(/slide(\d+)/)?.[1] ?? 0);
      return na - nb;
    });

  const sections: ExtractedSection[] = [];
  for (let i = 0; i < slideFiles.length; i++) {
    const xml = await zip.files[slideFiles[i]].async('string');
    const texts = Array.from(xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)).map((m) => m[1].trim()).filter(Boolean);
    if (texts.length) {
      const title = texts[0].slice(0, 80);
      const content = cleanText(texts.join('. '));
      if (content.length > 5) {
        sections.push({ title, content, reference: `الشريحة ${i + 1}` });
      }
    }
    onProgress?.(Math.round(((i + 1) / slideFiles.length) * 100));
  }

  return { sections, pageCount: slideFiles.length, fileType: 'pptx' };
}

/* ---------- Legacy .doc / .ppt: binary text salvage ---------- */

async function extractLegacy(file: File, kind: 'doc' | 'ppt', onProgress?: (pct: number) => void): Promise<ExtractionResult> {
  // Old binary Office formats cannot be parsed reliably in the browser.
  // Try UTF-16LE runs (Word 97+ stores text in UTF-16), else windows-1256.
  const buffer = await file.arrayBuffer();
  let text = '';
  try {
    text = new TextDecoder('utf-16le').decode(buffer);
  } catch {
    text = new TextDecoder('windows-1256').decode(buffer);
  }
  // keep readable Arabic/Latin runs
  const runs = text.match(/[\u0600-\u06FFa-zA-Z0-9 ،.،؛:!؟\n\r-]{12,}/g) ?? [];
  const joined = cleanText(runs.join('\n'));
  const sections: ExtractedSection[] = [];

  if (joined.length > 100) {
    const chunks = joined.split(/\n{1,}/).filter((c) => c.length > 30);
    chunks.slice(0, 100).forEach((chunk, i) => {
      sections.push({
        title: chunk.split(/[.،!؟]/)[0].slice(0, 80) || `جزء ${i + 1}`,
        content: chunk,
        reference: `جزء ${i + 1}`,
      });
      onProgress?.(Math.round(((i + 1) / Math.min(chunks.length, 100)) * 100));
    });
  }

  if (sections.length === 0) {
    throw new Error(
      kind === 'doc'
        ? 'تعذر استخراج النص من ملف Word القديم. جرّب حفظه بصيغة docx ثم أعد الرفع.'
        : 'تعذر استخراج النص من ملف PowerPoint القديم. جرّب حفظه بصيغة pptx ثم أعد الرفع.'
    );
  }

  return { sections, pageCount: sections.length, fileType: kind };
}

/* ---------- Public API ---------- */

export async function extractSections(
  file: File,
  onProgress?: (pct: number) => void
): Promise<ExtractionResult> {
  const type = detectFileType(file.name);
  if (!type) {
    throw new Error('صيغة غير مدعومة. الصيغ المدعومة: PDF و Word و PowerPoint');
  }
  switch (type) {
    case 'pdf':
      return extractPdf(file, onProgress);
    case 'docx':
      return extractDocx(file, onProgress);
    case 'pptx':
      return extractPptx(file, onProgress);
    case 'doc':
      return extractLegacy(file, 'doc', onProgress);
    case 'ppt':
      return extractLegacy(file, 'ppt', onProgress);
  }
}
