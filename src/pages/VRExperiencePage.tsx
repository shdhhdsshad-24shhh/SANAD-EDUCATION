import { useEffect, useRef, useState } from 'react';
import { Link, navigate, useRouterPath } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Header, Footer } from '@/components/Layout';
import { EXPERIENCES } from '@/vr';
import type { VRActivity, VRConfig } from '@/vr/types';
import {
  Headset,
  Bot,
  X,
  MousePointerClick,
  Trophy,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Eye,
  ArrowLeft,
  ArrowRight,
  ListChecks,
  Lightbulb,
  BookOpen,
  Lock,
  PlayCircle,
} from 'lucide-react';

/* ---------------- Selection lobby ---------------- */

export function VRLobbyPage() {
  const marketing = {
    slug: 'marketing',
    title: 'متجر التسويق الافتراضي',
    tagline: 'رفوف ومنتجات وعروض ترويجية — طبّق التسويق بالممارسة',
    emoji: '🛒',
    hero: 'from-sky-700 to-navy-800',
  };

  return (
    <div className="min-h-screen">
      <Header />
      <section className="bg-navy-800 py-12">
        <div className="container-app">
          <span className="badge bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">
            <Headset className="h-3.5 w-3.5" />
            تعلم غامر بالمتصفح — لكل تخصص بيئته
          </span>
          <h1 className="mt-4 text-3xl font-black text-white sm:text-4xl">
            البيئات الافتراضية التفاعلية
          </h1>
          <p className="mt-3 max-w-2xl leading-8 text-navy-100">
            اختر تخصصك وادخل بيئة تفاعلية تحاكي بيئة العمل الحقيقية: استكشف، نفّذ
            مهام، واستمع لشرح مساعد سَند أثناء التفاعل. كل تجربة مرتبطة بمقرراتك
            الفعلية.
          </p>
        </div>
      </section>

      <section className="container-app py-10">
        <h2 className="mb-5 text-xl font-black text-navy-800">التخصصات المتاحة</h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Original marketing experience first */}
          <button
            onClick={() => navigate('/vr-store')}
            className={`card card-hover overflow-hidden text-right group`}
          >
            <div className={`flex h-32 items-center justify-center bg-gradient-to-l ${marketing.hero}`}>
              <span className="text-5xl transition group-hover:scale-110">{marketing.emoji}</span>
            </div>
            <div className="p-5">
              <span className="badge bg-sky-100 text-sky-800">التسويق</span>
              <h3 className="mt-2 text-lg font-bold text-navy-800">{marketing.title}</h3>
              <p className="mt-1.5 text-sm leading-7 text-navy-500">{marketing.tagline}</p>
              <span className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-sky-600">
                <MousePointerClick className="h-4 w-4" />
                التجربة الأصلية — ادخل الآن
              </span>
            </div>
          </button>

          {EXPERIENCES.map((e) => (
            <button
              key={e.slug}
              onClick={() => navigate(`/vr/${e.slug}`)}
              className="card card-hover overflow-hidden text-right group"
            >
              <div className={`flex h-32 items-center justify-center bg-gradient-to-l ${e.theme.hero}`}>
                <span className="text-5xl transition group-hover:scale-110">{e.emoji}</span>
              </div>
              <div className="p-5">
                <span className={`badge ${e.theme.chip}`}>{e.title.split(' ')[0]}</span>
                <h3 className="mt-2 text-lg font-bold text-navy-800">{e.title}</h3>
                <p className="mt-1.5 text-sm leading-7 text-navy-500">{e.tagline}</p>
                <span className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-sky-600">
                  <MousePointerClick className="h-4 w-4" />
                  ابدأ الاستكشاف
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
      <Footer />
    </div>
  );
}

/* ---------------- Generic experience runner ---------------- */

export function VRExperiencePage() {
  const path = useRouterPath();
  const slug = path.split('/')[2] ?? '';
  const exp = EXPERIENCES.find((e) => e.slug === slug);
  const { user } = useAuth();

  const [entered, setEntered] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [tutorMsg, setTutorMsg] = useState<string | null>(null);
  const [showTutor, setShowTutor] = useState(true);
  const [taskOpen, setTaskOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [activeActivity, setActiveActivity] = useState<VRActivity | null>(null);
  const [doneActivities, setDoneActivities] = useState<Set<string>>(new Set());
  const savingRef = useRef(false);

  useEffect(() => {
    // reset state when switching experiences
    setEntered(false);
    setSelected(null);
    setVisited(new Set());
    setTutorMsg(null);
    setTaskOpen(false);
    setAnswers({});
    setChecked(false);
    setCompleted(false);
    setActiveActivity(null);
    setDoneActivities(new Set());
  }, [slug]);

  if (!exp) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container-app py-20 text-center">
          <h1 className="text-2xl font-black text-navy-800">البيئة غير موجودة</h1>
          <p className="mt-3 text-navy-500">اختر بيئة افتراضية من قائمة التخصصات.</p>
          <Link to="/vr" className="btn-primary mt-6 text-sm">
            <ArrowLeft className="h-4 w-4" />
            قائمة البيئات الافتراضية
          </Link>
        </div>
      </div>
    );
  }

  const selectedObj = exp.objects.find((o) => o.id === selected) ?? null;
  const progressPct = Math.round((visited.size / exp.objects.length) * 100);
  const correctCount = exp.tasks.filter((t) => answers[t.id] === t.correct).length;

  const visit = (id: string) => {
    const obj = exp.objects.find((o) => o.id === id);
    if (!obj) return;
    setSelected(id);
    setVisited((prev) => new Set(prev).add(id));
    setTutorMsg(obj.tutor);
  };

  const saveProgress = async () => {
    if (!user || savingRef.current) return;
    savingRef.current = true;
    try {
      const { data: course } = await supabase
        .from('courses')
        .select('id')
        .ilike('title', `%${exp.relatedCourseTitle}%`)
        .maybeSingle();
      await supabase.from('study_sessions').insert({
        course_id: course?.id ?? null,
        title: `جولة افتراضية: ${exp.title}`,
        mode: 'vr',
        message_count: visited.size + correctCount,
      });
    } catch {
      // progress saving is best-effort; the tour itself works signed out
    }
    savingRef.current = false;
  };

  const finishTour = async () => {
    setCompleted(true);
    await saveProgress();
  };

  const reset = () => {
    setEntered(false);
    setSelected(null);
    setVisited(new Set());
    setTutorMsg(null);
    setTaskOpen(false);
    setAnswers({});
    setChecked(false);
    setCompleted(false);
  };

  if (!entered) {
    return <VREntrance exp={exp} onEnter={() => setEntered(true)} />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className="container-app flex-1 py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link to="/vr" className="mb-1 inline-flex items-center gap-1 text-xs text-sky-600 hover:underline">
              <ArrowRight />
              كل البيئات
            </Link>
            <h1 className="text-2xl font-black text-navy-800">
              {exp.emoji} {exp.sceneTitle}
            </h1>
            <p className="text-sm text-navy-500">
              انقر على العناصر داخل البيئة لاستكشافها وشرحها.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-36">
              <div className="mb-1 flex justify-between text-[11px] text-navy-500">
                <span>استكشاف</span>
                <span>{progressPct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-navy-100">
                <div className="h-full rounded-full bg-sky-400 transition-all duration-500" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <button onClick={() => setTaskOpen(true)} className="btn-primary text-sm">
              <ListChecks className="h-4 w-4" />
              المهام العملية
            </button>
            <button onClick={finishTour} className="btn-outline text-sm">
              <Trophy className="h-4 w-4" />
              إنهاء
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Scene */}
          <div className="lg:col-span-2">
            <div className={`relative h-[32rem] overflow-hidden rounded-3xl border-4 border-navy-800 bg-gradient-to-b ${exp.theme.scene} shadow-xl`}>
              {/* Room boundary furniture */}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-navy-800 px-5 py-3">
                <span className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="h-4 w-4 text-sky-400" />
                  {exp.title}
                </span>
                <span className={`badge text-xs ${exp.theme.chip}`}>{exp.tagline.split('—')[0]}</span>
              </div>

              {exp.objects.map((o) => (
                <button
                  key={o.id}
                  onClick={() => visit(o.id)}
                  style={{ position: 'absolute', top: `${o.y}%`, right: `${o.x}%` }}
                  className="group flex flex-col items-center rounded-2xl px-3 py-2 transition hover:scale-110"
                  title={o.name}
                >
                  <span className="text-4xl drop-shadow-md">{o.emoji}</span>
                  <span className="mt-1 rounded-lg bg-white/85 px-2 py-0.5 text-[10px] font-bold text-navy-700 opacity-0 transition group-hover:opacity-100">
                    {o.name}
                  </span>
                  {visited.has(o.id) && (
                    <CheckCircle2 className="absolute -top-1 -left-1 h-4 w-4 text-emerald-500" />
                  )}
                </button>
              ))}

              <div className="absolute bottom-3 left-3 rounded-lg bg-navy-800/80 px-3 py-1 text-[10px] font-bold text-white">
                مدخل ←
              </div>
            </div>

            {/* Selected object detail */}
            {selectedObj && (
              <div className="card mt-6 border-sky-300 bg-gradient-to-b from-sky-50 to-white p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-5xl">{selectedObj.emoji}</span>
                    <div>
                      <h3 className="text-xl font-black text-navy-800">{selectedObj.name}</h3>
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-navy-300 hover:bg-navy-100">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-7 text-navy-600 shadow-sm">
                  فكّر: ما دور هذا العنصر في بيئة العمل؟ وكيف يؤثر إهماله على سير العملية؟
                </p>
              </div>
            )}

            {/* Practical activities */}
            <div className="card mt-6 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-lg font-black text-navy-800">
                  <ListChecks className="h-5 w-5 text-sky-500" />
                  الأنشطة العملية التفاعلية
                </h3>
                <span className="badge bg-sky-50 text-sky-700">
                  {doneActivities.size} من {exp.activities.length} مكتمل
                </span>
              </div>
              <p className="mt-2 text-sm leading-7 text-navy-500">
                نفّذ مهاماً واقعية من بيئة العمل: اتخذ قراراتك خطوة بخطوة، واحصل على
                تقييم وشرح من سند لكل قرار.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {exp.activities.map((a) => {
                  const done = doneActivities.has(a.id);
                  return (
                    <div
                      key={a.id}
                      className={`rounded-2xl border p-4 transition ${done ? 'border-emerald-200 bg-emerald-50/60' : 'border-navy-100 hover:border-sky-300'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-navy-800">{a.title}</h4>
                        {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
                      </div>
                      <span className={`badge mt-2 text-[10px] ${exp.theme.chip}`}>{a.skill}</span>
                      <p className="mt-2 text-xs leading-6 text-navy-500">
                        {a.steps.length} قرارات متتالية مع تغذية راجعة فورية
                      </p>
                      <button
                        onClick={() => setActiveActivity(a)}
                        className={`${done ? 'btn-outline text-emerald-700' : 'btn-primary'} mt-3 w-full text-xs`}
                      >
                        {done ? (
                          <>
                            <RotateCcw className="h-4 w-4" />
                            إعادة النشاط
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-4 w-4" />
                            ابدأ النشاط
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Side panel */}
          <aside className="space-y-4">
            <div className="card overflow-hidden">
              <div className="flex items-center gap-3 bg-navy-800 p-4">
                <div className="rounded-xl bg-sky-400 p-2">
                  <Bot className="h-5 w-5 text-navy-800" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">مربّي سَند الذكي</p>
                  <p className="text-[11px] text-sky-300">يرافقك في الجولة ويشرح كل عنصر</p>
                </div>
                <button onClick={() => setShowTutor(!showTutor)} className="rounded-lg p-1.5 text-navy-200 hover:bg-white/10">
                  {showTutor ? <X className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {showTutor && (
                <div className="p-4">
                  <div className="rounded-2xl rounded-tl-sm bg-sky-50 p-4 text-sm leading-7 text-navy-700">
                    {tutorMsg ??
                      `أهلاً بك في ${exp.sceneTitle}! ابدأ بالنقر على العناصر في المشهد، وسأشرح لك دور كل عنصر وأهميته العملية.`}
                  </div>
                </div>
              )}
            </div>

            <div className="card p-5">
              <h3 className="flex items-center gap-2 text-sm font-black text-navy-800">
                <Lightbulb className="h-4 w-4 text-sky-500" />
                المفاهيم التعليمية في هذه الجولة
              </h3>
              <div className="mt-3 space-y-3">
                {exp.lessons.map((l) => (
                  <details key={l.id} className="group rounded-xl border border-navy-100 p-3 open:border-sky-300 open:bg-sky-50/40">
                    <summary className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-navy-700 marker:content-none">
                      <BookOpen className="h-4 w-4 shrink-0 text-sky-500" />
                      {l.title}
                    </summary>
                    <p className="mt-2 text-xs leading-7 text-navy-500">
                      <strong className="text-navy-700">{l.concept}:</strong> {l.explanation}
                    </p>
                  </details>
                ))}
              </div>
            </div>

            <div className="card bg-gradient-to-b from-sky-50 to-white p-5">
              <h3 className="text-sm font-black text-navy-800">اربط التجربة بمقررك</h3>
              <p className="mt-2 text-xs leading-6 text-navy-500">{exp.relatedCourseDescription}</p>
              <Link to="/library" className="btn-primary mt-3 w-full text-xs">
                <BookOpen className="h-4 w-4" />
                {exp.relatedCourseTitle}
              </Link>
            </div>
          </aside>
        </div>

        {/* Tasks drawer */}
        {taskOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
            <div className="card max-h-[85vh] w-full max-w-2xl overflow-y-auto p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-black text-navy-800">
                  <ListChecks className="h-5 w-5 text-sky-500" />
                  اختبار سريع — {exp.title}
                </h3>
                <button onClick={() => setTaskOpen(false)} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-100">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-5">
                {exp.tasks.map((t, i) => (
                  <div key={t.id} className="rounded-xl border border-navy-100 p-4">
                    <p className="text-sm font-bold text-navy-800">
                      {i + 1}. {t.question}
                    </p>
                    <div className="mt-3 space-y-2">
                      {t.options.map((opt, oi) => {
                        const chosen = answers[t.id] === oi;
                        const isCorrect = checked && oi === t.correct;
                        const isWrong = checked && chosen && oi !== t.correct;
                        return (
                          <button
                            key={oi}
                            onClick={() => !checked && setAnswers((prev) => ({ ...prev, [t.id]: oi }))}
                            className={`flex w-full items-center gap-2.5 rounded-xl border px-4 py-2.5 text-right text-sm transition ${
                              isCorrect
                                ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                                : isWrong
                                  ? 'border-red-300 bg-red-50 text-red-700'
                                  : chosen
                                    ? 'border-sky-400 bg-sky-50 font-semibold text-navy-800'
                                    : 'border-navy-100 hover:border-sky-300'
                            }`}
                          >
                            {isCorrect ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                            ) : (
                              <span className="h-4 w-4 shrink-0 rounded-full border border-navy-200" />
                            )}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {checked && (
                      <p className="mt-3 rounded-lg bg-navy-50 px-4 py-2.5 text-xs leading-6 text-navy-600">
                        <strong>التفسير:</strong> {t.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {checked && (
                <div className="mt-5 rounded-2xl bg-gradient-to-l from-sky-600 to-navy-700 p-5 text-center text-white">
                  <p className="font-display text-3xl font-black">
                    {correctCount} / {exp.tasks.length}
                  </p>
                  <p className="mt-1 text-sm">
                    {correctCount === exp.tasks.length
                      ? 'ممتاز! أتقنت مهام هذه البيئة بالكامل.'
                      : correctCount >= exp.tasks.length / 2
                        ? 'أداء جيد. راجع التفسيرات أعلاه ثم أعد المحاولة.'
                        : 'راجع المفاهيم في اللوحة الجانبية ثم أعد المحاولة.'}
                  </p>
                </div>
              )}

              <div className="mt-5 flex gap-3">
                {!checked ? (
                  <button
                    onClick={() => setChecked(true)}
                    disabled={Object.keys(answers).length < exp.tasks.length}
                    className="btn-primary flex-1"
                  >
                    تحقق من إجاباتي
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setAnswers({});
                      setChecked(false);
                    }}
                    className="btn-outline flex-1"
                  >
                    <RotateCcw className="h-4 w-4" />
                    إعادة المهام
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Activity player */}
        {activeActivity && (
          <VRActivityPlayer
            activity={activeActivity}
            chipClass={exp.theme.chip}
            onClose={() => setActiveActivity(null)}
            onComplete={() => setDoneActivities((prev) => new Set(prev).add(activeActivity.id))}
          />
        )}

        {/* Completion banner */}
        {completed && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
            <div className="card max-w-md p-8 text-center animate-fade-up">
              <div className="mx-auto w-fit rounded-full bg-amber-50 p-4">
                <Trophy className="h-10 w-10 text-amber-500" />
              </div>
              <h3 className="mt-4 text-2xl font-black text-navy-800">أكملت جولة {exp.title}</h3>
              <p className="mt-3 text-sm leading-7 text-navy-500">
                استكشفت {visited.size} من {exp.objects.length} عنصراً وتعرفت على{' '}
                {exp.lessons.length} مفهوماً أساسياً
                {user ? '. تم تسجيل هذه الجولة في لوحة الطالب.' : '. أنشئ حساباً لحفظ تقدمك.'}
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link to="/dashboard" className="btn-primary text-sm">
                  لوحة الطالب
                </Link>
                <button onClick={reset} className="btn-outline text-sm">
                  جولة جديدة
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
      <Footer />
    </div>
  );
}

function VRActivityPlayer({
  activity,
  chipClass,
  onClose,
  onComplete,
}: {
  activity: VRActivity;
  chipClass: string;
  onClose: () => void;
  onComplete: () => void;
}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correctSteps, setCorrectSteps] = useState(0);
  const [finished, setFinished] = useState(false);

  const step = activity.steps[stepIdx];
  const total = activity.steps.length;

  const confirm = () => {
    if (choice === null) return;
    setRevealed(true);
    if (choice === step.correct) setCorrectSteps((n) => n + 1);
  };

  const next = () => {
    if (stepIdx + 1 >= total) {
      setFinished(true);
      onComplete();
    } else {
      setStepIdx((i) => i + 1);
      setChoice(null);
      setRevealed(false);
    }
  };

  const restart = () => {
    setStepIdx(0);
    setChoice(null);
    setRevealed(false);
    setCorrectSteps(0);
    setFinished(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
      <div className="card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
        {finished ? (
          <div className="py-4 text-center">
            <div className="mx-auto w-fit rounded-full bg-emerald-50 p-4">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
            </div>
            <h3 className="mt-4 text-2xl font-black text-navy-800">أكملت النشاط</h3>
            <p className="mt-1 text-sm font-bold text-sky-700">
              قرارات صحيحة: {correctSteps} من {total}
            </p>
            <p className="mx-auto mt-4 max-w-md rounded-2xl bg-sky-50 p-4 text-sm leading-7 text-navy-600">
              {activity.completion}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button onClick={restart} className="btn-outline text-sm">
                <RotateCcw className="h-4 w-4" />
                إعادة النشاط
              </button>
              <button onClick={onClose} className="btn-primary text-sm">
                العودة للبيئة
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-navy-800">{activity.title}</h3>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className={`badge text-[10px] ${chipClass}`}>{activity.skill}</span>
                  <span className="text-xs text-navy-400">
                    الخطوة {stepIdx + 1} من {total}
                  </span>
                </div>
              </div>
              <button onClick={onClose} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-navy-100">
              <div
                className="h-full rounded-full bg-sky-400 transition-all duration-500"
                style={{ width: `${((stepIdx + (revealed ? 1 : 0)) / total) * 100}%` }}
              />
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
              <p className="text-xs font-bold text-sky-700">التعليمات</p>
              <p className="mt-1 text-xs leading-6 text-navy-600">{activity.intro}</p>
            </div>

            <p className="mt-5 text-sm font-bold leading-7 text-navy-800">{step.prompt}</p>

            <div className="mt-3 space-y-2">
              {step.options.map((opt, oi) => {
                const chosen = choice === oi;
                const isCorrect = revealed && oi === step.correct;
                const isWrong = revealed && chosen && oi !== step.correct;
                return (
                  <button
                    key={oi}
                    onClick={() => !revealed && setChoice(oi)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-4 py-3 text-right text-sm leading-6 transition ${
                      isCorrect
                        ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                        : isWrong
                          ? 'border-red-300 bg-red-50 text-red-700'
                          : chosen
                            ? 'border-sky-400 bg-sky-50 font-semibold text-navy-800'
                            : 'border-navy-100 hover:border-sky-300'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <span className="h-4 w-4 shrink-0 rounded-full border border-navy-200" />
                    )}
                    {opt}
                  </button>
                );
              })}
            </div>

            {revealed && (
              <div
                className={`mt-4 rounded-2xl p-4 text-sm leading-7 ${
                  choice === step.correct
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                <p className="font-bold">
                  {choice === step.correct ? 'قرار صحيح!' : 'قرار غير أمثل — إليك التوضيح:'}
                </p>
                <p className="mt-1">{step.feedback}</p>
              </div>
            )}

            <div className="mt-5 flex gap-3">
              {!revealed ? (
                <button onClick={confirm} disabled={choice === null} className="btn-primary flex-1">
                  تأكيد القرار
                </button>
              ) : (
                <button onClick={next} className="btn-primary flex-1">
                  {stepIdx + 1 >= total ? 'إنهاء النشاط' : 'الخطوة التالية'}
                  <ArrowLeft className="h-4 w-4" />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function VREntrance({ exp, onEnter }: { exp: VRConfig; onEnter: () => void }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <section className={`relative flex-1 overflow-hidden bg-gradient-to-l ${exp.theme.hero}`}>
        <div className="relative container-app flex flex-col items-center justify-center py-20 text-center">
          <span className="badge bg-white/15 text-white ring-1 ring-white/30">
            <Headset className="h-3.5 w-3.5" />
            بيئة تفاعلية في المتصفح
          </span>
          <span className="mt-6 text-6xl">{exp.emoji}</span>
          <h1 className="mt-5 max-w-2xl text-4xl font-black leading-snug text-white sm:text-5xl">
            {exp.title}
          </h1>
          <p className="mt-5 max-w-xl leading-8 text-white/90">{exp.intro}</p>
          <div className="mt-8 grid max-w-2xl gap-4 text-sm sm:grid-cols-3">
            {[
              { icon: MousePointerClick, text: 'انقر على عناصر البيئة لاستكشافها' },
              { icon: Bot, text: 'استمع لشرح مساعد سَند لكل عنصر' },
              { icon: Trophy, text: 'أنجز المهام العملية واحصل على تقييمك' },
            ].map((s) => (
              <div key={s.text} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <s.icon className="mx-auto h-6 w-6 text-white" />
                <p className="mt-2 text-white/90">{s.text}</p>
              </div>
            ))}
          </div>
          <button onClick={onEnter} className="btn-accent mt-10 px-10 py-4 text-lg">
            <Sparkles className="h-6 w-6" />
            ادخل البيئة الافتراضية
          </button>
          <p className="mt-4 flex items-center gap-1.5 text-xs text-white/70">
            <Lock className="h-3.5 w-3.5" />
            تجولة كاملة من متصفحك — لا حاجة لأي أجهزة إضافية
          </p>
        </div>
      </section>
      <Footer />
    </div>
  );
}
