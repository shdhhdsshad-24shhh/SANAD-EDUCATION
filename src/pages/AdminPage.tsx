import { useEffect, useState, type FormEvent } from 'react';
import { Link, navigate } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { Category, Course, Unit, Lesson, Material } from '@/lib/types';
import { Header } from '@/components/Layout';
import { Spinner, EmptyState, ErrorState } from '@/components/States';
import {
  ShieldCheck,
  Plus,
  Trash2,
  Upload,
  FileText,
  BookOpen,
  Layers,
  X,
  Eye,
  EyeOff,
  School,
  Download,
} from 'lucide-react';

const MAX_FILE_MB = 20;

export default function AdminPage() {
  const { user, profile, isAdmin, loading: authLoading, profileLoading } = useAuth();
  const [tab, setTab] = useState<'courses' | 'content'>('courses');
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNewCourse, setShowNewCourse] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  useEffect(() => {
    if (authLoading || profileLoading) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (!isAdmin) return;
    (async () => {
      const [catsRes, coursesRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase
          .from('courses')
          .select('*, category:categories(name, slug, icon)')
          .order('sort_order'),
      ]);
      if (catsRes.error || coursesRes.error) {
        setError('تعذر تحميل بيانات الإدارة، حاول مجدداً');
      } else {
        setCategories(catsRes.data ?? []);
        setCourses(coursesRes.data ?? []);
      }
      setLoading(false);
    })();
  }, [user, authLoading, isAdmin, profileLoading]);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <Spinner />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="container-app flex flex-col items-center py-24 text-center">
          <div className="rounded-full bg-red-50 p-4">
            <ShieldCheck className="h-10 w-10 text-red-400" />
          </div>
          <h1 className="mt-5 text-2xl font-black text-navy-800">صلاحيات غير كافية</h1>
          <p className="mt-3 max-w-md text-sm leading-7 text-navy-500">
            هذه الصفحة مخصصة لمسؤولي النظام فقط. إذا كنت مسؤولاً، سجّل الدخول
            بالحساب الإداري الخاص بالمنصة.
          </p>
          <Link to="/" className="btn-primary mt-6 text-sm">
            العودة للرئيسية
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />

      <section className="bg-navy-800 py-10">
        <div className="container-app">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-sky-400 p-2.5">
              <ShieldCheck className="h-6 w-6 text-navy-800" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">لوحة الإدارة</h1>
              <p className="text-sm text-navy-200">
                مرحباً {profile?.full_name} — تدير {courses.length} مقرراً
              </p>
            </div>
          </div>

          <div className="mt-6 flex gap-2">
            <button
              onClick={() => setTab('courses')}
              className={`badge px-5 py-2.5 ${
                tab === 'courses' ? 'bg-sky-400 text-navy-800' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <School className="h-4 w-4" />
              المقررات
            </button>
            <button
              onClick={() => setTab('content')}
              className={`badge px-5 py-2.5 ${
                tab === 'content' ? 'bg-sky-400 text-navy-800' : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Layers className="h-4 w-4" />
              الوحدات والمواد
            </button>
          </div>
        </div>
      </section>

      <section className="container-app py-10">
        {error ? (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        ) : loading ? (
          <Spinner />
        ) : tab === 'courses' ? (
          <CoursesTab
            courses={courses}
            categories={categories}
            showNew={showNewCourse}
            setShowNew={setShowNewCourse}
            onCreated={(c) => setCourses((prev) => [...prev, c])}
            onUpdated={(c) =>
              setCourses((prev) => prev.map((x) => (x.id === c.id ? c : x)))
            }
            onDeleted={(id) => {
              setCourses((prev) => prev.filter((c) => c.id !== id));
              if (selectedCourse?.id === id) setSelectedCourse(null);
            }}
          />
        ) : (
          <ContentTab
            courses={courses}
            selectedCourse={selectedCourse}
            setSelectedCourse={setSelectedCourse}
          />
        )}
      </section>
    </div>
  );
}

/* ---------- Courses tab ---------- */

