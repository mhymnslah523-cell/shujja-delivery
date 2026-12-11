import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Printer, Barcode, PlusCircle, CheckCircle2, AlertCircle } from 'lucide-react';

const CITIES = [
  'بغداد', 'البصرة', 'أربيل', 'النجف', 'كربلاء', 'نينوى',
  'السليمانية', 'بابل', 'ديالى', 'كركوك', 'ذي قار',
  'ميسان', 'المثنى', 'صلاح الدين', 'الأنبار', 'واسط', 'دهوك',
];

export const StickersSystem: React.FC = () => {
  const [storeName, setStoreName] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [city, setCity] = useState('بغداد');
  const [area, setArea] = useState('');
  const [amount, setAmount] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('5000');
  const [goodsType, setGoodsType] = useState('ملابس / طرود');
  const [piecesCount, setPiecesCount] = useState('1');
  const [branch, setBranch] = useState('المركز الرئيسي');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [lastGenerated, setLastGenerated] = useState<any | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 4000);
  };

  const generateWaybillNumber = () => {
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    return `SH-${randomNum}`;
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim() || !recipientPhone.trim() || !amount) {
      notify('يرجى ملء الحقول الإلزامية: المتجر، هاتف الزبون، والمبلغ', 'error');
      return;
    }

    setLoading(true);
    const waybill = generateWaybillNumber();
    const totalAmount = parseFloat(amount) || 0;
    const fee = parseFloat(deliveryFee) || 0;
    const net = totalAmount - fee;
    const today = new Date().toISOString().split('T')[0];

    try {
      const newShipment = {
        waybill_number: waybill,
        store_name: storeName.trim(),
        store_phone: storePhone.trim() || null,
        recipient_name: recipientName.trim() || 'زبون عام',
        customer_name: recipientName.trim() || 'زبون عام',
        recipient_phone: recipientPhone.trim(),
        city,
        area: area.trim() || 'غير محدد',
        amount: totalAmount,
        delivery_fee: fee,
        net_amount: net,
        goods_type: goodsType.trim(),
        pieces_count: parseInt(piecesCount) || 1,
        branch: branch.trim(),
        notes: notes.trim() || null,
        status: 'غير مؤكد',
        print_date: today,
        created_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('shipments')
        .insert([newShipment])
        .select()
        .single();

      if (error) {
        notify('خطأ في حفظ الوصل: ' + error.message, 'error');
      } else {
        setLastGenerated(data || newShipment);
        notify(`تم توليد الوصل بنجاح: ${waybill}`);
        setRecipientName('');
        setRecipientPhone('');
        setArea('');
        setAmount('');
        setNotes('');
      }
    } catch {
      notify('حدث خطأ أثناء توليد الوصل', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-6 font-body" dir="rtl">
      {msg && (
        <div
          role="alert"
          className={`p-3.5 rounded-md font-label text-label-lg border flex items-center gap-2 print:hidden ${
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
        <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm print:hidden flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-3 border-b border-light-outline-variant">
            <Barcode size={20} className="text-light-primary" />
            <h3 className="font-title text-title-lg text-light-on-surface">إنشاء وصل شحنة وتوليد الملصق</h3>
          </div>

          <form onSubmit={handleGenerate} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">اسم المتجر / البيج *</span>
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="مثال: متجر بغداد"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">هاتف المتجر</span>
              <input
                type="tel"
                dir="ltr"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                placeholder="07700000000"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">اسم الزبون</span>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="اسم المستلم"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">هاتف الزبون *</span>
              <input
                type="tel"
                dir="ltr"
                required
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="07701234567"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">المحافظة *</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">المنطقة / العنوان</span>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="مثال: الكرادة - شارع 62"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">المبلغ الكلي (د.ع) *</span>
              <input
                type="number"
                dir="ltr"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="45000"
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">أجرة التوصيل (د.ع)</span>
              <input
                type="number"
                dir="ltr"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md text-right focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">ملاحظات</span>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="أي توجيهات إضافية للمندوب..."
                className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <div className="sm:col-span-2 flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
              >
                <PlusCircle size={18} />
                <span>{loading ? 'جاري التوليد...' : 'حفظ وتوليد الملصق'}</span>
              </button>
              {lastGenerated && (
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container"
                >
                  <Printer size={18} />
                  <span>طباعة</span>
                </button>
              )}
            </div>
          </form>
        </section>

        <aside className="lg:col-span-5 bg-light-surface-container-lowest border-2 border-dashed border-light-outline rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between pb-3 border-b border-light-outline-variant">
            <span className="font-title text-title-md text-light-on-surface">منصة الشجاع للتوصيل السريع</span>
            <span className="font-mono text-mono-md text-light-primary font-bold">
              {lastGenerated?.waybill_number || 'SH-000000'}
            </span>
          </div>

          <dl className="flex flex-col gap-2 text-body-md">
            <div className="flex justify-between">
              <dt className="text-light-on-surface-variant">المتجر:</dt>
              <dd className="font-title text-light-on-surface">{lastGenerated?.store_name || storeName || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-light-on-surface-variant">المستلم:</dt>
              <dd className="font-title text-light-on-surface">{lastGenerated?.recipient_name || recipientName || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-light-on-surface-variant">الهاتف:</dt>
              <dd className="font-mono text-light-on-surface">{lastGenerated?.recipient_phone || recipientPhone || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-light-on-surface-variant">العنوان:</dt>
              <dd className="font-body text-light-on-surface">
                {(lastGenerated?.city || city) + ' — ' + (lastGenerated?.area || area || 'غير محدد')}
              </dd>
            </div>
            <div className="flex justify-between pt-2 border-t border-light-outline-variant">
              <dt className="font-title text-light-on-surface">المبلغ المطلوب:</dt>
              <dd className="font-mono text-title-md text-light-primary font-bold">
                {Number(lastGenerated?.amount ?? amount ?? 0).toLocaleString('en-US')} د.ع
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
};
