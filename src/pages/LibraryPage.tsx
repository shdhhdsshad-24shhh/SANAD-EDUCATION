import { useEffect, useState, useMemo } from 'react';
import { Link, navigate } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import type { Category, Course } from '@/lib/types';
import { Header, Footer } from '@/components/Layout';
import { Spinner, ErrorState, EmptyState } from '@/components/States';
import {
  Megaphone,
  Calculator,
  Briefcase,
  Monitor,
  BookOpen,
  Search,
  Clock,
  Layers,
  Sparkles,
} from 'lucide-react';

const ICONS: Record<string, typeof Megaphone> = {
  megaphone: Megaphone,
  calculator: Calculator,
  briefcase: Briefcase,
  monitor: Monitor,
};

export default function LibraryPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    (async () => {
      const [catsRes, coursesRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase
          .from('courses')
          .select('*, category:categories(name, slug, icon)')
          .eq('is_published', true)
          .order('sort_order'),
      ]);
      if (catsRes.error || coursesRes.error) {
        setError('تعذر تحميل المقررات، حاول مجدداً');
      } else {
        setCategories(catsRes.data ?? []);
        setCourses(coursesRes.data ?? []);
      }
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(
    () =>
      courses.filter(
        (c) =>
          (activeCat === 'all' || c.category?.slug === activeCat) &&
          (!query.trim() || c.title.includes(query.trim()))
      ),
    [courses, activeCat, query]
  );

  return (
    <div className="min-h-screen">
      <Header />

      <section className="bg-navy-800 py-12">
        <div className="container-app">
          <h1 className="text-3xl font-black text-white sm:text-4xl">مكتبة المقررات</h1>
          <p className="mt-3 max-w-2xl text-navy-100">
            مقررات الكليات التقنية منظمة حسب التخصص والفصل الدراسي، مع وحدات تعلم
            ومواد PDF وجلسات دراسة ذكية لكل مقرر.
          </p>
        </div>
      </section>

      <section className="container-app py-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveCat('all')}
              className={`badge px-4 py-2 ${
                activeCat === 'all' ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-navy-50'
              }`}
            >
              الكل
            </button>
            {categories.map((c) => {
              const Icon = ICONS[c.icon] ?? BookOpen;
              return (
                <button
                  key={c.id}
                  onClick={() => setActiveCat(c.slug)}
                  className={`badge gap-1.5 px-4 py-2 ${
                    activeCat === c.slug ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-navy-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c.name}
                </button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
            <input
              className="input pr-10"
              placeholder="ابحث عن مقرر..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorState message={error} />
        ) : filtered.length === 0 ? (
          <EmptyState message="لا توجد مقررات مطابقة. جرّب كلمة بحث أخرى أو تصنيفاً مختلفاً." />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => (
              <Link key={c.id} to={`/course/${c.id}`} className="card card-hover overflow-hidden group">
                <div className="relative flex h-28 items-center justify-center bg-gradient-to-l from-navy-800 to-sky-700">
                  <BookOpen className="h-10 w-10 text-white/80" />
                  <span className="absolute top-3 left-3 badge bg-white/90 text-navy-700">
                    <Layers className="h-3 w-3" />
                    الفصل {c.semester}
                  </span>
                </div>
                <div className="p-5">
                  <span className="badge bg-sky-50 text-sky-700">{c.category?.name}</span>
                  <h3 className="mt-2 text-lg font-bold text-navy-800 group-hover:text-sky-700 transition">
                    {c.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-7 text-navy-500">{c.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-navy-50 pt-4">
                    <span className="flex items-center gap-1.5 text-xs text-navy-400">
                      <Clock className="h-3.5 w-3.5" />
                      {c.level}
                    </span>
                    <span className="btn-accent pointer-events-none px-4 py-1.5 text-xs">
                      <Sparkles className="h-3.5 w-3.5" />
                      ادرس مع سند AI
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
