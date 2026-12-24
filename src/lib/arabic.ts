/** Arabic text normalization and tokenization helpers for retrieval */

export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u0652\u0670]/g, '') // tashkeel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

const STOPWORDS = new Set(
  [
    'في', 'من', 'على', 'الى', 'عن', 'مع', 'هذا', 'هذه', 'ذلك', 'التي', 'الذي',
    'ما', 'لا', 'ان', 'أن', 'او', 'أو', 'ثم', 'كل', 'بعد', 'قبل', 'بين', 'حتي',
    'حتى', 'عند', 'لكن', 'و', 'ف', 'ب', 'ل', 'ك', 'هل', 'ماذا', 'كيف', 'لماذا',
    'هو', 'هي', 'هم', 'انا', 'أنا', 'انت', 'أنت', 'لي', 'له', ' بها', 'به',
    'اي', 'أي', 'ايضا', 'أيضا', 'قد', 'كان', 'يكون', 'يوجد', 'علي', 'الى',
    'اشرح', 'لخص', 'لخّص', 'اختبرني', 'اريد', 'أريد', 'ممكن', 'رجاء', 'سند',
  ].map(normalizeArabic)
);

export function tokenize(text: string): string[] {
  return normalizeArabic(text)
    .split(/[^\u0621-\u064Aa-zA-Z0-9]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}
