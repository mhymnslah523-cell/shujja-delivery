import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  FileSpreadsheet,
  Download,
  Search,
  CheckCircle,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';

export interface AccountStatement {
  id: string;
  statement_number: string;
  store_name: string;
  total_orders: number;
  total_amount: number;
  delivery_fees: number;
  net_amount: number;
  status: string;
  created_at: string;
}

export const ListsSystem: React.FC = () => {
  const [statements, setStatements] = useState<AccountStatement[]>([]);
  const [existingStores, setExistingStores] = useState<string[]>([]);
  const [activeStatement, setActiveStatement] = useState<AccountStatement | null>(null);
  const [statementShipments, setStatementShipments] = useState<any[]>([]);

  const [selectedStore, setSelectedStore] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [previewOrders, setPreviewOrders] = useState<any[]>([]);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const notify = (text: string, type: 'success' | 'error' = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 4000);
  };

  const loadStores = async () => {
    try {
      const { data } = await supabase.from('shipments').select('store_name');
      if (data) {
        const uniqueStores = Array.from(new Set(data.map((s) => s.store_name).filter(Boolean)));
        setExistingStores(uniqueStores);
        if (uniqueStores.length > 0 && !selectedStore) {
          setSelectedStore(uniqueStores[0]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadStatements = async () => {
    try {
      const { data, error } = await supabase
        .from('account_statements')
        .select('*')
        .order('created_at', { ascending: false });

      if (data && !error) {
        setStatements(data as AccountStatement[]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadStores();
    loadStatements();
  }, []);

  const handleCalculateStatement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) {
      notify('يرجى اختيار اسم المتجر أولاً', 'error');
      return;
    }

    setIsCalculating(true);
    try {
      let query = supabase
        .from('shipments')
        .select('*')
        .eq('store_name', selectedStore)
        .eq('status', 'تم التسليم');

      if (fromDate) query = query.gte('created_at', fromDate);
      if (toDate) query = query.lte('created_at', toDate + 'T23:59:59');

      const { data, error } = await query;
      if (error) {
        notify('خطأ في جلب شحنات المتجر: ' + error.message, 'error');
      } else {
        setPreviewOrders(data || []);
        if (!data || data.length === 0) {
          notify('لا توجد شحنات مسلّمة لهذا المتجر في الفترة المحددة', 'error');
        }
      }
    } catch {
      notify('حدث خطأ أثناء الاحتساب', 'error');
    } finally {
      setIsCalculating(false);
    }
  };

  const totalAmount = previewOrders.reduce((sum, o) => sum + (o.amount || 0), 0);
  const totalFees = previewOrders.reduce((sum, o) => sum + (o.delivery_fee || 0), 0);
  const netPayout = totalAmount - totalFees;

  const handleSaveStatement = async () => {
    if (previewOrders.length === 0) return;
    setIsSaving(true);
    const statementNo = `ST-${Math.floor(1000 + Math.random() * 9000)}`;

    try {
      const { data, error } = await supabase
        .from('account_statements')
        .insert([
          {
            statement_number: statementNo,
            store_name: selectedStore,
            total_orders: previewOrders.length,
            total_amount: totalAmount,
            delivery_fees: totalFees,
            net_amount: netPayout,
            status: 'معلق',
            created_at: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (error) {
        notify('فشل حفظ الكشف: ' + error.message, 'error');
      } else {
        notify(`تم إصدار كشف الحساب رقم (${statementNo}) بنجاح`);
        loadStatements();
        setActiveStatement(data);
        setStatementShipments(previewOrders);
        setPreviewOrders([]);
      }
    } catch {
      notify('حدث خطأ أثناء حفظ الكشف', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const exportStatementCSV = (st: AccountStatement) => {
    const csvContent =
      '\uFEFF' +
      [
        ['رقم الكشف', 'اسم المتجر', 'عدد الطلبات', 'المبلغ الإجمالي', 'أجور التوصيل', 'الصافي المستحق', 'الحالة', 'التاريخ'].join(','),
        [
          st.statement_number,
          `"${st.store_name}"`,
          st.total_orders,
          st.total_amount,
          st.delivery_fees,
          st.net_amount,
          st.status,
          new Date(st.created_at).toLocaleDateString('ar-IQ'),
        ].join(','),
      ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Statement-${st.statement_number}.csv`;
    link.click();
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
          {msg.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
          <span>{msg.text}</span>
        </div>
      )}

      <section className="bg-light-surface-container-lowest rounded-xl shadow-sm border border-light-outline-variant p-6 print:hidden flex flex-col gap-4">
        <div className="flex items-center gap-3 pb-3 border-b border-light-outline-variant">
          <div className="w-10 h-10 rounded-md bg-light-surface-container text-light-primary flex items-center justify-center">
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <h3 className="font-title text-title-lg text-light-on-surface">إنشاء واحتساب كشف حساب لمتجر</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">تجميع الشحنات المسلمة وتصفية المستحقات المالية بالدينار العراقي</p>
          </div>
        </div>

        <form onSubmit={handleCalculateStatement} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">اسم المتجر *</span>
            <select
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-body text-body-md focus:border-light-primary focus:outline-none"
            >
              {existingStores.length === 0 ? (
                <option value="">لا توجد متاجر مسجلة بعد</option>
              ) : (
                existingStores.map((store) => (
                  <option key={store} value={store}>
                    {store}
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">من تاريخ</span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">إلى تاريخ</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:outline-none"
            />
          </label>

          <button
            type="submit"
            disabled={isCalculating}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60"
          >
            <Search size={18} />
            <span>{isCalculating ? 'جاري الاحتساب...' : 'احتساب الشحنات'}</span>
          </button>
        </form>

        {previewOrders.length > 0 && (
          <div className="p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-6">
              <div>
                <span className="block font-label text-label-sm text-light-on-surface-variant">عدد الطلبات</span>
                <span className="font-headline text-headline-sm text-light-on-surface">{previewOrders.length}</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-light-on-surface-variant">الإجمالي</span>
                <span className="font-mono text-title-md text-light-on-surface">{totalAmount.toLocaleString('en-US')} د.ع</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-light-on-surface-variant">أجور التوصيل</span>
                <span className="font-mono text-title-md text-warning">{totalFees.toLocaleString('en-US')} د.ع</span>
              </div>
              <div>
                <span className="block font-label text-label-sm text-light-on-surface-variant">الصافي المستحق</span>
                <span className="font-mono text-title-md text-success font-bold">{netPayout.toLocaleString('en-US')} د.ع</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSaveStatement}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
            >
              {isSaving ? 'جاري الحفظ...' : 'إصدار وحفظ الكشف'}
            </button>
          </div>
        )}
      </section>

      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm overflow-x-auto">
        <header className="px-6 py-4 border-b border-light-outline-variant flex items-center justify-between">
          <h3 className="font-title text-title-lg text-light-on-surface">سجل كشوف الحسابات ({statements.length})</h3>
          <button
            type="button"
            onClick={loadStatements}
            className="p-2 rounded-md bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container"
            aria-label="تحديث"
          >
            <RefreshCw size={16} />
          </button>
        </header>
        <table className="w-full text-right border-collapse">
          <thead>
            <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">رقم الكشف</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">المتجر</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">الطلبات</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">الصافي المستحق</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">الحالة</th>
              <th className="px-6 py-3 font-label text-label-sm text-light-on-surface-variant">تصدير</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {statements.map((st) => (
              <tr key={st.id} className="hover:bg-light-surface-container-low/50">
                <td className="px-6 py-4 font-mono text-mono-md text-light-on-surface">{st.statement_number}</td>
                <td className="px-6 py-4 font-title text-body-md text-light-on-surface">{st.store_name}</td>
                <td className="px-6 py-4 font-mono text-mono-md text-light-on-surface-variant">{st.total_orders}</td>
                <td className="px-6 py-4 font-mono text-mono-md text-success font-bold">
                  {(st.net_amount || 0).toLocaleString('en-US')} د.ع
                </td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-full bg-light-surface-container text-light-primary font-label text-label-sm">
                    {st.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <button
                    type="button"
                    onClick={() => exportStatementCSV(st)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container"
                  >
                    <Download size={14} />
                    <span>CSV</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
