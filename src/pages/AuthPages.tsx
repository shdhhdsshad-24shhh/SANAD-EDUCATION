import { useEffect, useState, type FormEvent } from 'react';
import { Link, navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { Logo } from '@/components/Layout';
import {
  GraduationCap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Smartphone,
  KeyRound,
  Timer,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  MessageSquareWarning,
} from 'lucide-react';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const { error: err } = await signIn(email.trim(), password);
    if (err) {
      setError(err);
      setBusy(false);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="flex min-h-screen flex-col bg-navy-800">
      <div className="container-app pt-8">
        <Logo light />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="card p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 w-fit rounded-2xl bg-navy-800 p-3">
                <GraduationCap className="h-8 w-8 text-sky-400" />
              </div>
              <h1 className="text-2xl font-black text-navy-800">مرحباً بعودتك</h1>
              <p className="mt-2 text-sm text-navy-500">
                سجّل دخولك لمتابعة رحلتك التعليمية مع سَند
              </p>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="label" htmlFor="email">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                  <input
                    id="email"
                    type="email"
                    required
                    dir="ltr"
                    className="input pr-10 text-left"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="password">كلمة المرور</label>
                <div className="relative">
                  <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                  <input
                    id="password"
                    type={showPw ? 'text' : 'password'}
                    required
                    className="input pr-10 pl-10"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-500"
                    aria-label={showPw ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? 'جارٍ تسجيل الدخول...' : 'تسجيل الدخول'}
              </button>
            </form>

            <p className="mt-4 text-center">
              <Link to="/forgot-password" className="text-sm font-semibold text-sky-600 hover:underline">
                نسيت كلمة المرور؟
              </Link>
            </p>

            <p className="mt-4 text-center text-sm text-navy-500">
              ليس لديك حساب؟{' '}
              <Link to="/register" className="font-semibold text-sky-600 hover:underline">
                أنشئ حساباً جديداً
              </Link>
            </p>
          </div>
          <p className="mt-6 text-center text-xs leading-6 text-navy-300">
            هل أنت مسؤول النظام؟ سجّل دخولك ببريدك الإداري وسيمتلك حسابك صلاحيات
            الإدارة تلقائياً.
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { signUp } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    setBusy(true);
    const { error: err } = await signUp(fullName.trim(), email.trim(), password);
    if (err) {
      setError(err);
      setBusy(false);
      return;
    }
    navigate('/dashboard');
  };

  return (
    <div className="flex min-h-screen flex-col bg-navy-800">
      <div className="container-app pt-8">
        <Logo light />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="card p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-4 w-fit rounded-2xl bg-sky-400 p-3">
                <GraduationCap className="h-8 w-8 text-navy-800" />
              </div>
              <h1 className="text-2xl font-black text-navy-800">أنشئ حسابك في سَند</h1>
              <p className="mt-2 text-sm text-navy-500">
                مجاناً لطلاب الكليات التقنية، وابدأ الدراسة الذكية فوراً
              </p>
            </div>

            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="label" htmlFor="name">الاسم الكامل</label>
                <input
                  id="name"
                  type="text"
                  required
                  className="input"
                  placeholder="مثال: عبدالله محمد"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor="remail">البريد الإلكتروني</label>
                <div className="relative">
                  <Mail className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                  <input
                    id="remail"
                    type="email"
                    required
                    dir="ltr"
                    className="input pr-10 text-left"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="rpassword">كلمة المرور</label>
                <div className="relative">
                  <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                  <input
                    id="rpassword"
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    className="input pr-10 pl-10"
                    placeholder="6 أحرف على الأقل"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-500"
                    aria-label={showPw ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-navy-500">
              لديك حساب بالفعل؟{' '}
              <Link to="/login" className="font-semibold text-sky-600 hover:underline">
                سجّل دخولك
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
