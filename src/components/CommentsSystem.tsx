import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  MessageSquare,
  Send,
  CheckCircle2,
  Clock,
  Trash2,
  Search,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export interface ShipmentComment {
  id: string;
  waybill_number: string;
  recipient_phone?: string;
  issue: string;
  status: string;
  created_at: string;
  created_by?: string;
}

export const CommentsSystem: React.FC = () => {
  const [comments, setComments] = useState<ShipmentComment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('الكل');

  const [waybillNumber, setWaybillNumber] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [issue, setIssue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 4000);
  };

  const fetchComments = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from('shipment_comments')
        .select('*')
        .order('created_at', { ascending: false });

      if (statusFilter !== 'الكل') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;
      if (error) {
        console.error('خطأ في جلب الملاحظات:', error);
      } else if (data) {
        setComments(data as ShipmentComment[]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComments();
  }, [statusFilter]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waybillNumber.trim() || !issue.trim()) {
      notify('يرجى كتابة رقم الوصل وتفاصيل الملاحظة', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      let phone = recipientPhone.trim();
      if (!phone) {
        const { data: shipment } = await supabase
          .from('shipments')
          .select('recipient_phone')
          .eq('waybill_number', waybillNumber.trim())
          .maybeSingle();

        if (shipment?.recipient_phone) {
          phone = shipment.recipient_phone;
        }
      }

      const { error } = await supabase.from('shipment_comments').insert([
        {
          waybill_number: waybillNumber.trim(),
          recipient_phone: phone || null,
          issue: issue.trim(),
          status: 'قيد المعالجة',
          created_at: new Date().toISOString(),
        },
      ]);

      if (error) {
        notify('فشل حفظ الملاحظة: ' + error.message, 'error');
      } else {
        notify('تم تسجيل الملاحظة بنجاح');
        setWaybillNumber('');
        setRecipientPhone('');
        setIssue('');
        fetchComments();
      }
    } catch {
      notify('حدث خطأ أثناء الإضافة', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('shipment_comments')
        .update({ status: newStatus })
        .eq('id', id);

      if (!error) {
        setComments((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (!window.confirm('هل أنت متأكد من حذف هذه الملاحظة نهائياً؟')) return;
    try {
      const { error } = await supabase.from('shipment_comments').delete().eq('id', id);
      if (!error) {
        setComments((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const openWhatsApp = (phone?: string, waybill?: string, note?: string) => {
    if (!phone) {
      alert('لا يوجد رقم هاتف مسجل لهذه الملاحظة');
      return;
    }
    const cleanPhone = phone.replace(/^0/, '964').replace(/\D/g, '');
    const message = `مرحباً، بخصوص شحنتكم رقم (${waybill}):\n${note || ''}`;
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const filteredComments = comments.filter((c) => {
    if (!searchTerm.trim()) return true;
    return (
      c.waybill_number.includes(searchTerm.trim()) ||
      c.issue.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.recipient_phone && c.recipient_phone.includes(searchTerm.trim()))
    );
  });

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
          {msg.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-3 border-b border-light-outline-variant">
            <div className="w-9 h-9 rounded-md bg-light-surface-container text-light-primary flex items-center justify-center">
              <MessageSquare size={18} />
            </div>
            <h3 className="font-title text-title-lg text-light-on-surface">تسجيل ملاحظة / رد على شحنة</h3>
          </div>

          <form onSubmit={handleAddComment} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">رقم الوصل *</span>
              <input
                type="text"
                dir="ltr"
                required
                value={waybillNumber}
                onChange={(e) => setWaybillNumber(e.target.value)}
                placeholder="SH-123456"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">هاتف المستلم (اختياري)</span>
              <input
                type="tel"
                dir="ltr"
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="07701234567"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-lg text-light-on-surface">تفاصيل الملاحظة *</span>
              <textarea
                rows={4}
                required
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                placeholder="اكتب الملاحظة أو التوجيه للمندوب..."
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
            >
              <Send size={18} />
              <span>{isSubmitting ? 'جاري الحفظ...' : 'إرسال الملاحظة'}</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 flex flex-col gap-4">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث برقم الوصل أو الهاتف أو النص..."
                className="w-full pr-10 pl-3 py-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              {['الكل', 'قيد المعالجة', 'تم الحل'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-full font-label text-label-sm transition-colors ${
                    statusFilter === st
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                  }`}
                >
                  {st}
                </button>
              ))}
              <button
                type="button"
                onClick={fetchComments}
                aria-label="تحديث"
                className="p-2 rounded-md bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>

          {filteredComments.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-8 text-center text-light-on-surface-variant">
              لا توجد ملاحظات مطابقة للبحث الحالي.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredComments.map((c) => (
                <article
                  key={c.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-mono-md text-light-on-surface font-semibold">{c.waybill_number}</span>
                      {c.recipient_phone && (
                        <span className="font-mono text-label-sm text-light-on-surface-variant" dir="ltr">
                          {c.recipient_phone}
                        </span>
                      )}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full font-label text-label-sm inline-flex items-center gap-1 ${
                        c.status === 'تم الحل'
                          ? 'bg-light-surface-container-low text-success'
                          : 'bg-light-surface-container text-light-primary'
                      }`}
                    >
                      {c.status === 'تم الحل' ? <CheckCircle2 size={14} /> : <Clock size={14} />}
                      <span>{c.status}</span>
                    </span>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface">{c.issue}</p>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {new Date(c.created_at).toLocaleString('ar-IQ')}
                    </span>
                    <div className="flex items-center gap-2">
                      {c.recipient_phone && (
                        <button
                          type="button"
                          onClick={() => openWhatsApp(c.recipient_phone, c.waybill_number, c.issue)}
                          className="px-3 py-1.5 rounded-md bg-light-surface-container-low text-success border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container"
                        >
                          واتساب
                        </button>
                      )}
                      {c.status !== 'تم الحل' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(c.id, 'تم الحل')}
                          className="px-3 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                        >
                          تحديد كـ تم الحل
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        aria-label="حذف"
                        className="p-1.5 rounded-md text-light-error hover:bg-light-error-container"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