function CoursesTab({
  courses,
  categories,
  showNew,
  setShowNew,
  onCreated,
  onUpdated,
  onDeleted,
}: {
  courses: Course[];
  categories: Category[];
  showNew: boolean;
  setShowNew: (v: boolean) => void;
  onCreated: (c: Course) => void;
  onUpdated: (c: Course) => void;
  onDeleted: (id: string) => void;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black text-navy-800">إدارة المقررات</h2>
        <button onClick={() => setShowNew(true)} className="btn-primary text-sm">
          <Plus className="h-4 w-4" />
          مقرر جديد
        </button>
      </div>

      {showNew && (
        <NewCourseForm
          categories={categories}
          onClose={() => setShowNew(false)}
          onCreated={(c) => {
            onCreated(c);
            setShowNew(false);
          }}
        />
      )}

      {courses.length === 0 ? (
        <div className="mt-6">
          <EmptyState message="لا توجد مقررات بعد. أنشئ أول مقرر للمنصة." />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <CourseAdminCard
              key={c.id}
              course={c}
              categories={categories}
              onUpdated={onUpdated}
              onDeleted={onDeleted}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function NewCourseForm({
  categories,
  onClose,
  onCreated,
}: {
  categories: Category[];
  onClose: () => void;
  onCreated: (c: Course) => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? '');
  const [semester, setSemester] = useState(1);
  const [level, setLevel] = useState('مستوى أول');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase
      .from('courses')
      .insert({
        title: title.trim(),
        description: description.trim() || null,
        category_id: categoryId || null,
        semester,
        level,
      })
      .select('*, category:categories(name, slug, icon)')
      .single();
    setBusy(false);
    if (err || !data) {
      setError('تعذر إنشاء المقرر، تأكد من الحقول وحاول مجدداً');
      return;
    }
    onCreated(data as Course);
  };

  return (
    <div className="card mt-6 border-sky-200 bg-sky-50/50 p-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-bold text-navy-800">
          <Plus className="h-5 w-5 text-sky-500" />
          إضافة مقرر جديد
        </h3>
        <button onClick={onClose} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-100">
          <X className="h-5 w-5" />
        </button>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>}
      <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">عنوان المقرر</label>
          <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: مبادئ التسويق" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">الوصف</label>
          <textarea className="input min-h-20" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="وصف مختصر لمحتوى المقرر" />
        </div>
        <div>
          <label className="label">التصنيف</label>
          <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">الفصل الدراسي</label>
          <select className="input" value={semester} onChange={(e) => setSemester(Number(e.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={s}>الفصل {s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">المستوى</label>
          <select className="input" value={level} onChange={(e) => setLevel(e.target.value)}>
            {['مستوى أول', 'مستوى ثاني', 'مستوى ثالث', 'مستوى رابع'].map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? 'جارٍ الإنشاء...' : 'إنشاء المقرر'}
          </button>
        </div>
      </form>
    </div>
  );
}

function CourseAdminCard({
  course,
  categories,
  onUpdated,
  onDeleted,
}: {
  course: Course;
  categories: Category[];
  onUpdated: (c: Course) => void;
  onDeleted: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(course.title);
  const [description, setDescription] = useState(course.description ?? '');
  const [categoryId, setCategoryId] = useState(course.category_id ?? '');
  const [semester, setSemester] = useState(course.semester);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = async () => {
    setBusy(true);
    const { data } = await supabase
      .from('courses')
      .update({
        title: title.trim(),
        description: description.trim() || null,
        category_id: categoryId || null,
        semester,
      })
      .eq('id', course.id)
      .select('*, category:categories(name, slug, icon)')
      .single();
    setBusy(false);
    if (data) {
      onUpdated(data as Course);
      setEditing(false);
    }
  };

  const togglePublish = async () => {
    const { data } = await supabase
      .from('courses')
      .update({ is_published: !course.is_published })
      .eq('id', course.id)
      .select('*, category:categories(name, slug, icon)')
      .single();
    if (data) onUpdated(data as Course);
  };

  const remove = async () => {
    const { error: err } = await supabase.from('courses').delete().eq('id', course.id);
    if (!err) onDeleted(course.id);
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-navy-800 p-2.5">
            <BookOpen className="h-5 w-5 text-sky-400" />
          </div>
          <div>
            <h3 className="font-bold text-navy-800">{course.title}</h3>
            <span className="text-xs text-navy-400">
              {course.category?.name} · الفصل {course.semester}
            </span>
          </div>
        </div>
        <button
          onClick={togglePublish}
          className={`badge gap-1 ${
            course.is_published ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
          }`}
          title={course.is_published ? 'منشور — اضغط للإخفاء' : 'مخفي — اضغط للنشر'}
        >
          {course.is_published ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {course.is_published ? 'منشور' : 'مسودة'}
        </button>
      </div>

      {editing ? (
        <div className="mt-4 space-y-3 border-t border-navy-50 pt-4">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className="input min-h-16" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <select className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select className="input" value={semester} onChange={(e) => setSemester(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>الفصل {s}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={save} disabled={busy} className="btn-primary flex-1 text-xs">
              حفظ
            </button>
            <button onClick={() => setEditing(false)} className="btn-outline flex-1 text-xs">
              إلغاء
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-3 line-clamp-2 text-sm leading-7 text-navy-500">{course.description}</p>
      )}

      <div className="mt-4 flex gap-2 border-t border-navy-50 pt-4">
        {!editing && (
          <button onClick={() => setEditing(true)} className="btn-outline flex-1 text-xs">
            تعديل
          </button>
        )}
        {confirmDelete ? (
          <>
            <button onClick={remove} className="btn-danger flex-1 text-xs">
              تأكيد الحذف
            </button>
            <button onClick={() => setConfirmDelete(false)} className="btn-ghost text-xs">
              تراجع
            </button>
          </>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="btn-danger" title="حذف المقرر">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Content tab: units, lessons, materials ---------- */

function ContentTab({
  courses,
  selectedCourse,
  setSelectedCourse,
}: {
  courses: Course[];
  selectedCourse: Course | null;
  setSelectedCourse: (c: Course | null) => void;
}) {
  const [units, setUnits] = useState<Unit[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedCourse) return;
    setLoading(true);
    (async () => {
      const unitsRes = await supabase
        .from('units')
        .select('*')
        .eq('course_id', selectedCourse.id)
        .order('sort_order');
      setUnits(unitsRes.data ?? []);
      const unitIds = (unitsRes.data ?? []).map((u) => u.id);
      if (unitIds.length) {
        const [lessonsRes, matsRes] = await Promise.all([
          supabase.from('lessons').select('*').in('unit_id', unitIds).order('sort_order'),
          supabase.from('materials').select('*').eq('course_id', selectedCourse.id),
        ]);
        setLessons(lessonsRes.data ?? []);
        setMaterials(matsRes.data ?? []);
      } else {
        setLessons([]);
        const matsRes = await supabase.from('materials').select('*').eq('course_id', selectedCourse.id);
        setMaterials(matsRes.data ?? []);
      }
      setLoading(false);
    })();
  }, [selectedCourse]);

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <h2 className="text-xl font-black text-navy-800">اختر مقرراً</h2>
        <div className="mt-4 space-y-2">
          {courses.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCourse(c)}
              className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-right transition ${
                selectedCourse?.id === c.id
                  ? 'border-sky-400 bg-sky-50'
                  : 'border-navy-100 bg-white hover:border-sky-300'
              }`}
            >
              <BookOpen className="h-5 w-5 shrink-0 text-navy-500" />
              <div className="flex-1">
                <p className="text-sm font-bold text-navy-800">{c.title}</p>
                <p className="text-xs text-navy-400">{c.category?.name}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-2">
        {!selectedCourse ? (
          <EmptyState message="اختر مقرراً من القائمة لإدارة وحداته ومواده." />
        ) : loading ? (
          <Spinner />
        ) : (
          <div className="space-y-8">
            <UnitsManager
              course={selectedCourse}
              units={units}
              lessons={lessons}
              onChange={async () => {
                const unitsRes = await supabase
                  .from('units')
                  .select('*')
                  .eq('course_id', selectedCourse.id)
                  .order('sort_order');
                setUnits(unitsRes.data ?? []);
                const unitIds = (unitsRes.data ?? []).map((u) => u.id);
                if (unitIds.length) {
                  const lessonsRes = await supabase
                    .from('lessons')
                    .select('*')
                    .in('unit_id', unitIds)
                    .order('sort_order');
                  setLessons(lessonsRes.data ?? []);
                } else setLessons([]);
              }}
            />
            <MaterialsManager
              course={selectedCourse}
              units={units}
              materials={materials}
              onChange={async () => {
                const matsRes = await supabase
                  .from('materials')
                  .select('*')
                  .eq('course_id', selectedCourse.id);
                setMaterials(matsRes.data ?? []);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function UnitsManager({
  course,
  units,
  lessons,
  onChange,
}: {
  course: Course;
  units: Unit[];
  lessons: Lesson[];
  onChange: () => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    await supabase.from('units').insert({
      course_id: course.id,
      title: title.trim(),
      description: description.trim() || null,
      sort_order: units.length + 1,
    });
    setBusy(false);
    setTitle('');
    setDescription('');
    await onChange();
  };

  const remove = async (id: string) => {
    await supabase.from('units').delete().eq('id', id);
    await onChange();
  };

  return (
    <div className="card p-6">
      <h3 className="flex items-center gap-2 font-black text-navy-800">
        <Layers className="h-5 w-5 text-sky-500" />
        وحدات التعلم — {course.title}
      </h3>

      <div className="mt-4 space-y-2">
        {units.length === 0 && <p className="text-sm text-navy-400">لا توجد وحدات بعد.</p>}
        {units.map((u, i) => (
          <div key={u.id} className="flex items-start gap-3 rounded-xl border border-navy-100 p-3.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-xs font-bold text-sky-400">
              {i + 1}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-navy-800">{u.title}</p>
              {u.description && <p className="text-xs leading-6 text-navy-400">{u.description}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {lessons
                  .filter((l) => l.unit_id === u.id)
                  .map((l) => (
                    <span key={l.id} className="badge bg-navy-50 text-[10px] text-navy-600">
                      {l.title}
                    </span>
                  ))}
              </div>
            </div>
            <button onClick={() => remove(u.id)} className="rounded-lg p-1.5 text-navy-300 hover:bg-red-50 hover:text-red-500" title="حذف الوحدة">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={add} className="mt-4 grid gap-3 border-t border-navy-50 pt-4 sm:grid-cols-[1fr_1fr_auto]">
        <input className="input" placeholder="عنوان الوحدة" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input className="input" placeholder="وصف مختصر (اختياري)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <button type="submit" disabled={busy} className="btn-primary text-xs">
          <Plus className="h-4 w-4" />
          إضافة
        </button>
      </form>
    </div>
  );
}

function MaterialsManager({
  course,
  units,
  materials,
  onChange,
}: {
  course: Course;
  units: Unit[];
  materials: Material[];
  onChange: () => Promise<void>;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unitId, setUnitId] = useState('');

  const upload = async (file: File) => {
    setError(null);
    if (file.type !== 'application/pdf') {
      setError('يُسمح فقط بملفات PDF');
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`حجم الملف يتجاوز ${MAX_FILE_MB} ميجابايت`);
      return;
    }
    setUploading(true);
    const safeName = file.name.replace(/[^\u0600-\u06FF\w.\-]/g, '_');
    const path = `${course.id}/${Date.now()}_${safeName}`;
    const { error: upErr } = await supabase.storage
      .from('course-materials')
      .upload(path, file, { contentType: 'application/pdf' });
    if (upErr) {
      setError('تعذر رفع الملف، حاول مجدداً');
      setUploading(false);
      return;
    }
    const { error: dbErr } = await supabase.from('materials').insert({
      course_id: course.id,
      unit_id: unitId || null,
      title: file.name.replace(/\.pdf$/i, ''),
      file_path: path,
      file_size: file.size,
      uploaded_by: (await supabase.auth.getUser()).data.user?.id,
    });
    if (dbErr) {
      await supabase.storage.from('course-materials').remove([path]);
      setError('تعذر حفظ بيانات الملف');
      setUploading(false);
      return;
    }
    setUploading(false);
    setUnitId('');
    await onChange();
  };

  const remove = async (m: Material) => {
    await supabase.storage.from('course-materials').remove([m.file_path]);
    await supabase.from('materials').delete().eq('id', m.id);
    await onChange();
  };

  const openPdf = async (filePath: string) => {
    const { data } = await supabase.storage.from('course-materials').createSignedUrl(filePath, 3600);
    if (data?.signedUrl) window.open(data.signedUrl, '_blank');
  };

  return (
    <div className="card p-6">
      <h3 className="flex items-center gap-2 font-black text-navy-800">
        <FileText className="h-5 w-5 text-sky-500" />
        مواد المقرر (PDF)
      </h3>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-navy-200 bg-navy-50/50 px-6 py-8 text-center transition hover:border-sky-400 hover:bg-sky-50">
        <Upload className="h-7 w-7 text-sky-500" />
        <span className="text-sm font-semibold text-navy-700">
          {uploading ? 'جارٍ الرفع...' : 'اختر ملف PDF لرفعه'}
        </span>
        <span className="text-xs text-navy-400">الحد الأقصى {MAX_FILE_MB} ميجابايت</span>
        <input
          type="file"
          accept="application/pdf"
          className="hidden"
          disabled={uploading}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = '';
          }}
        />
      </label>
      {error && <p className="mt-3 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>}

      <div className="mt-4">
        <label className="label">ربط الملف بوحدة (اختياري)</label>
        <select className="input" value={unitId} onChange={(e) => setUnitId(e.target.value)}>
          <option value="">بدون وحدة محددة</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>{u.title}</option>
          ))}
        </select>
      </div>

      <div className="mt-5 space-y-2">
        {materials.length === 0 ? (
          <p className="text-sm text-navy-400">لم تُرفع مواد بعد.</p>
        ) : (
          materials.map((m) => {
            const unit = units.find((u) => u.id === m.unit_id);
            return (
              <div key={m.id} className="flex items-center gap-3 rounded-xl border border-navy-100 px-4 py-3">
                <FileText className="h-5 w-5 shrink-0 text-red-400" />
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-medium text-navy-700">{m.title}</p>
                  <p className="text-xs text-navy-400">
                    {unit ? `الوحدة: ${unit.title} · ` : ''}
                    {m.file_size ? `${(m.file_size / 1024 / 1024).toFixed(1)} MB` : ''}
                  </p>
                </div>
                <button onClick={() => openPdf(m.file_path)} className="rounded-lg p-2 text-navy-400 hover:bg-navy-50 hover:text-navy-700" title="عرض">
                  <Download className="h-4 w-4" />
                </button>
                <button onClick={() => remove(m)} className="rounded-lg p-2 text-navy-300 hover:bg-red-50 hover:text-red-500" title="حذف">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
