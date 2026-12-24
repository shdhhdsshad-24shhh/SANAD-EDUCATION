import { useEffect, useState } from 'react';
import { Link, navigate, useRouterPath } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Course, Unit, Lesson, Material } from '@/lib/types';
import { Header, Footer } from '@/components/Layout';
import { Spinner, ErrorState } from '@/components/States';
import {
  Sparkles,
  FileText,
  BookOpen,
  CheckCircle2,
  Circle,
  Layers,
  ChevronLeft,
  Download,
  UserPlus,
  ArrowRight,
} from 'lucide-react';

export default function CoursePage() {
  const path = useRouterPath();
  const courseId = path.split('/')[2];
  const { user } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [enrolled, setEnrolled] = useState(false);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    (async () => {
      const [courseRes, unitsRes] = await Promise.all([
        supabase
          .from('courses')
          .select('*, category:categories(name, slug, icon)')
          .eq('id', courseId)
          .maybeSingle(),
        supabase.from('units').select('*').eq('course_id', courseId).order('sort_order'),
      ]);
      if (courseRes.error || unitsRes.error || !courseRes.data) {
        setError('تعذر تحميل المقرر');
        setLoading(false);
        return;
      }
      setCourse(courseRes.data);
      setUnits(unitsRes.data ?? []);

      const unitIds = (unitsRes.data ?? []).map((u) => u.id);
      if (unitIds.length) {
        const lessonsRes = await supabase
          .from('lessons')
          .select('*')
          .in('unit_id', unitIds)
          .order('sort_order');
        if (lessonsRes.data) setLessons(lessonsRes.data);
      }
      if (user) {
        const [matRes, enrollRes, progRes] = await Promise.all([
          supabase.from('materials').select('*').eq('course_id', courseId),
          supabase.from('enrollments').select('id').eq('course_id', courseId).eq('user_id', user.id).maybeSingle(),
          supabase.from('progress').select('lesson_id').eq('user_id', user.id),
        ]);
        if (matRes.data) setMaterials(matRes.data);
        if (enrollRes.data) setEnrolled(true);
        if (progRes.data) setDone(new Set(progRes.data.map((p: { lesson_id: string }) => p.lesson_id)));
      }
      setLoading(false);
    })();
  }, [courseId, user]);

  const join = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setJoining(true);
    const { error: err } = await supabase.from('enrollments').insert({ course_id: courseId });
    if (!err) setEnrolled(true);
    setJoining(false);
  };

  const toggleLesson = async (lessonId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (done.has(lessonId)) {
      await supabase.from('progress').delete().eq('user_id', user.id).eq('lesson_id', lessonId);
      setDone((prev) => {
        const next = new Set(prev);
        next.delete(lessonId);
        return next;
      });
    } else {
      await supabase.from('progress').insert({ lesson_id: lessonId });
      setDone((prev) => new Set(prev).add(lessonId));
    }
  };

  const openPdf = async (filePath: string) => {
    const { data } = await supabase.storage
      .from('course-materials')
      .createSignedUrl(filePath, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <Spinner />
      </div>
    );
  }
  if (error || !course) {
    return (
      <div className="min-h-screen">
        <Header />
        <ErrorState message={error ?? 'المقرر غير موجود'} />
        <div className="text-center pb-10">
          <Link to="/library" className="btn-outline text-sm">
            <ArrowRight className="h-4 w-4" />
            العودة للمكتبة
          </Link>
        </div>
      </div>
    );
  }

  const totalLessons = lessons.length;
  const doneCount = lessons.filter((l) => done.has(l.id)).length;
  const pct = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;

  return (
    <div className="min-h-screen">
      <Header />

      <section className="bg-navy-800 py-12">
        <div className="container-app">
          <Link to="/library" className="mb-4 inline-flex items-center gap-1 text-sm text-sky-300 hover:text-sky-200">
            <ArrowRight className="h-4 w-4" />
            مكتبة المقررات
          </Link>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-2xl">
              <span className="badge bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">
                {course.category?.name} · الفصل {course.semester}
              </span>
              <h1 className="mt-3 text-3xl font-black text-white sm:text-4xl">{course.title}</h1>
              <p className="mt-4 leading-8 text-navy-100">{course.description}</p>
            </div>
            <div className="flex flex-col gap-3">
              <Link to={`/assistant?course=${course.id}`} className="btn-accent px-6 py-3 text-base">
                <Sparkles className="h-5 w-5" />
                ادرس مع سند AI
              </Link>
              {enrolled ? (
                <span className="badge justify-center bg-emerald-500/15 px-4 py-2.5 text-emerald-300 ring-1 ring-emerald-400/30">
                  <CheckCircle2 className="h-4 w-4" />
                  أنت مسجل في هذا المقرر
                </span>
              ) : (
                <button onClick={join} disabled={joining} className="btn border border-white/30 bg-white/10 px-6 py-3 text-white hover:bg-white/20">
                  <UserPlus className="h-5 w-5" />
                  {joining ? 'جارٍ التسجيل...' : 'سجّل في المقرر'}
                </button>
              )}
            </div>
          </div>
          {enrolled && totalLessons > 0 && (
            <div className="mt-8 max-w-md">
              <div className="mb-1.5 flex justify-between text-xs text-navy-200">
                <span>تقدمك في المقرر</span>
                <span>{pct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-navy-900">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="container-app grid gap-8 py-12 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div>
            <h2 className="text-xl font-black text-navy-800">وحدات التعلم</h2>
            <div className="mt-5 space-y-4">
              {units.length === 0 && (
                <p className="text-sm text-navy-400">لم تُضف وحدات لهذا المقرر بعد.</p>
              )}
              {units.map((u, idx) => {
                const unitLessons = lessons.filter((l) => l.unit_id === u.id);
                return (
                  <div key={u.id} className="card p-5">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-800 font-display font-bold text-sky-400">
                        {idx + 1}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-navy-800">{u.title}</h3>
                        <p className="mt-1 text-sm leading-7 text-navy-500">{u.description}</p>
                        {unitLessons.length > 0 && (
                          <ul className="mt-4 space-y-1 border-t border-navy-50 pt-3">
                            {unitLessons.map((l) => (
                              <li key={l.id}>
                                <button
                                  onClick={() => toggleLesson(l.id)}
                                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-right text-sm transition hover:bg-navy-50"
                                >
                                  {done.has(l.id) ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                                  ) : (
                                    <Circle className="h-4 w-4 shrink-0 text-navy-300" />
                                  )}
                                  <span className={done.has(l.id) ? 'text-navy-400 line-through' : 'text-navy-700'}>
                                    {l.title}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h3 className="flex items-center gap-2 font-bold text-navy-800">
              <FileText className="h-5 w-5 text-sky-500" />
              المواد والملاحق (PDF)
            </h3>
            {materials.length === 0 ? (
              <p className="mt-3 text-sm text-navy-400">لا توجد مواد مرفوعة بعد لهذا المقرر.</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {materials.map((m) => (
                  <li key={m.id}>
                    <button
                      onClick={() => openPdf(m.file_path)}
                      className="flex w-full items-center gap-3 rounded-xl border border-navy-100 px-4 py-3 text-right transition hover:border-sky-300 hover:bg-sky-50"
                    >
                      <FileText className="h-5 w-5 shrink-0 text-red-400" />
                      <span className="flex-1 text-sm font-medium text-navy-700">{m.title}</span>
                      <Download className="h-4 w-4 text-navy-300" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card bg-gradient-to-b from-sky-50 to-white p-5">
            <h3 className="flex items-center gap-2 font-bold text-navy-800">
              <BookOpen className="h-5 w-5 text-sky-500" />
              جاهز للدراسة؟
            </h3>
            <p className="mt-2 text-sm leading-7 text-navy-500">
              اطلب من مساعد سَند شرح أي وحدة، أو تلخيصها، أو اختبارك فيها.
            </p>
            <Link to={`/assistant?course=${course.id}`} className="btn-primary mt-4 w-full text-sm">
              <Sparkles className="h-4 w-4" />
              ادرس مع سند AI
            </Link>
            <Link to="/vr" className="btn-outline mt-2 w-full text-sm">
              <Layers className="h-4 w-4" />
              البيئات الافتراضية التفاعلية
            </Link>
          </div>
        </aside>
      </section>

      <Footer />
    </div>
  );
}
