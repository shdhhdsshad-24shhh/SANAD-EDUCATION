import { normalizeArabic, tokenize } from '@/lib/arabic';
import type { ExtractedSection } from '@/lib/fileExtract';

export interface KBSection {
  id: string;
  title: string;
  content: string;
  reference: string | null;
  sort_order: number;
}

export interface RetrievalHit {
  section: KBSection;
  score: number;
  snippet: string;
}

export interface KBContext {
  hasContent: boolean;
  titles: string[];
  overview: string;
  hits: RetrievalHit[];
  quoted: string[];
}

function snippetAround(content: string, terms: string[]): string {
  const norm = normalizeArabic(content);
  const lowered = norm.toLowerCase();
  let bestIdx = -1;
  for (const t of terms) {
    const idx = lowered.indexOf(t.toLowerCase());
    if (idx >= 0 && (bestIdx === -1 || idx < bestIdx)) bestIdx = idx;
  }
  if (bestIdx < 0) return content.slice(0, 300);
  const start = Math.max(0, bestIdx - 120);
  return (start > 0 ? '…' : '') + norm.slice(start, start + 440) + (start + 440 < norm.length ? '…' : '');
}

export function retrieve(query: string, sections: KBSection[]): KBContext {
  const queryTerms = Array.from(new Set(tokenize(query)));
  const hits: RetrievalHit[] = [];

  for (const section of sections) {
    const secTokens = new Set(tokenize(section.title + ' ' + section.content));
    let score = 0;
    for (const term of queryTerms) {
      if (secTokens.has(term)) score += 2;
      else if (normalizeArabic(section.content).includes(term)) score += 1;
    }
    if (queryTerms.length > 0 && score > 0) {
      hits.push({ section, score, snippet: snippetAround(section.content, queryTerms) });
    }
  }

  hits.sort((a, b) => b.score - a.score);

  const quoted = hits.slice(0, 3).map((h) => h.section.reference ?? h.section.title);

  const overview = sections
    .slice(0, 8)
    .map((s, i) => `${i + 1}. ${s.title} (${s.reference ?? ''})`)
    .join('\n');

  return {
    hasContent: sections.length > 0,
    titles: sections.map((s) => s.title),
    overview,
    hits: hits.slice(0, 4),
    quoted,
  };
}
