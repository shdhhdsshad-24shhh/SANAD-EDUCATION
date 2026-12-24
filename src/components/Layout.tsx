import { useState } from 'react';
import { Link, navigate } from '@/lib/router';
import { useAuth } from '@/context/AuthContext';
import { Menu, X, LayoutDashboard, GraduationCap, ShieldCheck, LogOut } from 'lucide-react';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2" ariaLabel="سَند - الرئيسية">
      <span
        className={`font-display text-3xl font-black leading-none ${
          light ? 'text-white' : 'text-navy-800'
        }`}
      >
        سَند
      </span>
      <span className="hidden sm:block text-[10px] font-semibold tracking-[0.2em] text-sky-500 mt-1">
        SANAD
      </span>
    </Link>
  );
}

export function Header() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'الرئيسية' },
    { to: '/library', label: 'مكتبة المقررات' },
    { to: '/assistant', label: 'مساعد سَند' },
    { to: '/vr', label: 'التجارب الافتراضية' },
  ];

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-navy-100/70 bg-white/85 backdrop-blur-md">
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-navy-600 transition hover:bg-navy-50 hover:text-navy-800"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              {isAdmin && (
                <Link to="/admin" className="btn-ghost text-sm">
                  <ShieldCheck className="h-4 w-4 text-sky-500" />
                  لوحة الإدارة
                </Link>
              )}
              <Link to="/dashboard" className="btn-primary text-sm">
                <LayoutDashboard className="h-4 w-4" />
                لوحتي
              </Link>
              <button onClick={handleSignOut} className="btn-ghost text-sm" title="تسجيل الخروج">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost text-sm">
                تسجيل الدخول
              </Link>
              <Link to="/register" className="btn-primary text-sm">
                <GraduationCap className="h-4 w-4" />
                ابدأ مجاناً
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden rounded-lg p-2 text-navy-700 hover:bg-navy-50"
          onClick={() => setOpen(!open)}
          aria-label="القائمة"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-navy-100 bg-white px-4 pb-4 pt-2 space-y-1">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
            >
              {l.label}
            </Link>
          ))}
          <div className="my-2 h-px bg-navy-100" />
          {user ? (
            <>
              <Link
                to="/dashboard"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
              >
                لوحة الطالب
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
                >
                  لوحة الإدارة
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="w-full text-right rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                تسجيل الخروج ({profile?.full_name})
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-navy-50"
              >
                تسجيل الدخول
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="btn-primary w-full mt-2"
              >
                إنشاء حساب جديد
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 border-t border-navy-100 bg-navy-800 text-navy-100">
      <div className="container-app py-12">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <span className="font-display text-3xl font-black text-white">سَند</span>
            <p className="mt-3 max-w-xs text-sm leading-7 text-navy-200">
              منصة تعليمية ذكية تجمع بين منهجك الجامعي، ومساعد ذكاء اصطناعي، وتجارب
              واقع افتراضي غامرة لطلاب الكليات التقنية.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white">روابط سريعة</h4>
            <ul className="mt-4 space-y-2 text-sm">
              <li><Link to="/library" className="hover:text-sky-300 transition">مكتبة المقررات</Link></li>
              <li><Link to="/assistant" className="hover:text-sky-300 transition">مساعد سَند AI</Link></li>
              <li><Link to="/vr" className="hover:text-sky-300 transition">البيئات الافتراضية التفاعلية</Link></li>
              <li><Link to="/register" className="hover:text-sky-300 transition">إنشاء حساب</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white">جاهز للانطلاق؟</h4>
            <p className="mt-4 text-sm leading-7 text-navy-200">
              ابدأ رحلتك التعليمية مع سَند اليوم، وادرس مقرراتك بطريقة ذكية وتفاعلية.
            </p>
            <Link to="/register" className="btn-accent mt-4 text-sm">
              إنشاء حساب طالب
            </Link>
          </div>
        </div>
        <div className="mt-10 border-t border-navy-700 pt-6 text-center text-xs text-navy-300">
          سَند | SANAD © 2026 — نموذج أولي لعرض ريادي
        </div>
      </div>
    </footer>
  );
}
