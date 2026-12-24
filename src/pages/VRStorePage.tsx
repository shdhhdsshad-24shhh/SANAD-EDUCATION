import { useEffect, useRef, useState } from 'react';
import { Link } from '@/lib/router';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Header, Footer } from '@/components/Layout';
import {
  Headset,
  Bot,
  X,
  ShoppingBasket,
  Tag,
  Megaphone,
  MousePointerClick,
  Trophy,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Eye,
  MoveVertical,
  Store,
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  emoji: string;
  price: number;
  oldPrice?: number;
  shelf: 'eye' | 'hand' | 'floor';
  x: number;
}

interface LessonPoint {
  id: string;
  title: string;
  concept: string;
  explanation: string;
  icon: typeof Eye;
}

/* Virtual store layout: products on three shelf heights, promotional signs */
const PRODUCTS: Product[] = [
  { id: 'p1', name: 'قهوة مختصة', emoji: '☕', price: 18, shelf: 'eye', x: 8 },
  { id: 'p2', name: 'شوكولاتة فاخرة', emoji: '🍫', price: 24, oldPrice: 30, shelf: 'eye', x: 26 },
  { id: 'p3', name: 'عسل سدر', emoji: '🍯', price: 85, shelf: 'eye', x: 44 },
  { id: 'p4', name: 'تمر نخبة', emoji: '🌴', price: 32, shelf: 'eye', x: 62 },
  { id: 'p5', name: 'ماء علامة تجارية', emoji: '💧', price: 3, shelf: 'floor', x: 10 },
  { id: 'p6', name: 'مشروب غازي', emoji: '🥤', price: 5, oldPrice: 7, shelf: 'floor', x: 32 },
  { id: 'p7', name: 'معسل ذوق', emoji: '🍪', price: 9, shelf: 'floor', x: 54 },
  { id: 'p8', name: 'حلوى لذيذة', emoji: '🍬', price: 4, shelf: 'hand', x: 15 },
  { id: 'p9', name: 'أكياس وجبات', emoji: '🥔', price: 6, shelf: 'hand', x: 40 },
  { id: 'p10', name: 'قطع اللبن', emoji: '🧀', price: 12, shelf: 'hand', x: 64 },
];

const SHELF_TOP: Record<Product['shelf'], string> = {
  eye: 'top-[16%]',
  hand: 'top-[43%]',
  floor: 'top-[70%]',
};

const SHELF_LABEL: Record<Product['shelf'], string> = {
  eye: 'رف العين (مستوى النظر)',
  hand: 'رف اليد (سهل الوصول)',
  floor: 'الرف السفلي',
};

const LESSONS: LessonPoint[] = [
  {
    id: 'l1',
    title: 'تنسيق المنتجات (Visual Merchandising)',
    concept: 'المنتجات ذات الهامش الأعلى توضع على مستوى النظر',
    explanation:
      'لاحظت أن القهوة المختصة والعسل موضوعة على مستوى عينيك مباشرة. هذه ليست صدفة: المتاجر تضع المنتجات الأعلى ربحاً في «رف العين» لأن 60% من قرارات الشراء تتأثر بالموقع البصري. انزل بالنظرة للرف السفلي: ستجد السلع الأساسية رخيصة السعر التي يبحث عنها العميل أصلاً.',
    icon: Eye,
  },
  {
    id: 'l2',
    title: 'سلوك المستهلك',
    concept: 'قرار الشراء يحدث في ثوانٍ ويتأثر بالبيئة',
    explanation:
      'معظم المشترين داخل المتجر يقررون الشراء خلال 5 إلى 20 ثانية للسلع السريعة. لهذا تُوضع الحلوى والوجبات الخفيفة على «رف اليد» قرب مسار الحركة: سهلة الإمساك، وسعرها المنخفض يقلل التفكير. هذا يسمى الشراء الاندفاعي (Impulse Buying).',
    icon: ShoppingBasket,
  },
  {
    id: 'l3',
    title: 'استراتيجيات التسعير',
    concept: 'التسعير الترويجي والسعر النفسي',
    explanation:
      'شاهدت لافتة «خصم 25%» على المشروب الغازي: هذا تسعير ترويجي لتحريك مخزون سريع الدوران. ولاحظ أن أسعاراً مثل 9 و24 تنتهي بأرقام غير مدورة، وهو «سعر نفسي» يجعل المنتج يبدو أرخص مما هو فعلياً.',
    icon: Tag,
  },
  {
    id: 'l4',
    title: 'الترويج والعروض',
    concept: 'اللافتات والعرض في نهاية الممرات',
    explanation:
      'اللافتات الملونة وسلة العروض عند المدخل تسمى «عرض نهاية الممر» (Endcap). هي أقوى نقطة بيع في المتجر لأنها تلتقط انتباه كل من يدخل. الشركات تدفع مبالغ إضافية لوضع منتجاتها هناك لأن مبيعاتها قد تتضاعف 3 مرات.',
    icon: Megaphone,
  },
  {
    id: 'l5',
    title: 'موضع المنتج (Product Placement)',
    concept: 'ترتيب الأصناف داخل المتجر يوجه مسار العميل',
    explanation:
      'هل لاحظت أنك مررت بكل الرفوف للوصول لما تريد؟ تصميم المسار يجبر العميل على رؤية أكبر عدد من المنتجات. هذا يسمى «مخطط التدفق» وهو جزء أساسي من استراتيجية الموضع.',
    icon: Store,
  },
];

