import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useRouterPath } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Course, Lesson, Unit } from '@/lib/types';
import { Header, Footer } from '@/components/Layout';
import {
  Bot,
  Send,
  Sparkles,
  FlaskConical,
  FileText,
  ListChecks,
  Lightbulb,
  RotateCcw,
  Info,
  User as UserIcon,
} from 'lucide-react';

interface Msg {
  role: 'user' | 'assistant';
  text: string;
}

type Mode = 'explain' | 'summarize' | 'quiz' | 'recommend';

const MODES: { id: Mode; label: string; icon: typeof Sparkles; placeholder: string }[] = [
  { id: 'explain', label: 'اشرح لي', icon: Lightbulb, placeholder: 'مثال: اشرح لي المزيج التسويقي' },
  { id: 'summarize', label: 'لخّص الدرس', icon: FileText, placeholder: 'مثال: لخص درس تطور الفكر التسويقي' },
  { id: 'quiz', label: 'اختبرني', icon: ListChecks, placeholder: 'مثال: اختبرني في سلوك المستهلك' },
  { id: 'recommend', label: 'ماذا أراجع؟', icon: RotateCcw, placeholder: 'مثال: ما الموضوعات التي يجب أن أراجعها؟' },
];

/* Demo knowledge base: generated from the seeded curriculum content */
function buildAnswer(mode: Mode, question: string, courseTitle: string, lessons: Lesson[]): string {
  const q = question.trim();
  const matched =
    lessons.find((l) => q.length > 2 && l.title.includes(q)) ??
    lessons.find((l) => l.title.split(' ').some((w) => w.length > 3 && q.includes(w)));
  const lessonList = lessons.slice(0, 4).map((l, i) => `${i + 1}. ${l.title}`).join('\n');

  if (mode === 'quiz') {
    const source = matched ?? lessons[0];
    return `اختبار سريع في «${source?.title ?? courseTitle}» (وضع العرض التجريبي):\n\n1) عرّف المفهوم الرئيس في الدرس بأسلوبك الخاص.\n2) اذكر مثالاً عملياً من السوق السعودي يوضح هذا المفهوم.\n3) ما الفرق بين هذا المفهوم والمفاهيم المجاورة في الوحدة؟\n4) متى يفقد هذا المفهوم فعاليته في ظروف معينة؟\n\nجرّب الإجابة ثم اطلب مني تقييمها. عند ربط مساعد سَند بواجهة ذكاء اصطناعي حقيقية سيولّد أسئلة متنوعة من ملفات PDF الفعلية لمقررك.`;
  }

  if (mode === 'summarize') {
    if (matched) {
      return `ملخص درس «${matched.title}» (وضع العرض التجريبي):\n\n${matched.content?.slice(0, 220) ?? 'لا يوجد محتوى مسجل لهذا الدرس بعد.'}\n\nالنقاط الأساسية:\n- راجع التعريفات الأساسية في الدرس.\n- اربط المفاهيم بأمثلة عملية من السوق السعودي.\n- جرّب اختباراً قصيراً لتثبيت الفهم.`;
    }
    return `يمكنني تلخيص هذه الدروس من مقرر «${courseTitle}»:\n${lessonList}\n\nاكتب اسم الدرس الذي تريد تلخيصه.`;
  }

  if (mode === 'recommend') {
    return `بناءً على تقدمك في «${courseTitle}»، أنصحك بمراجعة (وضع عرض تجريبي):\n\n${lessonList}\n\nابدأ بالدرس الأول إذا لم تكتمله، ثم طبّق المفاهيم في متجر التسويق الافتراضي لتثبيتها عملياً.`;
  }

  if (matched) {
    return `شرح درس «${matched.title}» من مقرر «${courseTitle}» (وضع العرض التجريبي):\n\n${matched.content ?? ''}\n\nبمعنى أبسط: فكّر في المفهوم كأداة يحل بها المسوق مشكلة المستهلك، وكلما طبقته في مثال حقيقي (مثل متجر إلكتروني سعودي) ترسخ فهمك أكثر.`;
  }

  return `أنا مساعد سَند، مربوط حالياً بمقرر «${courseTitle}» في وضع العرض التجريبي.\n\nالدروس المتاحة لديّ:\n${lessonList}\n\nاسألني عن أي درس بالاسم، أو اختر زراً من الأزرار أعلاه (اشرح / لخّص / اختبرني / ماذا أراجع). عند ربط مساعد سَند بواجهة ذكاء اصطناعي حقيقية ونظام استرجاع المستندات، ستكون إجاباتي مبنية على ملفات PDF الكاملة لمقررك.`;
}

