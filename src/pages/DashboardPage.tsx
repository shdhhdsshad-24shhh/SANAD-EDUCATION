import { useEffect, useState } from 'react';
import { Link, navigate } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Course, Enrollment, ProgressRow, QuizResult, StudySession } from '@/lib/types';
import { Header, Footer } from '@/components/Layout';
import { Spinner, EmptyState, ErrorState } from '@/components/States';
import {
  BookOpen,
  PlayCircle,
  BrainCircuit,
  Headset,
  ClipboardCheck,
  TrendingUp,
  Sparkles,
  ArrowLeft,
  Award,
  Flame,
  Backpack,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [progress, setProgress] = useState<ProgressRow[]>([]);
  const [quizzes, setQuizzes] = useState<QuizResult[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    (async () => {
      const [enrollRes, coursesRes, progRes, quizRes, sessRes] = await Promise.all([
        supabase.from('enrollments').select('*').eq('user_id', user.id),
        supabase.from('courses').select('*, category:categories(name, slug, icon)').eq('is_published', true),
        supabase.from('progress').select('*').eq('user_id', user.id),
        supabase.from('quiz_results').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
        supabase.from('study_sessions').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(5),
      ]);
      const failed = [enrollRes, coursesRes, progRes, quizRes, sessRes].some((r) => r.error);
      if (failed) {
        setError('تعذر تحميل بياناتك، تحقق من اتصالك ثم أعد المحاولة.');
      } else {
        setEnrollments(enrollRes.data ?? []);
        setCourses(coursesRes.data ?? []);
        setProgress(progRes.data ?? []);
        setQuizzes(quizRes.data ?? []);
        setSessions(sessRes.data ?? []);
      }
      setLoading(false);
    })();
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen">
        <Header />
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      </div>
    );
  }

  const myCourses = courses.filter((c) => enrollments.some((e) => e.course_id === c.id));
  const avgScore =
    quizzes.length > 0
      ? Math.round(quizzes.reduce((acc, q) => acc + (q.total ? (q.score / q.total) * 100 : 0), 0) / quizzes.length)
      : null;

  const quickActions = [
    { to: '/library', icon: BookOpen, title: 'مكتبة المقررات', text: 'استكشف واختر مقرراتك' },
    { to: '/assistant', icon: BrainCircuit, title: 'جلسة دراسة AI', text: 'اسأل، لخّص، اُختبر' },
    { to: '/vr', icon: Headset, title: 'التجارب الافتراضية', text: '7 بيئات تفاعلية لكل التخصصات' },
    { to: '/my-files', icon: Backpack, title: 'ملفاتي التعليمية', text: 'ارفع حقيبتك وادرس مع سند' },
  ];

  return (
    <div className="min-h-screen">
      <Header />

      <section className="bg-navy-800 py-10">
        <div className="container-app">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black text-white sm:text-3xl">
                أهلاً، {profile?.full_name ?? 'طالبنا'} 
              </h1>
              <p className="mt-2 text-navy-100">تابع تقدمك وواصل رحلتك التعليمية من حيث توقفت.</p>
            </div>
            <Link to="/assistant" className="btn-accent">
              <Sparkles className="h-4 w-4" />
              جلسة دراسة جديدة
            </Link>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: BookOpen, label: 'مقرراتي', value: myCourses.length, suffix: 'مقرر' },
              { icon: ClipboardCheck, label: 'دروس مكتملة', value: progress.length, suffix: 'درس' },
              { icon: Award, label: 'متوسط الاختبارات', value: avgScore ?? 0, suffix: '%' },
              { icon: BrainCircuit, label: 'جلسات ذكاء اصطناعي', value: sessions.length, suffix: 'جلسة' },
            ].map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                <s.icon className="h-6 w-6 text-sky-400" />
                <p className="mt-3 font-display text-3xl font-black text-white">
                  {s.value}
                  <span className="mr-1.5 text-xs font-medium text-navy-200">{s.suffix}</span>
                </p>
                <p className="mt-1 text-xs text-navy-200">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-app py-10">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div>
              <h2 className="text-xl font-black text-navy-800">مقرراتي</h2>
              {myCourses.length === 0 ? (
                <div className="mt-4">
                  <EmptyState message="لم تسجل في أي مقرر بعد. استكشف مكتبة المقررات واختر ما يناسبك." />
                  <div className="mt-4 text-center">
                    <Link to="/library" className="btn-primary text-sm">
                      استكشف المقررات
                      <ArrowLeft className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {myCourses.map((c) => (
                    <Link key={c.id} to={`/course/${c.id}`} className="card card-hover p-5">
                      <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-navy-800 p-2.5">
                          <BookOpen className="h-5 w-5 text-sky-400" />
                        </div>
                        <div>
                          <h3 className="font-bold text-navy-800">{c.title}</h3>
                          <span className="text-xs text-navy-400">{c.category?.name}</span>
                        </div>
                      </div>
                      <span className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-sky-600">
                        <PlayCircle className="h-4 w-4" />
                        متابعة الدراسة
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className="text-xl font-black text-navy-800">نتائج الاختبارات</h2>
              {quizzes.length === 0 ? (
                <div className="mt-4">
                  <EmptyState message="لا توجد نتائج اختبارات بعد. ابدأ جلسة مع مساعد سند وجرّب اختباراً قصيراً." />
                </div>
              ) : (
                <div className="card mt-4 divide-y divide-navy-50">
                  {quizzes.map((q) => {
                    const pctScore = q.total ? Math.round((q.score / q.total) * 100) : 0;
                    return (
                      <div key={q.id} className="flex items-center justify-between gap-4 p-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 items-center justify-center rounded-xl font-display text-sm font-bold ${
                              pctScore >= 80
                                ? 'bg-emerald-50 text-emerald-600'
                                : pctScore >= 50
                                  ? 'bg-amber-50 text-amber-600'
                                  : 'bg-red-50 text-red-500'
                            }`}
                          >
                            {pctScore}%
                          </div>
                          <div>
                            <p className="text-sm font-bold text-navy-800">{q.title}</p>
                            <p className="text-xs text-navy-400">
                              {q.score} من {q.total}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-navy-300">
                          {new Date(q.created_at).toLocaleDateString('ar-SA')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <aside className="space-y-4">
            <div className="card p-5">
              <h3 className="flex items-center gap-2 font-bold text-navy-800">
                <TrendingUp className="h-5 w-5 text-sky-500" />
                إجراءات سريعة
              </h3>
              <div className="mt-4 space-y-2">
                {quickActions.map((a) => (
                  <Link
                    key={a.to}
                    to={a.to}
                    className="flex items-center gap-3 rounded-xl border border-navy-100 p-3 transition hover:border-sky-300 hover:bg-sky-50"
                  >
                    <a.icon className="h-5 w-5 shrink-0 text-navy-600" />
                    <div>
                      <p className="text-sm font-bold text-navy-800">{a.title}</p>
                      <p className="text-xs text-navy-400">{a.text}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            <div className="card bg-gradient-to-b from-sky-50 to-white p-5">
              <h3 className="flex items-center gap-2 font-bold text-navy-800">
                <Flame className="h-5 w-5 text-amber-500" />
                توصيات المساعد
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm leading-7 text-navy-600">
                <li className="flex gap-2">
                  <span className="text-sky-500">•</span>
                  راجع درس «المزيج التسويقي» قبل الاختبار القادم.
                </li>
                <li className="flex gap-2">
                  <span className="text-sky-500">•</span>
                  جرّب اختباراً قصيراً في سلوك المستهلك.
                </li>
                <li className="flex gap-2">
                  <span className="text-sky-500">•</span>
                  طبّق ما تعلمته في البيئات الافتراضية.
                </li>
              </ul>
            </div>

            <div className="card overflow-hidden">
              <div className="bg-gradient-to-l from-sky-600 to-navy-700 p-5">
                <h3 className="flex items-center gap-2 font-black text-white">
                  <Backpack className="h-5 w-5 text-sky-300" />
                  ارفع حقيبتك وادرس مع سند
                </h3>
                <p className="mt-2 text-xs leading-6 text-navy-100">
                  ارفع محاضراتك (PDF / PowerPoint / Word) وادرسها مع مساعد ذكي يجيب من
                  محتواها فقط، مع ذكر الصفحة أو الشريحة المصدر.
                </p>
                <Link to="/my-files" className="btn-accent mt-4 w-full text-sm">
                  <Backpack className="h-4 w-4" />
                  ملفاتي التعليمية
                </Link>
              </div>
            </div>

            <div className="card p-5">
              <h3 className="font-bold text-navy-800">آخر جلسات الدراسة</h3>
              {sessions.length === 0 ? (
                <p className="mt-2 text-sm text-navy-400">لا توجد جلسات مسجلة بعد.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {sessions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between rounded-lg bg-navy-50 px-3 py-2 text-xs">
                      <span className="font-medium text-navy-700">{s.title}</span>
                      <span className="text-navy-400">{s.message_count} رسالة</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      </section>

      <Footer />
    </div>
  );
}
