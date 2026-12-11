import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { LogIn, Package, AlertCircle, Mail, Lock, Eye, EyeOff } from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      } else if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        onLoginSuccess({
          id: data.user.id,
          email: data.user.email,
          name: profile?.name || data.user.user_metadata?.name || 'مستخدم النظام',
          role: profile?.role || 'employee',
          phone: profile?.phone || data.user.user_metadata?.phone || 'غير محدد',
        });
      }
    } catch {
      setErrorMsg('حدث خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-light-surface text-light-on-surface font-body grid grid-cols-1 lg:grid-cols-12 overflow-x-hidden" dir="rtl">
      <section className="lg:col-span-6 flex flex-col justify-between px-4 py-8 lg:px-12">
        <header className="w-full max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-11 h-11 rounded-md bg-brand-amber-bright flex items-center justify-center shadow-sm">
              <Package className="text-light-on-surface" size={24} />
            </div>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-light-on-surface">منصة الشجاع للتوصيل السريع</span>
              <span className="font-label text-label-sm text-light-on-surface-variant">نظام إدارة الشحنات والطرود</span>
            </div>
          </div>
          <span className="font-label text-label-sm px-2 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant">
            بوابة الإدارة
          </span>
        </header>

        <div className="w-full max-w-md mx-auto my-8">
          <article className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 lg:p-8 shadow-sm flex flex-col gap-6">
            <header className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-md text-light-on-surface">تسجيل الدخول للنظام</h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                أدخل بيانات حسابك للوصول إلى لوحة إدارة الشحنات والمناديب.
              </p>
            </header>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-md bg-light-error-container text-light-on-error-container flex items-center gap-2">
                <AlertCircle size={18} />
                <span className="font-body text-body-md">{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <label className="flex flex-col gap-2 w-full">
                <span className="font-label text-label-lg text-light-on-surface">البريد الإلكتروني</span>
                <div className="relative flex items-center">
                  <Mail size={18} className="absolute right-3 text-light-on-surface-variant pointer-events-none" />
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@shujja-delivery.com"
                    className="w-full pr-10 pl-3 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md text-right focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                </div>
              </label>

              <label className="flex flex-col gap-2 w-full">
                <span className="font-label text-label-lg text-light-on-surface">كلمة المرور</span>
                <div className="relative flex items-center">
                  <Lock size={18} className="absolute right-3 text-light-on-surface-variant pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pr-10 pl-11 py-3 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface placeholder:text-light-on-surface-variant font-body text-body-md text-right focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute left-2 inline-flex items-center justify-center w-9 h-9 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                <LogIn size={18} />
                <span>{loading ? 'جاري التحقق...' : 'تسجيل الدخول للنظام'}</span>
              </button>
            </form>
          </article>
        </div>

        <footer className="w-full max-w-md mx-auto text-center text-light-on-surface-variant font-label text-label-sm">
          منصة الشجاع للتوصيل السريع © 2026
        </footer>
      </section>

      <aside className="hidden lg:flex lg:col-span-6 bg-light-surface-container-low border-r border-light-outline-variant p-12 flex-col justify-center gap-6">
        <div className="max-w-lg mx-auto flex flex-col gap-6">
          <h2 className="font-display text-display-lg text-light-on-surface">
            إدارة متكاملة للشحنات والمناديب في مكان واحد
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            راقب حركة التوصيل لحظياً، وزّع الطلبات على المناديب، وتابع التحصيل المالي بالدينار العراقي بدقة عالية.
          </p>
        </div>
      </aside>
    </main>
  );
};
