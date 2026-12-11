import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  UserPlus,
  Trash2,
  UserCheck,
  ShieldAlert,
  Eye,
  EyeOff,
  Copy,
} from 'lucide-react';

interface Staff {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: string;
  created_at?: string;
}

interface StaffManagerProps {
  isLeader: boolean;
}

export const StaffManager: React.FC<StaffManagerProps> = ({ isLeader }) => {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'leader' | 'accountant' | 'courier' | 'employee'>('employee');
  const [loading, setLoading] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 4000);
  };

  const togglePasswordVisibility = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    notify(`تم نسخ ${label} إلى الحافظة`);
  };

  const loadStaff = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error(error);
      } else if (data) {
        setStaff(data as Staff[]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLeader) {
      notify('فقط القائد يملك صلاحية إضافة مستخدمين جدد', 'error');
      return;
    }

    try {
      setLoading(true);
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: { data: { name: name.trim() } },
      });

      if (authError) {
        notify('خطأ في إنشاء الحساب: ' + authError.message, 'error');
        return;
      }

      const userId = authData.user?.id;
      if (!userId) {
        notify('تعذر استلام معرف الحساب الجديد', 'error');
        return;
      }

      const { error: profileError } = await supabase.from('profiles').upsert([
        {
          id: userId,
          name: name.trim(),
          email: email.trim(),
          password: password.trim(),
          role,
        },
      ]);

      if (profileError) {
        notify('تم إنشاء البريد ولكن حدث خطأ في حفظ بيانات الملف: ' + profileError.message, 'error');
      } else {
        notify(`تمت إضافة الموظف (${name.trim()}) بنجاح`);
        setName('');
        setEmail('');
        setPassword('');
        setRole('employee');
        loadStaff();
      }
    } catch {
      notify('حدث خطأ غير متوقع', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStaff = async (id: string, staffName: string) => {
    if (!isLeader) {
      notify('فقط القائد يملك صلاحية حذف الموظفين', 'error');
      return;
    }
    if (!window.confirm(`هل أنت متأكد من حذف الموظف: ${staffName} نهائياً؟`)) return;

    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) {
        notify('فشل الحذف من قاعدة البيانات: ' + error.message, 'error');
      } else {
        notify(`تم حذف الموظف (${staffName}) بنجاح`);
        loadStaff();
      }
    } catch {
      notify('حدث خطأ أثناء تنفيذ الحذف', 'error');
    }
  };

  const getRoleBadge = (roleName: string) => {
    switch (roleName) {
      case 'leader':
        return <span className="px-2.5 py-1 rounded-full font-label text-label-sm bg-light-surface-container text-light-primary">قائد النظام</span>;
      case 'accountant':
        return <span className="px-2.5 py-1 rounded-full font-label text-label-sm bg-light-surface-container-low text-light-tertiary">محاسب</span>;
      case 'courier':
        return <span className="px-2.5 py-1 rounded-full font-label text-label-sm bg-light-surface-container-low text-success">مندوب توصيل</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full font-label text-label-sm bg-light-surface-container-low text-light-on-surface-variant">موظف تشغيلي</span>;
    }
  };

  return (
    <div className="flex flex-col gap-6 font-body" dir="rtl">
      {msg && (
        <div
          role="alert"
          className={`p-3.5 rounded-md font-label text-label-lg border flex items-center gap-2 ${
            msg.type === 'error'
              ? 'bg-light-error-container text-light-on-error-container border-light-error/30'
              : 'bg-light-surface-container-low text-success border-success/30'
          }`}
        >
          {msg.type === 'error' ? <ShieldAlert size={18} /> : <UserCheck size={18} />}
          <span>{msg.text}</span>
        </div>
      )}

      {isLeader && (
        <section className="bg-light-surface-container-lowest rounded-xl shadow-sm border border-light-outline-variant p-6 flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-3 border-b border-light-outline-variant">
            <UserPlus size={18} className="text-light-primary" />
            <h3 className="font-title text-title-lg text-light-on-surface">إضافة موظف جديد للنظام</h3>
          </div>

          <form onSubmit={handleAddStaff} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">الاسم الكامل *</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم الموظف"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">البريد الإلكتروني *</span>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@shujja.iq"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">كلمة المرور *</span>
              <input
                type="text"
                dir="ltr"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">الصلاحية</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as any)}
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              >
                <option value="employee">موظف تشغيلي</option>
                <option value="courier">مندوب توصيل</option>
                <option value="accountant">محاسب</option>
                <option value="leader">قائد النظام</option>
              </select>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
            >
              <UserPlus size={18} />
              <span>{loading ? 'جاري الإضافة...' : 'إضافة'}</span>
            </button>
          </form>
        </section>
      )}

      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-x-auto">
        <header className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
          <h3 className="font-title text-title-lg text-light-on-surface">أعضاء الكادر المسجلين ({staff.length})</h3>
        </header>
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">الاسم</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">البريد الإلكتروني</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">الصلاحية</th>
              {isLeader && <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">كلمة المرور</th>}
              {isLeader && <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">إجراءات</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {staff.map((member) => (
              <tr key={member.id} className="hover:bg-light-surface-container-low/50">
                <td className="px-6 py-4 font-title text-body-md text-light-on-surface">{member.name}</td>
                <td className="px-6 py-4 font-mono text-mono-md text-light-on-surface-variant">{member.email}</td>
                <td className="px-6 py-4">{getRoleBadge(member.role)}</td>
                {isLeader && (
                  <td className="px-6 py-4">
                    <div className="inline-flex items-center gap-2 font-mono text-mono-md">
                      <span>{visiblePasswords[member.id] ? member.password || '—' : '••••••••'}</span>
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility(member.id)}
                        className="p-1 text-light-on-surface-variant hover:text-light-primary"
                        aria-label="إظهار أو إخفاء كلمة المرور"
                      >
                        {visiblePasswords[member.id] ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      {member.password && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(member.password!, 'كلمة المرور')}
                          className="p-1 text-light-on-surface-variant hover:text-light-primary"
                          aria-label="نسخ"
                        >
                          <Copy size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
                {isLeader && (
                  <td className="px-6 py-4">
                    <button
                      type="button"
                      onClick={() => handleDeleteStaff(member.id, member.name)}
                      className="p-1.5 rounded-md text-light-error hover:bg-light-error-container"
                      aria-label="حذف الموظف"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
