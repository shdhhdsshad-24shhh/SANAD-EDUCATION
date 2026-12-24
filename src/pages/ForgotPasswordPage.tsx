import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, navigate } from '@/lib/router';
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

type Step = 'choose' | 'otp' | 'reset' | 'done';

const RESEND_SECONDS = 60;

/* Normalizes the many shapes a phone number can arrive in for Supabase phone auth (E.164). */
function toE164(phone: string): string | null {
  const digits = phone.replace(/[^\d+]/g, '');
  if (!digits) return null;
  if (digits.startsWith('+')) return digits;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (digits.startsWith('05')) return `+966${digits.slice(1)}`;
  if (digits.startsWith('5') && digits.length === 9) return `+966${digits}`;
  if (digits.startsWith('966')) return `+${digits}`;
  return `+${digits}`;
}

export function ForgotPasswordPage() {
  const [step, setStep] = useState<Step>('choose');
  const [method, setMethod] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (resendIn <= 0) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setResendIn((s) => {
        if (s <= 1 && timerRef.current) clearInterval(timerRef.current);
        return s - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [resendIn > 0]);

  const startResendTimer = () => setResendIn(RESEND_SECONDS);

  const sendCode = async (target: 'email' | 'phone') => {
    setError(null);
    setInfo(null);

    if (target === 'email' && !email.trim()) {
      setError('يرجى إدخال البريد الإلكتروني');
      return;
    }
    if (target === 'phone' && !phone.trim()) {
      setError('يرجى إدخال رقم الجوال');
      return;
    }

    setBusy(true);
    try {
      if (target === 'email') {
        const { error: err } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: false },
        });
        if (err) throw err;
        setInfo(
          'إذا كان هذا البريد مسجلاً لدينا، فستصلك رسالة تحتوي رمز التحقق خلال دقائق.'
        );
      } else {
        const e164 = toE164(phone);
        if (!e164 || e164.length < 8) {
          setError('يرجى إدخال رقم جوال صحيح (مثال: 05xxxxxxxx)');
          setBusy(false);
          return;
        }
        const { error: err } = await supabase.auth.signInWithOtp({
          phone: e164,
          options: { shouldCreateUser: false },
        });
        if (err) throw err;
        setInfo(`تم إرسال رمز التحقق إلى ${e164}`);
      }

      setMethod(target);
      startResendTimer();
      setStep('otp');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : '';
      if (raw.toLowerCase().includes('too many') || raw.toLowerCase().includes('rate')) {
        setError('تم إرسال عدد كبير من الرموز مؤقتاً. انتظر قليلاً ثم أعد المحاولة.');
      } else if (raw.toLowerCase().includes('not configured') || raw.toLowerCase().includes('sms')) {
        setError(
          'خدمة الرسائل النصية غير مفعلة حالياً على المنصة. يمكنك استعادة حسابك عبر البريد الإلكتروني.'
        );
      } else if (raw.toLowerCase().includes('phone not found')) {
        setError('تعذر إرسال الرمز عبر الجوال. جرّب البريد الإلكتروني بدلاً منه.');
      } else {
        // Never reveal whether the account exists — same neutral wording either way.
        setError(
          'تعذر إرسال رمز التحقق الآن. إذا كانت بياناتك صحيحة ستصل الرسالة خلال دقائق، وإلا فجرّب طريقة أخرى.'
        );
      }
    }
    setBusy(false);
  };

  const verifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const code = otp.replace(/\D/g, '');
    if (code.length < 6) {
      setError('رمز التحقق يتكون من 6 أرقام');
      return;
    }
    setBusy(true);
    try {
      const result =
        method === 'email'
          ? await supabase.auth.verifyOtp({
              email: email.trim(),
              token: code,
              type: 'email',
            })
          : await supabase.auth.verifyOtp({
              phone: toE164(phone) ?? phone,
              token: code,
              type: 'sms',
            });
      if (result.error) throw result.error;
      setStep('reset');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : '';
      if (
        raw.toLowerCase().includes('expired') ||
        raw.toLowerCase().includes('invalid') ||
        raw.toLowerCase().includes('used')
      ) {
        setError('الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.');
      } else if (raw.toLowerCase().includes('too many') || raw.toLowerCase().includes('rate')) {
        setError('محاولات كثيرة. انتظر قليلاً قبل إعادة المحاولة.');
      } else {
        setError('تعذر التحقق من الرمز. تأكد من صحته أو اطلب رمزاً جديداً.');
      }
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  const resetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين');
      return;
    }
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) throw err;
      setStep('done');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : '';
      if (
        raw.toLowerCase().includes('session') ||
        raw.toLowerCase().includes('expired') ||
        raw.toLowerCase().includes('sign in')
      ) {
        setError('انتهت صلاحية جلسة التحقق. أعد الطلب من البداية.');
      } else {
        setError('تعذر تحديث كلمة المرور. حاول مرة أخرى.');
      }
      setBusy(false);
      return;
    }
    setBusy(false);
  };

  const back = () => {
    setStep('choose');
    setError(null);
    setInfo(null);
    setOtp('');
  };

  return (
    <div className="flex min-h-screen flex-col bg-navy-800">
      <div className="container-app pt-8">
        <Logo light />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md animate-fade-up">
          <div className="card p-8">
            {/* Step: choose method */}
            {step === 'choose' && (
              <>
                <div className="mb-6 text-center">
                  <div className="mx-auto mb-4 w-fit rounded-2xl bg-navy-800 p-3">
                    <KeyRound className="h-8 w-8 text-sky-400" />
                  </div>
                  <h1 className="text-2xl font-black text-navy-800">استعادة كلمة المرور</h1>
                  <p className="mt-2 text-sm text-navy-500">
                    اختر طريقة استلام رمز التحقق لاستعادة حسابك
                  </p>
                </div>

                {error && (
                  <div className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}

                <div className="space-y-5">
                  {/* Email option */}
                  <div className="rounded-2xl border-2 border-navy-100 bg-white p-4 transition focus-within:border-sky-400">
                    <label className="flex items-center gap-3">
                      <div className="rounded-xl bg-navy-800 p-2.5">
                        <Mail className="h-6 w-6 text-sky-400" />
                      </div>
                      <div>
                        <p className="font-bold text-navy-800">البريد الإلكتروني</p>
                        <p className="text-xs text-navy-400">إرسال رمز التحقق إلى بريدك المسجل</p>
                      </div>
                    </label>
                    <div className="mt-3 flex gap-2">
                      <input
                        type="email"
                        dir="ltr"
                        className="input flex-1 text-left"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                      <button
                        onClick={() => sendCode('email')}
                        disabled={busy || !email.trim()}
                        className="btn-primary shrink-0 px-5"
                      >
                        إرسال الرمز
                      </button>
                    </div>
                  </div>

                  {/* Phone option */}
                  <div className="rounded-2xl border-2 border-navy-100 bg-white p-4 transition focus-within:border-sky-400">
                    <label className="flex items-center gap-3">
                      <div className="rounded-xl bg-sky-400 p-2.5">
                        <Smartphone className="h-6 w-6 text-navy-800" />
                      </div>
                      <div>
                        <p className="font-bold text-navy-800">رقم الجوال</p>
                        <p className="text-xs text-navy-400">إرسال رمز التحقق عبر رسالة نصية</p>
                      </div>
                    </label>
                    <div className="mt-3 flex gap-2">
                      <input
                        type="tel"
                        dir="ltr"
                        className="input flex-1 text-left"
                        placeholder="05xxxxxxxx"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                      <button
                        onClick={() => sendCode('phone')}
                        disabled={busy || !phone.trim()}
                        className="btn-primary shrink-0 px-5"
                      >
                        إرسال الرمز
                      </button>
                    </div>
                  </div>
                </div>

                {busy && (
                  <p className="mt-4 text-center text-sm text-navy-500">جارٍ إرسال الرمز...</p>
                )}

                <p className="mt-5 text-center text-sm text-navy-500">
                  تذكرت كلمة المرور؟{' '}
                  <Link to="/login" className="font-semibold text-sky-600 hover:underline">
                    سجّل دخولك
                  </Link>
                </p>
              </>
            )}

            {/* Step: otp entry */}
            {step === 'otp' && (
              <>
                <div className="mb-6 text-center">
                  <div className="mx-auto mb-4 w-fit rounded-2xl bg-navy-800 p-3">
                    <Smartphone className="h-8 w-8 text-sky-400" />
                  </div>
                  <h1 className="text-2xl font-black text-navy-800">أدخل رمز التحقق</h1>
                  <p className="mt-2 text-sm leading-7 text-navy-500">
                    {method === 'email'
                      ? 'أدخل الرمز المرسل إلى بريدك الإلكتروني'
                      : `أدخل الرمز المرسل إلى ${phone}`}
                  </p>
                </div>

                {info && (
                  <div className="mb-4 flex items-start gap-2 rounded-xl bg-sky-50 px-4 py-3 text-sm text-sky-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                    {info}
                  </div>
                )}

                <form onSubmit={verifyOtp} className="space-y-4">
                  <div>
                    <label className="label" htmlFor="otp">رمز التحقق (6 أرقام)</label>
                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      dir="ltr"
                      required
                      maxLength={6}
                      className="input text-center text-2xl font-bold tracking-[0.5em]"
                      placeholder="••••••"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    />
                  </div>

                  <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                    {busy ? 'جارٍ التحقق...' : 'تحقق والمتابعة'}
                  </button>
                </form>

                <button
                  onClick={() => sendCode(method)}
                  disabled={resendIn > 0 || busy}
                  className="btn-outline mt-3 w-full py-2.5 text-sm"
                >
                  <RotateCcw className={`h-4 w-4 ${resendIn > 0 ? 'animate-spin' : ''}`} />
                  {resendIn > 0
                    ? `إعادة إرسال الرمز بعد ${resendIn} ثانية`
                    : 'إعادة إرسال الرمز'}
                </button>

                <p className="mt-4 text-center">
                  <button onClick={back} className="text-sm font-semibold text-sky-600 hover:underline">
                    تغيير طريقة الاستعادة
                  </button>
                </p>
              </>
            )}

            {/* Step: reset */}
            {step === 'reset' && (
              <>
                <div className="mb-6 text-center">
                  <div className="mx-auto mb-4 w-fit rounded-2xl bg-emerald-50 p-3">
                    <ShieldCheck className="h-8 w-8 text-emerald-500" />
                  </div>
                  <h1 className="text-2xl font-black text-navy-800">تعيين كلمة مرور جديدة</h1>
                  <p className="mt-2 text-sm text-navy-500">
                    تم التحقق من هويتك بنجاح. اختر كلمة مرور جديدة قوية.
                  </p>
                </div>

                <form onSubmit={resetPassword} className="space-y-4">
                  <div>
                    <label className="label" htmlFor="npw">كلمة المرور الجديدة</label>
                    <div className="relative">
                      <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                      <input
                        id="npw"
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={6}
                        className="input pr-10 pl-10"
                        placeholder="6 أحرف على الأقل"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-300 hover:text-navy-500"
                        aria-label={showPw ? 'إخفاء' : 'إظهار'}
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="label" htmlFor="cpw">تأكيد كلمة المرور</label>
                    <div className="relative">
                      <Lock className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-300" />
                      <input
                        id="cpw"
                        type={showPw ? 'text' : 'password'}
                        required
                        minLength={6}
                        className="input pr-10"
                        placeholder="أعد إدخال كلمة المرور"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                    {busy ? 'جارٍ الحفظ...' : 'حفظ كلمة المرور الجديدة'}
                  </button>
                </form>
              </>
            )}

            {/* Step: done */}
            {step === 'done' && (
              <div className="text-center">
                <div className="mx-auto mb-4 w-fit rounded-full bg-emerald-50 p-4">
                  <CheckCircle2 className="h-10 w-10 text-emerald-500" />
                </div>
                <h1 className="text-2xl font-black text-navy-800">تم تغيير كلمة المرور</h1>
                <p className="mt-3 text-sm leading-7 text-navy-500">
                  يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.
                </p>
                <button
                  onClick={() => navigate('/login')}
                  className="btn-primary mt-6 w-full py-3"
                >
                  تسجيل الدخول
                </button>
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