export default function AssistantPage() {
  const path = useRouterPath();
  const initialCourseId = useMemo(() => {
    const idx = path.indexOf('?course=');
    return idx >= 0 ? path.slice(idx + '?course='.length) : '';
  }, [path]);
  const { user } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState(initialCourseId);
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'assistant',
      text: 'مرحباً! أنا مساعد سَند، مساعدك الدراسي الذكي.\n\nاختر مقررك أولاً، ثم اسألني عن أي درس، أو اطلب تلخيصاً أو اختباراً قصيراً.',
    },
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<Mode>('explain');
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase
      .from('courses')
      .select('*, category:categories(name, slug, icon)')
      .eq('is_published', true)
      .order('sort_order')
      .then(({ data }) => {
        const list = data ?? [];
        setCourses(list);
        setCourseId((prev) => prev || list[0]?.id || '');
      });
  }, []);

  useEffect(() => {
    if (!courseId) return;
    (async () => {
      const unitsRes = await supabase.from('units').select('*').eq('course_id', courseId).order('sort_order');
      const unitList = unitsRes.data ?? [];
      setUnits(unitList);
      const unitIds = unitList.map((u) => u.id);
      if (unitIds.length) {
        const lessonsRes = await supabase
          .from('lessons')
          .select('*')
          .in('unit_id', unitIds)
          .order('sort_order');
        setLessons(lessonsRes.data ?? []);
      } else setLessons([]);
    })();
  }, [courseId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  const course = courses.find((c) => c.id === courseId);
  const activeMode = MODES.find((m) => m.id === mode)!;

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || thinking) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setThinking(true);

    const answer = buildAnswer(mode, text, course?.title ?? 'مقررك', lessons);
    await new Promise((r) => setTimeout(r, 900));
    setMessages((prev) => [...prev, { role: 'assistant', text: answer }]);
    setThinking(false);

    if (user) {
      await supabase.from('study_sessions').insert({
        course_id: courseId || null,
        title: text.slice(0, 80),
        mode,
        message_count: 1,
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <section className="bg-navy-800 py-8">
        <div className="container-app flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-400 p-2.5">
              <Bot className="h-7 w-7 text-navy-800" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white sm:text-2xl">مساعد سَند AI</h1>
              <p className="text-sm text-navy-200">
                {course ? `مربوط بمقرر: ${course.title}` : 'اختر مقرراً للبدء'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <select
              className="input w-56 bg-white/10 text-white border-white/20 [&>option]:text-navy-800"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <Link to="/library" className="btn-outline bg-transparent text-white border-white/30 hover:bg-white/10 text-xs">
              مكتبة المقررات
            </Link>
          </div>
        </div>
      </section>

      <div className="container-app flex-1 py-6">
        <div className="mb-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>وضع العرض التجريبي:</strong> الإجابات مبنية على نماذج المحتوى المضافة
            إلى المنصة، وليست ذكاءً اصطناعياً حقيقياً بعد. عند ربط واجهة ذكاء اصطناعي
            حقيقية ونظام استرجاع المستندات سيتحول المساعد تلقائياً للإجابة من ملفات
            PDF الفعلية لمقررك.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Modes sidebar */}
          <aside className="space-y-3">
            <div className="card p-4">
              <h3 className="mb-3 text-sm font-black text-navy-800">أوامر سريعة</h3>
              <div className="space-y-2">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-right text-sm transition ${
                      mode === m.id
                        ? 'border-sky-400 bg-sky-50 font-bold text-navy-800'
                        : 'border-navy-100 text-navy-600 hover:border-sky-300'
                    }`}
                  >
                    <m.icon className="h-4 w-4 shrink-0 text-sky-500" />
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="card bg-gradient-to-b from-sky-50 to-white p-4">
              <h3 className="text-sm font-black text-navy-800">مقررك الحالي</h3>
              <p className="mt-2 text-xs leading-6 text-navy-500">
                {course?.description ?? 'اختر مقرراً من القائمة أعلاه.'}
              </p>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                <FileText className="h-3.5 w-3.5" />
                {lessons.length} درس متاح للمساعد
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                <FlaskConical className="h-3.5 w-3.5" />
                {units.length} وحدة تعلم
              </p>
            </div>
          </aside>

          {/* Chat area */}
          <div className="card flex h-[32rem] flex-col overflow-hidden lg:col-span-3">
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      m.role === 'user' ? 'bg-navy-100' : 'bg-navy-800'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <UserIcon className="h-4.5 w-4.5 text-navy-600" />
                    ) : (
                      <Bot className="h-5 w-5 text-sky-400" />
                    )}
                  </div>
                  <div
                    className={`max-w-[80%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-7 ${
                      m.role === 'user'
                        ? 'rounded-tr-sm bg-sky-100 text-navy-800'
                        : 'rounded-tl-sm bg-navy-50 text-navy-700'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {thinking && (
                <div className="flex gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-800">
                    <Bot className="h-5 w-5 text-sky-400 animate-pulse" />
                  </div>
                  <div className="rounded-2xl rounded-tl-sm bg-navy-50 px-4 py-3">
                    <span className="flex gap-1">
                      {[0, 1, 2].map((d) => (
                        <span
                          key={d}
                          className="h-2 w-2 animate-bounce rounded-full bg-sky-400"
                          style={{ animationDelay: `${d * 150}ms` }}
                        />
                      ))}
                    </span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={send} className="border-t border-navy-100 bg-white p-4">
              <div className="flex gap-2">
                <input
                  className="input flex-1"
                  placeholder={activeMode.placeholder}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button type="submit" disabled={thinking || !input.trim()} className="btn-primary px-4">
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-[11px] text-navy-300">
                الوضع الحالي: {activeMode.label} — يُسجّل سؤالك في جلسات الدراسة بلوحة الطالب.
              </p>
            </form>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