export default function VRStorePage() {
  const { user } = useAuth();
  const [entered, setEntered] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [tutorMsg, setTutorMsg] = useState<string | null>(null);
  const [showTutor, setShowTutor] = useState(true);
  const [completed, setCompleted] = useState(false);
  const savingRef = useRef(false);

  const enter = () => setEntered(true);

  const visitProduct = (p: Product) => {
    setSelected(p);
    setVisited((prev) => new Set(prev).add(p.id));
    const placement =
      p.shelf === 'eye'
        ? 'هذا المنتج على «رف العين» — أعلى نقطة ربحية في الرف.'
        : p.shelf === 'hand'
          ? 'هذا المنتج على «رف اليد» — مصمم للشراء الاندفاعي.'
          : 'هذا المنتج في الرف السفلي — سلعة أساسية يبحث عنها العميل بغض النظر.';
    setTutorMsg(
      `اخترت «${p.name}» بسعر ${p.price} ريال${p.oldPrice ? ` (مخفض من ${p.oldPrice})` : ''}. ${placement} فكّر: لماذا وضعته الشركة هنا تحديداً؟`
    );
  };

  const saveProgress = async (pointsVisited: number) => {
    if (!user || savingRef.current) return;
    savingRef.current = true;
    const storeCourseId = await findMarketingCourseId();
    await supabase.from('study_sessions').insert({
      course_id: storeCourseId,
      title: 'جولة في المتجر التسويقي الافتراضي',
      mode: 'vr',
      message_count: pointsVisited,
    });
    savingRef.current = false;
  };

  const finishTour = async () => {
    const pointsVisited = visited.size;
    setCompleted(true);
    await saveProgress(pointsVisited);
  };

  const reset = () => {
    setEntered(false);
    setSelected(null);
    setVisited(new Set());
    setTutorMsg(null);
    setCompleted(false);
  };

  const progressPct = Math.round((visited.size / PRODUCTS.length) * 100);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      {!entered ? (
        /* ---------- Intro screen ---------- */
        <section className="relative flex-1 overflow-hidden bg-navy-800">
          <img
            src="https://images.pexels.com/photos/33690927/pexels-photo-33690927.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
          <div className="relative container-app flex flex-col items-center justify-center py-20 text-center">
            <span className="badge bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/30">
              <Headset className="h-3.5 w-3.5" />
              تجربة تعلم غامرة — تطبيق تفاعلي في المتصفح
            </span>
            <h1 className="mt-5 max-w-2xl text-4xl font-black leading-snug text-white sm:text-5xl">
              متجر التسويق الافتراضي
            </h1>
            <p className="mt-5 max-w-xl leading-8 text-navy-100">
              خطوة داخل متجراً حقيقياً المظهر وتعلم التسويق بالممارسة: استكشف الرفوف
              والمنتجات واللافتات الترويجية، وسيواكب مساعد سَند بشرح مفاهيم سلوك
              المستهلك وعلم الترويج البصري أثناء تجولك.
            </p>
            <div className="mt-8 grid max-w-2xl gap-4 text-sm sm:grid-cols-3">
              {[
                { icon: MousePointerClick, text: 'انقر على المنتجات لاستكشافها' },
                { icon: Bot, text: 'استمع لشرح المساعد الذكي لكل موضع' },
                { icon: Trophy, text: 'أكمل الجولة وسيُسجل تقدمك' },
              ].map((s) => (
                <div key={s.text} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                  <s.icon className="mx-auto h-6 w-6 text-sky-400" />
                  <p className="mt-2 text-navy-100">{s.text}</p>
                </div>
              ))}
            </div>
            <button onClick={enter} className="btn-accent mt-10 px-10 py-4 text-lg">
              <Headset className="h-6 w-6" />
              ادخل المتجر الافتراضي
            </button>
            <p className="mt-4 text-xs text-navy-300">
              مهيأ لمستقبل دعم سماعات VR — حالياً تجولة كاملة من متصفحك.
            </p>
          </div>
        </section>
      ) : (
        /* ---------- Simulation ---------- */
        <section className="container-app flex-1 py-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-black text-navy-800">داخل المتجر الافتراضي</h1>
              <p className="text-sm text-navy-500">
                انقر على أي منتج لاستكشافه وسيسأرك المساعد بأسئلة توجيهية.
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
              <button onClick={finishTour} className="btn-primary text-sm">
                <Trophy className="h-4 w-4" />
                إنهاء الجولة
              </button>
              <button onClick={reset} className="btn-ghost text-sm" title="إعادة الجولة">
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Store view */}
            <div className="lg:col-span-2">
              <div className="relative h-[30rem] overflow-hidden rounded-3xl border-4 border-navy-800 bg-gradient-to-b from-sky-50 to-cream-200 shadow-xl">
                {/* Store header */}
                <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-navy-800 px-5 py-3">
                  <span className="flex items-center gap-2 font-bold text-white">
                    <Store className="h-5 w-5 text-sky-400" />
                    متجر سَند للبقالة
                  </span>
                  <span className="badge bg-sky-400/20 text-xs text-sky-300">ليلة الخصومات — خصم حتى 25%</span>
                </div>

                {/* Shelves */}
                {(['eye', 'hand', 'floor'] as const).map((shelf) => (
                  <div key={shelf} className={`absolute inset-x-6 ${SHELF_TOP[shelf]}`}>
                    <div className="mb-1 text-[10px] font-semibold text-navy-400">{SHELF_LABEL[shelf]}</div>
                    <div className="flex h-20 items-end gap-2 rounded-lg border-b-4 border-navy-300 bg-white/70 px-3 pb-0 shadow-inner">
                      {PRODUCTS.filter((p) => p.shelf === shelf).map((p) => (
                        <button
                          key={p.id}
                          onClick={() => visitProduct(p)}
                          style={{ position: 'absolute', bottom: 0, right: `${p.x}%` }}
                          className={`group flex flex-col items-center rounded-t-lg px-2 pb-1 transition hover:-translate-y-1 ${
                            visited.has(p.id) ? 'opacity-90' : ''
                          }`}
                          title={p.name}
                        >
                          <span className="text-3xl">{p.emoji}</span>
                          <span className={`mt-0.5 flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold ${p.oldPrice ? 'bg-red-100 text-red-600' : 'bg-navy-100 text-navy-700'}`}>
                            <Tag className="h-2.5 w-2.5" />
                            {p.price} ر.س
                          </span>
                          {visited.has(p.id) && (
                            <CheckCircle2 className="absolute -top-2 -left-1 h-4 w-4 text-emerald-500" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Promo basket near entrance */}
                <button
                  onClick={() => visitProduct(PRODUCTS[5])}
                  className="absolute bottom-4 right-6 flex items-center gap-2 rounded-2xl bg-red-500 px-4 py-2.5 text-white shadow-lg transition hover:scale-105"
                >
                  <Megaphone className="h-5 w-5" />
                  <span className="text-xs font-bold">عرض نهاية الممر: مشروبات بخصم</span>
                </button>

                {/* Entrance marker */}
                <div className="absolute bottom-0 left-0 flex w-24 items-center justify-center bg-navy-800 py-1 text-[10px] font-bold text-white rounded-tr-xl">
                  المدخل ←
                </div>
              </div>

              {/* Product detail modal */}
              {selected && (
                <div className="card mt-6 border-sky-300 bg-gradient-to-b from-sky-50 to-white p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <span className="text-5xl">{selected.emoji}</span>
                      <div>
                        <h3 className="text-xl font-black text-navy-800">{selected.name}</h3>
                        <p className="mt-1 text-sm text-navy-500">
                          السعر: <strong className="text-navy-800">{selected.price} ر.س</strong>
                          {selected.oldPrice && (
                            <span className="mr-2 text-red-500 line-through">{selected.oldPrice} ر.س</span>
                          )}
                          {' · '}
                          {SHELF_LABEL[selected.shelf]}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-navy-300 hover:bg-navy-100">
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="mt-4 rounded-xl bg-white p-4 text-sm leading-7 text-navy-600 shadow-sm">
                    فكّر في قرارات الشراء لهذا المنتج: لماذا وُضع هنا؟ ما الجمهور
                    المستهدف؟ وكيف يؤثر سعره على قرار العميل؟
                  </p>
                </div>
              )}
            </div>

            {/* AI tutor side panel */}
            <aside className="space-y-4">
              <div className="card overflow-hidden">
                <div className="flex items-center gap-3 bg-navy-800 p-4">
                  <div className="rounded-xl bg-sky-400 p-2">
                    <Bot className="h-5 w-5 text-navy-800" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-white">مربّي سَند الذكي</p>
                    <p className="text-[11px] text-sky-300">يرافقك في الجولة وشرح كل مفهوم</p>
                  </div>
                  <button onClick={() => setShowTutor(!showTutor)} className="rounded-lg p-1.5 text-navy-200 hover:bg-white/10">
                    {showTutor ? <X className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {showTutor && (
                  <div className="p-4">
                    <div className="rounded-2xl rounded-tl-sm bg-sky-50 p-4 text-sm leading-7 text-navy-700">
                      {tutorMsg ??
                        'أهلاً بك في المتجر! ابدأ بالنقر على المنتجات في الرفوف المختلفة، وسأشرح لك سر كل موضع. جرّب مقارنة الرف الأعلى بالسفلي.'}
                    </div>
                  </div>
                )}
              </div>

              {/* Lesson concepts */}
              <div className="card p-5">
                <h3 className="flex items-center gap-2 text-sm font-black text-navy-800">
                  <Sparkles className="h-4 w-4 text-sky-500" />
                  المفاهيم التعليمية في هذه الجولة
                </h3>
                <div className="mt-3 space-y-3">
                  {LESSONS.map((l) => (
                    <details key={l.id} className="group rounded-xl border border-navy-100 p-3 open:border-sky-300 open:bg-sky-50/40">
                      <summary className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-navy-700 marker:content-none">
                        <l.icon className="h-4 w-4 shrink-0 text-sky-500" />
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
                <h3 className="text-sm font-black text-navy-800">تعلم أكثر</h3>
                <p className="mt-2 text-xs leading-6 text-navy-500">
                  اربط ما رأيته بالتأسيس النظري من مقرر سلوك المستهلك ومبادئ التسويق.
                </p>
                <Link to="/library" className="btn-primary mt-3 w-full text-xs">
                  <MoveVertical className="h-4 w-4" />
                  مقررات التسويق
                </Link>
              </div>
            </aside>
          </div>

          {/* Completion banner */}
          {completed && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-sm">
              <div className="card max-w-md p-8 text-center animate-fade-up">
                <div className="mx-auto w-fit rounded-full bg-amber-50 p-4">
                  <Trophy className="h-10 w-10 text-amber-500" />
                </div>
                <h3 className="mt-4 text-2xl font-black text-navy-800">أحسنت! أكملت جولة المتجر</h3>
                <p className="mt-3 text-sm leading-7 text-navy-500">
                  استكشفت {visited.size} من {PRODUCTS.length} منتجاً وتعلمت 5 مفاهيم
                  تسويقية أساسية{user ? '. تم تسجيل هذه الجولة في لوحة الطالب.' : '. أنشئ حساباً لحفظ تقدمك.'}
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
      )}

      <Footer />
    </div>
  );
}

async function findMarketingCourseId(): Promise<string | null> {
  const { data } = await supabase
    .from('courses')
    .select('id')
    .eq('is_published', true)
    .limit(1)
    .maybeSingle();
  return data?.id ?? null;
}
