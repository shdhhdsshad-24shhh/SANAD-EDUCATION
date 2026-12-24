import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import type { User } from '@supabase/supabase-js';

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);

  const loadProfile = async (userId: string) => {
    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (!error && data) {
        setProfile(data as Profile);
        return;
      }
      // fallback if trigger missed the row
      const { data: inserted } = await supabase
        .from('profiles')
        .insert({ id: userId })
        .select()
        .maybeSingle();
      if (inserted) setProfile(inserted as Profile);
    } catch (err) {
      console.error('profile load failed', err);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) loadProfile(u.id);
      else setProfileLoading(false);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        (async () => loadProfile(u.id))();
      } else {
        setProfile(null);
        setProfileLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const msg =
        error.message.includes('Invalid login') || error.message.includes('invalid')
          ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
          : 'تعذر تسجيل الدخول، حاول مرة أخرى';
      return { error: msg };
    }
    // set user synchronously so guarded pages don't bounce back to /login
    if (data.session?.user) {
      setUser(data.session.user);
      (async () => loadProfile(data.session!.user!.id))();
    }
    return { error: null };
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) {
      if (error.message.includes('already registered') || error.message.includes('exists')) {
        return { error: 'هذا البريد الإلكتروني مسجل مسبقاً' };
      }
      if (error.message.toLowerCase().includes('password')) {
        return { error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' };
      }
      return { error: 'تعذر إنشاء الحساب، حاول مرة أخرى' };
    }
    if (data.session?.user) {
      setUser(data.session.user);
      (async () => loadProfile(data.session!.user!.id))();
    }
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setProfileLoading(false);
  };

  const refreshProfile = async () => {
    if (user) await loadProfile(user.id);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        profileLoading,
        isAdmin: profile?.role === 'admin',
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
