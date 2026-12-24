import { useEffect, useState } from 'react';
import { Link } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import type { Category, Course } from '@/lib/types';
import { Header, Footer } from '@/components/Layout';
import {
  BrainCircuit,
  Headset,
  LibraryBig,
  ArrowLeft,
  Sparkles,
  Bot,
  LineChart,
  Megaphone,
  Calculator,
  Briefcase,
  Monitor,
  BookOpen,
  BadgeCheck,
  CheckCircle2,
} from 'lucide-react';

const ICONS: Record<string, typeof Megaphone> = {
  megaphone: Megaphone,
  calculator: Calculator,
  briefcase: Briefcase,
  monitor: Monitor,
};

const HERO_IMG =
  'https://images.pexels.com/photos/8457443/pexels-photo-8457443.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const AI_IMG =
  'https://images.pexels.com/photos/8386440/pexels-photo-8386440.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const STORE_IMG =
  'https://images.pexels.com/photos/33690927/pexels-photo-33690927.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';
const STUDY_IMG =
  'https://images.pexels.com/photos/7972949/pexels-photo-7972949.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

const FEATURES = [
  {
    icon: BrainCircuit,
    title: 'مساعد ذكي يفهم مقررِك',
    text: 'يرفع أستاذ المقرر المواد، ويفهرسها سَند ليشرح الدروس ويجيب عن أسئلتك استناداً إلى محتواها الفعلي.',
  },
  {
    icon: Headset,
    title: 'تعلّم غامر بالواقع الافتراضي',
    text: 'دخل متجراً افتراضياً حقيقياً، طبّق مفاهيم التسويق على الرفوف والمنتجات، واستمع لشرح الموجّه الذكي أثناء التجول.',
  },
  {
    icon: LibraryBig,
    title: 'منهج كلية تقنية متكامل',
    text: 'مقررات التسويق والمحاسبة وإدارة الأعمال والتطبيقات الحاسبية، منظمة حسب التخصص والفصل الدراسي.',
  },
  {
    icon: LineChart,
    title: 'تتبع تقدمك أولاً بأول',
    text: 'لوحة طالب خاصة بك: ما أنجزته، نتائج الاختبارات، وجلسات الدراسة، مع توصيات لما تراجعه تالياً.',
  },
];

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [catsRes, coursesRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase
          .from('courses')
          .select('*, category:categories(name, slug, icon)')
          .eq('is_published', true)
          .order('sort_order')
          .limit(4),
      ]);
      if (catsRes.data) setCategories(catsRes.data);
      if (coursesRes.data) setCourses(coursesRes.data);
      setLoading(false);
    })();
  }, []);

  return (
    <div className="min-h-screen">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-800">
        <div className="absolute inset-0">
          <img src={HERO_IMG} alt="" className="h-full w-full object-cover opacity-20" />
          <div className="absolute inset-0 bg-gradient-to-l from-navy-900/95 via-navy-800/85 to-navy-800/70" />
        </div>
        <div className="container-app relative grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:items-center lg:py-28">
          <div className="animate-fade-up">
            <span className="badge bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              التعليم الذكي للكليات التقنية
            </span>
            <h1 className="mt-5 text-4xl font-black leading-[1.2] text-white sm:text-5xl lg:text-6xl">
              ادرس منهجك الجامعي
              <span className="text-sky-400"> مع ذكاء اصطناعي </span>
              وواقع افتراضي
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-9 text-navy-100">
              سَند منصة تعليمية تحوّل مقرراتك الفعلية إلى تجربة تفاعلية: مساعد ذكي
              يشرح ويختبرك، وبيئة افتراضية تطبّق فيها ما تتعلمه بنفسك.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn-accent px-7 py-3 text-base">
                ابدأ رحلتك مجاناً
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <Link
                to="/vr"
                className="btn border border-white/30 bg-white/10 px-7 py-3 text-base text-white backdrop-blur hover:bg-white/20"
              >
                <Headset className="h-5 w-5" />
                جرّب التجارب الافتراضية
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 text-sm text-navy-100">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-400" /> متوافق مع المنهج الفعلي
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-400" /> عربي بالكامل
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-sky-400" /> تجارب تفاعلية من متصفحك
              </span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="animate-float-slow rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-md">
              <div className="flex items-center gap-3 border-b border-white/10 pb-4">
                <div className="rounded-xl bg-sky-400 p-2.5">
                  <Bot className="h-6 w-6 text-navy-800" />
                </div>
                <div>
                  <p className="font-bold text-white">مساعد سَند</p>
                  <p className="text-xs text-sky-300">مربوط بمقرر: مبادئ التسويق</p>
                </div>
              </div>
              <div className="space-y-3 pt-4 text-sm">
                <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-white/90 px-4 py-2.5 text-navy-800">
                  اشرح لي المزيج التسويقي بمثال سعودي
                </div>
                <div className="w-fit max-w-[90%] rounded-2xl rounded-tl-sm bg-navy-900/70 px-4 py-2.5 leading-7 text-navy-50">
                  المزيج التسويقي هو 4 عناصر: المنتج مثل قهوة مختصة سعودية، السعر
                  تنافسي مع المحلات المجاورة، المكان عبر فروع وتطبيق توصيل، والترويج
                  عبر حملات على وسائل التواصل...
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container-app py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="section-title">كل ما تحتاجه للتفوق في مكان واحد</h2>
          <p className="mt-4 text-navy-500">
            صُممت سَند لتكمل نظامك الدراسي الجامعي، لا أن تستبدله.
          </p>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f, i) => (
            <div
              key={f.title}
              className="card card-hover p-6"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="mb-4 w-fit rounded-xl bg-navy-800 p-3">
                <f.icon className="h-6 w-6 text-sky-400" />
              </div>
              <h3 className="text-lg font-bold text-navy-800">{f.title}</h3>
              <p className="mt-2 text-sm leading-7 text-navy-500">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-app">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="section-title">التخصصات المتاحة</h2>
              <p className="mt-3 text-navy-500">مقررات مقسمة حسب تخصص الكلية التقنية</p>
            </div>
            <Link to="/library" className="btn-outline text-sm">
              كل المقررات
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-36 animate-pulse rounded-2xl bg-navy-50" />
                ))
              : categories.map((c) => {
                  const Icon = ICONS[c.icon] ?? BookOpen;
                  return (
                    <Link
                      key={c.id}
                      to={`/library?cat=${c.slug}`}
                      className="group card card-hover flex items-start gap-4 p-5"
                    >
                      <div className="rounded-xl bg-sky-100 p-3 transition group-hover:bg-sky-400">
                        <Icon className="h-6 w-6 text-navy-700 transition group-hover:text-navy-800" />
                      </div>
                      <div>
                        <h3 className="font-bold text-navy-800">{c.name}</h3>
                        <p className="mt-1 text-xs leading-6 text-navy-500">{c.description}</p>
                      </div>
                    </Link>
                  );
                })}
          </div>
        </div>
      </section>

      {/* AI section */}
      <section className="container-app py-16 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-3xl">
            <img src={AI_IMG} alt="مساعد سند الذكي" className="h-80 w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-800/80 to-transparent" />
            <div className="absolute bottom-5 right-5 left-5 flex items-center gap-3 rounded-2xl bg-white/95 p-4 backdrop-blur">
              <Bot className="h-9 w-9 shrink-0 rounded-xl bg-navy-800 p-2 text-sky-400" />
              <div className="text-sm">
                <p className="font-bold text-navy-800">مساعد سَند AI</p>
                <p className="text-navy-500">يلخّص، يشرح، يولّد اختبارات من موادك أنت</p>
              </div>
              <Link to="/assistant" className="btn-accent mr-auto shrink-0 text-xs">
                جرّبه
              </Link>
            </div>
          </div>
          <div>
            <span className="badge bg-navy-50 text-navy-600">ذكاء اصطناعي تعليمي</span>
            <h2 className="section-title mt-4">مدرّس خاص لا ينام، يفهم موادك أنت</h2>
            <p className="mt-4 leading-8 text-navy-500">
              لا يجيب سَند من فراغ؛ فهو مبني على مواد مقررك المرفوعة من إدارة الكلية،
              لذا تكون إجاباته واختباراته قريبة من منهجك الفعلي.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                'شرح الدروس بعربية مبسطة مع أمثلة',
                'تلخيص المحاضرات والملفات PDF',
                'توليد اختبارات قصيرة لتقييم فهمك',
                'اقتراح موضوعات تحتاج مراجعة أكثر',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm text-navy-700">
                  <BadgeCheck className="h-5 w-5 shrink-0 text-sky-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* VR section */}
      <section className="bg-navy-800 py-16 sm:py-20">
        <div className="container-app grid items-center gap-10 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <span className="badge bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">
              <Headset className="h-3.5 w-3.5" />
              تجربة تعلم غامرة
            </span>
            <h2 className="section-title mt-4 text-white">متجر التسويق الافتراضي</h2>
            <p className="mt-4 leading-8 text-navy-100">
              أول تجربة واقع افتراضي في سَند: تتجول داخل متجر حقيقي المظهر، وتتعلم
              سلوك المستهلك وعلم الترويج البصري وتنسيق المنتجات بالممارسة العملية،
              مع توجيهات مباشرة من المساعد الذكي.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/vr-store" className="btn-accent px-6 py-3">
                ادخل المتجر الآن
                <ArrowLeft className="h-5 w-5" />
              </Link>
              <Link
                to="/vr"
                className="btn border border-white/30 bg-white/10 px-6 py-3 text-white backdrop-blur hover:bg-white/20"
              >
                كل البيئات الافتراضية (7 تخصصات)
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </div>
          </div>
          <div className="order-1 lg:order-2 overflow-hidden rounded-3xl border border-white/10">
            <img src={STORE_IMG} alt="متجر افتراضي" className="h-72 w-full object-cover" />
          </div>
        </div>
      </section>

      {/* Sample courses */}
      <section className="container-app py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="section-title">مقررات مختارة</h2>
            <p className="mt-3 text-navy-500">نماذج من مكتبة المقررات المتاحة على المنصة</p>
          </div>
          <Link to="/library" className="btn-outline text-sm">
            استعرض المكتبة كاملة
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-52 animate-pulse rounded-2xl bg-navy-50" />
              ))
            : courses.map((c) => (
                <Link key={c.id} to={`/course/${c.id}`} className="card card-hover overflow-hidden">
                  <div className="flex h-24 items-center justify-center bg-gradient-to-l from-navy-800 to-navy-600">
                    <BookOpen className="h-9 w-9 text-sky-400" />
                  </div>
                  <div className="p-5">
                    <span className="badge bg-sky-50 text-sky-700">{c.category?.name}</span>
                    <h3 className="mt-2 font-bold text-navy-800">{c.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-6 text-navy-500">
                      {c.description}
                    </p>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-app pb-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-sky-600 to-navy-700 px-8 py-14 text-center">
          <img
            src={STUDY_IMG}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-15"
          />
          <div className="relative">
            <h2 className="text-3xl font-black text-white sm:text-4xl">
              جاهز تدرس بطريقة مختلفة؟
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-navy-50">
              أنشئ حسابك مجاناً، اختر مقرراتك، وابدأ أول جلسة دراسة ذكية اليوم.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/register" className="btn bg-white px-8 py-3 text-base text-navy-800 hover:bg-navy-50">
                إنشاء حساب طالب
              </Link>
              <Link
                to="/login"
                className="btn border border-white/40 px-8 py-3 text-base text-white hover:bg-white/10"
              >
                تسجيل الدخول
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
