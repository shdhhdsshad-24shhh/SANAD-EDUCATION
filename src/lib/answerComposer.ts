import type { KBContext, KBSection, RetrievalHit } from '@/lib/retrieval';
import { tokenize } from '@/lib/arabic';

export interface ChatAction {
  id: string;
  label: string;
}

export const CHAT_ACTIONS: ChatAction[] = [
  { id: 'explain-all', label: 'اشرح لي الحقيبة' },
  { id: 'summarize', label: 'لخّص الملف' },
  { id: 'explain-first', label: 'اشرح الوحدة الأولى' },
  { id: 'quiz', label: 'اختبرني من محتوى الملف' },
  { id: 'explain-part', label: 'اشرح لي هذا الجزء بالتفصيل' },
  { id: 'review', label: 'ما أهم النقاط التي يجب أن أراجعها؟' },
];

export const NO_CONTENT_MSG =
  'لم أتمكن من استخراج نص قابل للقراءة من هذا الملف، لذا لا أستطيع الإجابة من محتواه. قد يكون الملف صوراً ممسوحة ضوئياً أو محمياً. جرّب رفع ملف نصي (PDF غير ممسوح، أو docx، أو pptx).';

function withRefs(answer: string, refs: string[]): string {
  if (refs.length === 0) return answer;
  return `${answer}\n\n📎 المراجع من ملفك: ${refs.join('، ')}`;
}

function keyPoints(section: KBSection, max = 5): string[] {
  const sentences = section.content
    .split(/[.؟!،\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 25);
  if (sentences.length <= max) return sentences;
  // pick longest, most information-dense sentences in original order
  const scored = sentences
    .map((s, i) => ({ s, i, score: s.length + tokenize(s).length * 10 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .sort((a, b) => a.i - b.i);
  return scored.map((x) => x.s);
}

export function composeAnswer(
  action: string | null,
  question: string,
  ctx: KBContext
): string {
  if (!ctx.hasContent) return NO_CONTENT_MSG;

  if (action === 'explain-all') {
    return withRefs(
      `حقيبتك تحتوي على ${ctx.titles.length} قسماً/موضعاً تعليمياً. إليك خريطة المحتوى:\n\n${ctx.overview}\n\nاسألني عن أي قسم بالاسم وسأشرحه لك من نصه الأصلي، أو اطلب تلخيص الملف كاملاً.`,
      []
    );
  }

  if (action === 'summarize') {
    const lines = ctx.hits.length
      ? ctx.hits
      : [];
    if (lines.length === 0) {
      // summarize across all sections using their key points
      return withRefs(
        `ملخص محتوى ملفك:\n\n${ctx.titles
          .slice(0, 6)
          .map((t, i) => `${i + 1}. ${t}`)
          .join('\n')}\n\nاطلب «اشرح الوحدة الأولى» أو اذكر اسم قسماً معيناً للحصول على تفاصيل أعمق.`,
        []
      );
    }
    return withRefs(
      `ملخص أهم المقاطع المرتبطة بسؤالك:\n\n${lines
        .map(
          (h, i) =>
            `${i + 1}. «${h.section.title}» (${h.section.reference ?? ''}):\n${keyPoints(h.section, 3)
              .map((p) => `• ${p}`)
              .join('\n')}`
        )
        .join('\n\n')}`,
      ctx.quoted
    );
  }

  if (action === 'explain-first') {
    return withRefs(
      `شرح الوحدة الأولى: «${ctx.titles[0]}»\n\n${keyPointsFirst(ctx)}\n\nهل تريد أن أتوسع في نقطة معينة منها؟`,
      ctx.quoted
    );
  }

  if (action === 'quiz') {
    return quiz(ctx);
  }

  if (action === 'review') {
    return withRefs(
      `بناءً على كثافة المحتوى وأهمية المفاهيم في ملفك، هذه أهم النقاط للمراجعة:\n\n${ctx.titles
        .slice(0, 5)
        .map((t, i) => `${i + 1}. ${t}`)
        .join('\n')}\n\nركز على المقاطع التي تحتوي أكبر قدر من التعريفات والقوائم، ثم اختبر نفسك بطلب «اختبرني من محتوى الملف».`,
      []
    );
  }

  // Free question: ground strictly in retrieved content
  if (ctx.hits.length === 0) {
    return `لم أعثر على هذا الموضوع في ملفك. المحتوى المتاح لديّ من ملفك:\n${ctx.overview}\n\nأعد صياغة سؤالك بمصطلحات من الملف، أو اسأل عن أحد العناوين أعلاه. لن أجيب بمعلومات من خارج ملفك.`;
  }

  const top = ctx.hits[0];
  const extra = ctx.hits.slice(1, 3);
  let answer = `من ملفك، في «${top.section.title}»:\n\n${top.snippet}\n`;
  if (extra.length) {
    answer += `\nمواضع ذات صلة في ملفك:\n${extra
      .map((h) => `• «${h.section.title}» (${h.section.reference ?? ''}): ${h.snippet.slice(0, 160)}…`)
      .join('\n')}`;
  }
  return withRefs(answer, ctx.quoted);
}

function keyPointsFirst(ctx: KBContext): string {
  const first = ctx.hits[0]?.section;
  if (!first) return ctx.overview;
  return keyPoints(first)
    .map((p) => `• ${p}`)
    .join('\n');
}

function quiz(ctx: KBContext): string {
  const picks = pickQuizSections(ctx);
  if (picks.length === 0) return NO_CONTENT_MSG;
  const questions = picks.map((h, i) => {
    const points = keyPoints(h.section, 3);
    const answerPoint = points[0] ?? '';
    return `${i + 1}. ${quizQuestion(h.section, points)}\n`;
  });
  const answers = picks
    .map((h, i) => {
      const points = keyPoints(h.section, 3);
      return `${i + 1}. (${h.section.reference ?? h.section.title}) ${points[0] ?? ''}`;
    })
    .join('\n');
  return `اختبار من محتوى ملفك — جرّب الإجابة أولاً ثم قارن بالنموذج:\n\n${questions.join('')}\n— الإجابات النموذجية —\n${answers}`;
}

function pickQuizSections(ctx: KBContext): RetrievalHit[] {
  if (ctx.hits.length >= 2) return ctx.hits.slice(0, 3);
  return ctx.hits;
}

function quizQuestion(section: KBSection, points: string[]): string {
  const concept = section.title;
  if (points.length >= 2) {
    return `في سياق «${concept}»، اشرح العلاقة بين: «${points[0].slice(0, 90)}» و«${points[1].slice(0, 90)}».`;
  }
  return `اشرح المفهوم التالي كما ورد في ملفك: «${concept}».`;
}
