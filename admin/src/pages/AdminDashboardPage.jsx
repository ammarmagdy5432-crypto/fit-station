import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BellOff,
  Check,
  CreditCard,
  Download,
  Eye,
  KeyRound,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Scale,
  Search,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import { api, resolveMealImage } from '../lib/api';
import AdminProductModal from '../components/AdminProductModal';
import AdminPlanModal from '../components/AdminPlanModal';
import AdminCustomerModal from '../components/AdminCustomerModal';
import OrderReceiptModal from '../components/OrderReceiptModal';

const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

const ORDER_STATUS_LABELS = {
  ALL: 'الكل',
  PENDING: 'بانتظار المراجعة',
  CONFIRMED: 'تم التأكيد',
  PREPARING: 'جاري التحضير',
  OUT_FOR_DELIVERY: 'في الطريق',
  DELIVERED: 'تم التوصيل',
  CANCELLED: 'ملغي',
};

const SUB_STATUS_LABELS = {
  ALL: 'الكل',
  ACTIVE: 'نشط',
  PENDING_VERIFICATION: 'بانتظار المراجعة',
  EXPIRED: 'منتهي',
  REJECTED: 'مرفوض',
  CONFIRMED: 'مؤكد',
  CANCELLED: 'ملغي',
};

const PAYMENT_METHOD_LABELS = {
  INSTAPAY: 'إنستا باي',
  CASH_ON_DELIVERY: 'دفع عند الاستلام',
  SUBSCRIPTION_CREDITS: 'رصيد اشتراك',
  MIXED_CREDITS_AND_CASH: 'رصيد + إضافات',
};

const INGREDIENT_LABELS = {
  RICE: 'أرز',
  CHICKEN: 'دجاج',
  BEEF: 'لحم',
  VEGETABLES: 'خضار',
  FRIES: 'بطاطس',
};

const ORDER_STATUS_COLORS = {
  PENDING: 'bg-amber-500 text-white border-amber-600',
  CONFIRMED: 'bg-blue-100 text-blue-800 border-blue-200',
  PREPARING: 'bg-purple-100 text-purple-800 border-purple-200',
  OUT_FOR_DELIVERY: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  DELIVERED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  CANCELLED: 'bg-red-100 text-red-700 border-red-200',
};

function toWhatsAppUrl(phone, text = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  const intl = digits.startsWith('0') ? `2${digits}` : digits;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

let sharedAudioCtx = null;
function getAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
  if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume().catch(() => {});
  return sharedAudioCtx;
}

function playNewOrderChime() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    // Clear, pleasant 3-note kitchen order bell chime
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.28, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  } catch {
    // ignore browser audio restriction
  }
}

export default function AdminDashboardPage() {
  const { t, pick } = useI18n();
  const { token, admin, loading, isAdminAuthenticated, logoutAdmin } = useAdminAuth();

  // 4 Clean Main Sections (Orders Review is #1 Default!)
  const [section, setSection] = useState('orders'); // orders | subs | menu | reports
  const [subsSubTab, setSubsSubTab] = useState('payments'); // payments | subscriptions | plans
  const [reportsSubTab, setReportsSubTab] = useState('summary'); // summary | customers | audit

  const [refreshing, setRefreshing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [newOrderBanner, setNewOrderBanner] = useState(null);
  const knownOrderIdsRef = useRef(null);

  const [overview, setOverview] = useState(null);
  const [payments, setPayments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const [subscriptions, setSubscriptions] = useState([]);
  const [subSearch, setSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState('ALL');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customPricing, setCustomPricing] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [plans, setPlans] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [feedback, setFeedback] = useState('');

  // Modals
  const [proofUrl, setProofUrl] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [creditModalSub, setCreditModalSub] = useState(null);
  const [adjustAmount, setAdjustAmount] = useState(1);
  const [adjustReason, setAdjustReason] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adjustError, setAdjustError] = useState('');

  const [productModal, setProductModal] = useState({ open: false, product: null });
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState('ALL');

  const [planModal, setPlanModal] = useState({ open: false, plan: null });
  const [planCycleFilter, setPlanCycleFilter] = useState('ALL');

  // Unlock browser AudioContext on first user interaction so incoming order sound ALWAYS plays
  useEffect(() => {
    const unlock = () => {
      getAudioCtx();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const loadAll = useCallback(
    async ({ silent = false } = {}) => {
      if (!token) return;
      if (!silent) setRefreshing(true);
      try {
        const [ov, pay, cust, subs, prods, cats, pricingRes, ords, pls, logs] = await Promise.all([
          api.adminOverview(token),
          api.adminPayments(token),
          api.adminCustomers(token, ''),
          api.adminSubscriptions(token),
          api.getProducts({ includeUnavailable: 'true' }),
          api.getCategories(),
          api.getCustomizationPricing(),
          api.adminOrders(token, 'ALL'),
          api.adminPlans(token),
          api.adminAuditLogs(token),
        ]);

        const nextOrders = ords.orders || [];
        if (knownOrderIdsRef.current !== null) {
          const brandNew = nextOrders.find((o) => !knownOrderIdsRef.current.has(o.id));
          if (brandNew) {
            setNewOrderBanner(brandNew);
            if (soundEnabled) playNewOrderChime();
          }
        }
        knownOrderIdsRef.current = new Set(nextOrders.map((o) => o.id));

        setOverview(ov);
        setPayments(pay.payments || []);
        setCustomers(cust.customers || []);
        setSubscriptions(subs.subscriptions || []);
        setProducts(prods.products || []);
        setCategories(cats.categories || []);
        setCustomPricing(pricingRes.pricing || []);
        setOrders(nextOrders);
        setPlans(pls.plans || []);
        setAuditLogs(logs.logs || []);
      } catch (err) {
        if (!silent) setFeedback(err.message);
      } finally {
        if (!silent) setRefreshing(false);
      }
    },
    [token, soundEnabled]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Poll every 15s for brand-new incoming orders & InstaPay receipts
  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => loadAll({ silent: true }), 15000);
    return () => clearInterval(timer);
  }, [token, loadAll]);

  const stats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const pendingReviewCount = orders.filter((o) => o.status === 'PENDING').length;
    const preparingCount = orders.filter((o) => ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY'].includes(o.status)).length;
    const todayRevenue = orders
      .filter((o) => new Date(o.createdAt) >= startOfToday && o.status !== 'CANCELLED')
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);

    const mealCounts = new Map();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      for (const it of o.items || []) {
        const key = it.productNameAr.split(' (')[0].split(' + ')[0];
        mealCounts.set(key, (mealCounts.get(key) || 0) + (it.quantity || 1));
      }
    }
    const topMeals = [...mealCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    return { pendingReviewCount, preparingCount, todayRevenue, topMeals };
  }, [orders]);

  // Sort orders so UNREVIEWED (PENDING) orders ALWAYS appear first at the very top!
  const sortedFilteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
        if (!q) return true;
        return (
          (o.orderNumber || '').toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.customerPhone || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const aPend = a.status === 'PENDING' ? 0 : 1;
        const bPend = b.status === 'PENDING' ? 0 : 1;
        if (aPend !== bPend) return aPend - bPend;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }, [orders, orderStatusFilter, orderSearch]);

  if (loading) return <div className="min-h-screen pt-32 text-center text-sm">جاري التحميل...</div>;
  if (!isAdminAuthenticated) return <Navigate to="/" replace />;

  const flash = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleConfirmPayment = async (id) => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'CONFIRMED' } : p)));
    flash('تم تأكيد الدفع وتفعيل الاشتراك بنجاح');
    try {
      await api.adminConfirmPayment(token, id);
      loadAll({ silent: true });
    } catch (err) {
      flash(err.message);
      loadAll({ silent: true });
    }
  };

  const handleRejectPayment = async (id) => {
    const reason = window.prompt('سبب رفض الدفع:', 'إيصال تحويل غير صالح');
    if (!reason) return;
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'REJECTED' } : p)));
    flash('تم رفض طلب الدفع وإشعار العميل');
    try {
      await api.adminRejectPayment(token, id, reason);
      loadAll({ silent: true });
    } catch (err) {
      flash(err.message);
      loadAll({ silent: true });
    }
  };

  const handleViewProof = async (filePath) => {
    try {
      const blobUrl = await api.fetchProtectedImageBlob(token, filePath);
      setProofUrl(blobUrl);
    } catch (err) {
      flash(err.message);
    }
  };

  const handleAdjustCredits = async (e) => {
    e.preventDefault();
    setAdjustError('');
    try {
      await api.adminAdjustCredits(token, {
        subscriptionId: creditModalSub.id,
        adjustmentAmount: Number(adjustAmount),
        reason: adjustReason,
        adminPassword,
      });
      setCreditModalSub(null);
      setAdminPassword('');
      setAdjustReason('');
      flash('تم تعديل الرصيد وتسجيله في سجل التدقيق');
      loadAll({ silent: true });
    } catch (err) {
      setAdjustError(err.message);
    }
  };

  const handleExtendSub = async (subId) => {
    const days = Number(window.prompt('عدد الأيام الإضافية:', '7'));
    if (!days || days <= 0) return;
    await api.adminExtendSub(token, subId, { extraDays: days, reason: 'تمديد صلاحية من الإدارة' });
    flash('تم تمديد صلاحية الاشتراك');
    loadAll({ silent: true });
  };

  const handleProductSaved = async () => {
    flash(productModal.product ? 'تم حفظ تعديلات الوجبة بنجاح' : 'تمت إضافة الوجبة بنجاح');
    api.getProducts({ includeUnavailable: 'true' }).then((res) => setProducts(res.products || []));
  };

  const handleToggleProduct = async (p) => {
    const nextVal = !p.isAvailable;
    setProducts((prev) => prev.map((item) => (item.id === p.id ? { ...item, isAvailable: nextVal } : item)));
    try {
      await api.adminUpdateProduct(token, p.id, { isAvailable: nextVal });
    } catch (err) {
      setProducts((prev) => prev.map((item) => (item.id === p.id ? { ...item, isAvailable: p.isAvailable } : item)));
      flash(err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف/أرشفة هذه الوجبة؟')) return;
    const prevProducts = products;
    setProducts((prev) => prev.filter((item) => item.id !== id));
    try {
      const res = await api.adminDeleteProduct(token, id);
      if (res?.archived && res.product) {
        setProducts((prev) => [...prev, { ...prevProducts.find((x) => x.id === id), isAvailable: false }]);
      }
    } catch (err) {
      setProducts(prevProducts);
      flash(err.message);
    }
  };

  const handleEditCustomPricing = async (item) => {
    const val = window.prompt(`سعر +100 جم من ${item.nameAr} (ج.م):`, String(Number(item.pricePer100g)));
    if (val === null || val === '' || isNaN(Number(val))) return;
    const newPrice = Number(val);
    setCustomPricing((prev) => prev.map((c) => (c.id === item.id ? { ...c, pricePer100g: newPrice } : c)));
    flash('تم تحديث سعر الإضافة');
    try {
      await api.adminUpdateCustomizationPricing(token, item.id, newPrice);
    } catch (err) {
      setCustomPricing((prev) => prev.map((c) => (c.id === item.id ? item : c)));
      flash(err.message);
    }
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    const prevOrders = orders;
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    flash(`تم تحديث حالة الطلب إلى: ${ORDER_STATUS_LABELS[status] || status}`);
    try {
      await api.adminUpdateOrderStatus(token, orderId, status);
    } catch (err) {
      setOrders(prevOrders);
      flash(err.message);
    }
  };

  const handleExportOrdersCsv = () => {
    const headers = ['رقم الطلب', 'التاريخ', 'العميل', 'الهاتف', 'العنوان', 'الحالة', 'الدفع', 'الأرصدة', 'الإجمالي', 'الأصناف'];
    const rows = orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString(),
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      o.customerPhone,
      `"${(o.deliveryAddress || '').replace(/"/g, '""')}"`,
      ORDER_STATUS_LABELS[o.status] || o.status,
      PAYMENT_METHOD_LABELS[o.paymentMethod] || o.paymentMethod,
      o.usedCreditsCount,
      Number(o.totalAmount),
      `"${(o.items || []).map((i) => `${i.quantity}x ${i.productNameAr}`).join(' | ').replace(/"/g, '""')}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fit-station-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    flash('تم تصدير ملف الطلبات بنجاح');
  };

  const handlePlanSaved = async () => {
    flash(planModal.plan ? 'تم حفظ تعديلات الباقة بنجاح' : 'تمت إضافة الباقة بنجاح');
    api.adminPlans(token).then((res) => setPlans(res.plans || []));
  };

  const handleTogglePlan = async (plan) => {
    const nextVal = !plan.isActive;
    setPlans((prev) => prev.map((pl) => (pl.id === plan.id ? { ...pl, isActive: nextVal } : pl)));
    try {
      await api.adminUpdatePlan(token, plan.id, { isActive: nextVal });
    } catch (err) {
      setPlans((prev) => prev.map((pl) => (pl.id === plan.id ? { ...pl, isActive: plan.isActive } : pl)));
      flash(err.message);
    }
  };

  const handleDeletePlan = async (id) => {
    if (!window.confirm('هل أنت متأكد من حذف/أرشفة هذه الباقة؟')) return;
    const prevPlans = plans;
    setPlans((prev) => prev.filter((pl) => pl.id !== id));
    try {
      const res = await api.adminDeletePlan(token, id);
      if (res?.archived && res.plan) {
        setPlans((prev) => [...prev, { ...prevPlans.find((x) => x.id === id), isActive: false }]);
      }
    } catch (err) {
      setPlans(prevPlans);
      flash(err.message);
    }
  };

  const pendingSubPayments = payments.filter((p) => p.status === 'PENDING_VERIFICATION').length;

  const mainSections = [
    {
      id: 'orders',
      label: 'مراجعة الطلبات',
      icon: ShoppingBag,
      badge: stats.pendingReviewCount > 0 ? stats.pendingReviewCount : null,
      urgent: stats.pendingReviewCount > 0,
    },
    {
      id: 'subs',
      label: 'الاشتراكات وإنستا باي',
      icon: KeyRound,
      badge: pendingSubPayments > 0 ? pendingSubPayments : null,
      urgent: pendingSubPayments > 0,
    },
    {
      id: 'menu',
      label: 'المنيو والأسعار',
      icon: Utensils,
      badge: products.length,
    },
    {
      id: 'reports',
      label: 'العملاء والتقارير',
      icon: BarChart3,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6F2] pb-16">
      {/* Clean Sticky Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0A0E0C] text-white border-b border-white/10 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img src="/assets/logo.jpg" alt="Fit Station" className="w-9 h-9 rounded-xl bg-white p-0.5 object-cover shrink-0" />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-base leading-tight truncate">
                إدارة فيت ستيشن
              </div>
              <div className="text-[10px] text-[#78C832] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#78C832] animate-pulse" />
                <span>متصل مباشرة</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Sound Alert Toggle + Test Chime */}
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playNewOrderChime();
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                soundEnabled
                  ? 'bg-[#129442]/25 border border-[#78C832]/40 text-[#78C832]'
                  : 'bg-white/10 text-neutral-400'
              }`}
              title="تشغيل أو كتم صوت تنبيه الطلبات الجديدة"
            >
              {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              <span className="hidden sm:inline">{soundEnabled ? 'صوت التنبيه مُفعّل' : 'صامت'}</span>
            </button>

            {soundEnabled && (
              <button
                onClick={playNewOrderChime}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#78C832] cursor-pointer"
                title="تجربة صوت التنبيه"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={() => loadAll()}
              disabled={refreshing}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-4 h-4 text-[#78C832] ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-600 text-xs font-bold cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* 4 Clean Organized Main Sections Bar */}
        <div className="bg-[#111814] border-t border-white/8">
          <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {mainSections.map((sec) => {
              const Icon = sec.icon;
              const active = section === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setSection(sec.id)}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#129442] text-white shadow-md shadow-[#129442]/30'
                      : 'bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{sec.label}</span>
                  {sec.badge !== null && sec.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                        sec.urgent
                          ? 'bg-amber-400 text-[#0A0E0C] animate-pulse'
                          : active
                          ? 'bg-white/20 text-white'
                          : 'bg-white/10 text-neutral-200'
                      }`}
                    >
                      {sec.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* New Order Incoming Sound & Visual Alert Banner */}
        {newOrderBanner && (
          <div className="p-4 rounded-2xl bg-[#111814] border-2 border-amber-400 text-white shadow-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400 text-[#0A0E0C] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>
              <div className="text-xs sm:text-sm">
                <div className="font-extrabold text-amber-300">
                  طلب جديد وصل الآن! ({newOrderBanner.orderNumber})
                </div>
                <div className="text-neutral-200">
                  {newOrderBanner.customerName} • {Number(newOrderBanner.totalAmount)} ج.م
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setReceiptOrder(newOrderBanner);
                  setNewOrderBanner(null);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#129442] hover:bg-[#15a84b] text-white text-xs font-extrabold cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الإيصال</span>
              </button>
              <button
                onClick={() => {
                  setSection('orders');
                  setOrderStatusFilter('PENDING');
                  setNewOrderBanner(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
              >
                مراجعة الآن
              </button>
              <button onClick={() => setNewOrderBanner(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div className="p-3.5 rounded-2xl bg-[#129442] text-white text-xs font-extrabold shadow-sm flex items-center justify-between">
            <span>{feedback}</span>
            <button onClick={() => setFeedback('')} className="p-1 hover:bg-white/15 rounded-lg cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ============================================================
            SECTION 1 (DEFAULT HOME): مراجعة الطلبات
           ============================================================ */}
        {section === 'orders' && (
          <div className="space-y-4">
            {/* Calm 3-Metric Summary Strip */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => setOrderStatusFilter('PENDING')}
                className={`p-4 rounded-2xl border text-start transition-all cursor-pointer ${
                  stats.pendingReviewCount > 0
                    ? 'bg-amber-50 border-amber-400 shadow-sm'
                    : 'bg-white border-neutral-200'
                }`}
              >
                <div className="text-[11px] font-bold text-amber-800">بانتظار المراجعة</div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-amber-600 mt-0.5">
                  {stats.pendingReviewCount}
                </div>
              </button>

              <button
                onClick={() => setOrderStatusFilter('PREPARING')}
                className="p-4 rounded-2xl bg-white border border-neutral-200 hover:border-[#129442] text-start transition-all cursor-pointer"
              >
                <div className="text-[11px] font-bold text-[#5A665F]">قيد التحضير والتوصيل</div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#111814] mt-0.5">
                  {stats.preparingCount}
                </div>
              </button>

              <div className="p-4 rounded-2xl bg-[#111814] text-white border border-white/10">
                <div className="text-[11px] font-bold text-[#78C832]">مبيعات اليوم</div>
                <div className="font-display text-xl sm:text-3xl font-extrabold mt-0.5">
                  {stats.todayRevenue.toLocaleString()} <span className="text-xs font-bold">ج.م</span>
                </div>
              </div>
            </div>

            {/* Clean Search + Filter Bar */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="ابحث برقم الطلب أو الاسم أو الموبايل..."
                  className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-neutral-200 text-xs font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', ...ORDER_STATUSES].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      orderStatusFilter === st
                        ? st === 'PENDING'
                          ? 'bg-amber-500 text-white'
                          : 'bg-[#129442] text-white'
                        : 'bg-[#F7F8F5] text-[#5A665F] hover:bg-neutral-200'
                    }`}
                  >
                    {ORDER_STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders List — UNREVIEWED (PENDING) orders stand out brightly! */}
            {sortedFilteredOrders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-neutral-200 p-12 text-center text-sm text-[#5A665F]">
                لا توجد طلبات في هذا القسم حالياً.
              </div>
            ) : (
              <div className="space-y-3.5">
                {sortedFilteredOrders.map((o) => {
                  const isUnreviewed = o.status === 'PENDING';
                  return (
                    <div
                      key={o.id}
                      className={`rounded-3xl p-5 space-y-3.5 transition-all ${
                        isUnreviewed
                          ? 'bg-amber-50/95 border-2 border-amber-400 shadow-lg shadow-amber-500/10 ring-1 ring-amber-300/60'
                          : 'bg-white border border-neutral-200'
                      }`}
                    >
                      {/* Unreviewed Attention Header */}
                      {isUnreviewed && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-amber-300/70">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white text-[11px] font-extrabold shadow-xs">
                            <Bell className="w-3.5 h-3.5 animate-pulse" />
                            <span>طلب جديد • لم تتم مراجعته بعد</span>
                          </span>
                          <span className="text-[11px] font-bold text-amber-900">
                            {new Date(o.createdAt).toLocaleString()}
                          </span>
                        </div>
                      )}

                      {/* Top Info Row */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-extrabold text-sm text-[#129442] bg-white px-2.5 py-1 rounded-lg border border-neutral-200">
                            {o.orderNumber}
                          </span>
                          <span className="font-extrabold text-base text-[#111814]">{o.customerName}</span>
                          <span className="text-xs font-semibold text-[#5A665F]" dir="ltr">
                            {o.customerPhone}
                          </span>
                          <a
                            href={toWhatsAppUrl(
                              o.customerPhone,
                              `أهلاً ${o.customerName}، بخصوص طلبك رقم ${o.orderNumber} من فيت ستيشن`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white text-[11px] font-bold transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>واتساب</span>
                          </a>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(o)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5 text-[#78C832]" />
                            <span>طباعة الإيصال</span>
                          </button>

                          <select
                            value={o.status}
                            onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                            className={`px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                              ORDER_STATUS_COLORS[o.status] || 'border-neutral-300'
                            }`}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st} className="bg-white text-[#111814]">
                                {ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Address, Payment & Total */}
                      <div className="text-xs text-[#5A665F] flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <span>📍 {o.deliveryAddress}</span>
                        <span>💳 {PAYMENT_METHOD_LABELS[o.paymentMethod] || o.paymentMethod}</span>
                        {o.instaPayReference && <span>🧾 رقم المرجع: {o.instaPayReference}</span>}
                        {o.usedCreditsCount > 0 && <span>🎟️ أرصدة: {o.usedCreditsCount}</span>}
                        <span className="text-sm font-extrabold text-[#111814]">
                          💰 {Number(o.totalAmount)} ج.م
                        </span>
                        {!isUnreviewed && (
                          <span className="text-[11px] text-neutral-400">
                            {new Date(o.createdAt).toLocaleString()}
                          </span>
                        )}
                      </div>

                      {o.notes && (
                        <div className="text-xs bg-white/90 border border-amber-300 text-amber-950 px-3.5 py-2 rounded-xl font-semibold">
                          📝 ملاحظة العميل: {o.notes}
                        </div>
                      )}

                      {/* Ordered Meals */}
                      {o.items?.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {o.items.map((it) => (
                            <div
                              key={it.id}
                              className="px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-xs font-bold text-[#111814]"
                            >
                              <span>
                                {it.quantity}× {pick(it.productNameAr, it.productNameEn)}
                              </span>
                              {it.customizations?.length > 0 && (
                                <span className="text-[#129442] ms-1.5">
                                  (
                                  {it.customizations
                                    .map((c) => `${INGREDIENT_LABELS[c.ingredient] || c.ingredient}: ${c.selectedGrams} جم`)
                                    .join('، ')}
                                  )
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Action Footer for Unreviewed Orders & InstaPay Receipt */}
                      {(isUnreviewed || o.instaPayProofPath) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-black/8">
                          <div>
                            {o.instaPayProofPath && (
                              <button
                                type="button"
                                onClick={() => setProofUrl(o.instaPayProofPath)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#129442]/40 hover:bg-[#129442] text-[#129442] hover:text-white text-xs font-extrabold transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                                <span>عرض إيصال إنستا باي</span>
                              </button>
                            )}
                          </div>

                          {isUnreviewed && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(o.id, 'CONFIRMED')}
                                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer shadow-sm"
                              >
                                <Check className="w-4 h-4" />
                                <span>تأكيد الطلب</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateOrderStatus(o.id, 'CANCELLED')}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                                <span>رفض</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            SECTION 2: الاشتراكات وإنستا باي
           ============================================================ */}
        {section === 'subs' && (
          <div className="space-y-4">
            {/* Sub-section Switcher */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-2 flex flex-wrap gap-2">
              {[
                { id: 'payments', label: 'طلبات إنستا باي', badge: pendingSubPayments > 0 ? pendingSubPayments : null },
                { id: 'subscriptions', label: `اشتراكات العملاء (${subscriptions.length})` },
                { id: 'plans', label: `باقات الاشتراك (${plans.length})` },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setSubsSubTab(st.id)}
                  className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    subsSubTab === st.id ? 'bg-[#111814] text-white' : 'text-[#5A665F] hover:bg-[#F4F6F2]'
                  }`}
                >
                  <span>{st.label}</span>
                  {st.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#0A0E0C] text-[10px] font-extrabold">
                      {st.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* 2A: InstaPay Subscription Payments */}
            {subsSubTab === 'payments' && (
              <div className="space-y-3">
                {payments.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center text-sm text-[#5A665F]">
                    لا توجد طلبات تحويل اشتراكات حالياً.
                  </div>
                ) : (
                  payments.map((p) => {
                    const isPending = p.status === 'PENDING_VERIFICATION';
                    return (
                      <div
                        key={p.id}
                        className={`rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 ${
                          isPending ? 'bg-amber-50 border-2 border-amber-400 shadow-sm' : 'bg-white border border-neutral-200'
                        }`}
                      >
                        <div className="space-y-1 text-sm">
                          <div className="font-extrabold text-[#111814]">
                            {p.user?.fullName} • <span dir="ltr">{p.customerPhone}</span>
                          </div>
                          <div className="text-xs text-[#5A665F]">
                            {p.user?.email} — {pick(p.plan?.nameAr, p.plan?.nameEn)} (<strong>{Number(p.expectedAmount)} ج.م</strong>)
                          </div>
                          <div className="text-xs text-[#5A665F]">
                            {new Date(p.createdAt).toLocaleString()}
                            {p.paymentReference ? ` • رقم المرجع: ${p.paymentReference}` : ''}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                              p.status === 'CONFIRMED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.status === 'REJECTED'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-500 text-white'
                            }`}
                          >
                            {SUB_STATUS_LABELS[p.status] || p.status}
                          </span>
                          <a
                            href={toWhatsAppUrl(p.customerPhone)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                          {p.proofUploads?.[0] && (
                            <button
                              onClick={() => handleViewProof(p.proofUploads[0].filePath)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-neutral-300 hover:bg-neutral-100 text-xs font-bold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>عرض الإيصال</span>
                            </button>
                          )}
                          {isPending && (
                            <>
                              <button
                                onClick={() => handleConfirmPayment(p.id)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-bold cursor-pointer"
                              >
                                <Check className="w-4 h-4" />
                                <span>تأكيد وتفعيل</span>
                              </button>
                              <button
                                onClick={() => handleRejectPayment(p.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                              >
                                <X className="w-4 h-4" />
                                <span>رفض</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* 2B: Customer Subscriptions */}
            {subsSubTab === 'subscriptions' && (() => {
              const filteredSubs = subscriptions.filter((sub) => {
                const matchStatus = subStatusFilter === 'ALL' || sub.status === subStatusFilter;
                const q = subSearch.trim().toLowerCase();
                return (
                  matchStatus &&
                  (!q ||
                    (sub.user?.fullName || '').toLowerCase().includes(q) ||
                    (sub.user?.phone || '').toLowerCase().includes(q) ||
                    (sub.plan?.nameAr || '').toLowerCase().includes(q))
                );
              });
              return (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-neutral-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[200px] max-w-xs">
                      <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                      <input
                        type="text"
                        value={subSearch}
                        onChange={(e) => setSubSearch(e.target.value)}
                        placeholder="ابحث بالعميل أو الهاتف أو الباقة..."
                        className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-neutral-200 text-xs"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {['ALL', 'ACTIVE', 'PENDING_VERIFICATION', 'EXPIRED', 'REJECTED'].map((st) => (
                        <button
                          key={st}
                          onClick={() => setSubStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                            subStatusFilter === st ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F]'
                          }`}
                        >
                          {SUB_STATUS_LABELS[st]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredSubs.map((sub) => {
                      const pct = sub.totalCredits > 0 ? Math.min(100, Math.round((sub.remainingCredits / sub.totalCredits) * 100)) : 0;
                      const daysLeft = sub.expiresAt ? Math.ceil((new Date(sub.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : null;
                      return (
                        <div key={sub.id} className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <div className="font-extrabold text-sm text-[#111814] truncate">
                                {sub.user?.fullName}{' '}
                                <span className="text-xs font-normal text-[#5A665F]" dir="ltr">({sub.user?.phone})</span>
                              </div>
                              <div className="text-xs font-bold text-[#129442]">{pick(sub.plan?.nameAr, sub.plan?.nameEn)}</div>
                            </div>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                              sub.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : sub.status === 'PENDING_VERIFICATION' ? 'bg-amber-100 text-amber-800' : 'bg-neutral-200 text-neutral-700'
                            }`}>
                              {SUB_STATUS_LABELS[sub.status] || sub.status}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[#5A665F] font-semibold">
                                الأرصدة المتبقية: <strong className="text-[#129442] text-sm">{sub.remainingCredits}</strong> / {sub.totalCredits}
                              </span>
                              {daysLeft !== null && (
                                <span className={`text-[11px] font-bold ${daysLeft <= 5 ? 'text-red-600' : 'text-[#5A665F]'}`}>
                                  {daysLeft > 0
                                    ? `متبقي ${daysLeft} ${daysLeft >= 11 ? 'يوماً' : daysLeft >= 3 ? 'أيام' : 'يوم'}`
                                    : 'منتهي'}
                                </span>
                              )}
                            </div>
                            <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
                              <div style={{ width: `${pct}%` }} className="h-full bg-gradient-to-r from-[#129442] to-[#78C832]" />
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
                            <a href={toWhatsAppUrl(sub.user?.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white text-xs font-bold">
                              <MessageCircle className="w-3.5 h-3.5" />
                              <span>واتساب</span>
                            </a>
                            <div className="flex items-center gap-2">
                              <button onClick={() => setCreditModalSub(sub)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer">
                                <ShieldAlert className="w-3.5 h-3.5 text-[#78C832]" />
                                <span>تعديل الرصيد</span>
                              </button>
                              <button onClick={() => handleExtendSub(sub.id)} className="px-3 py-2 rounded-xl border border-neutral-300 hover:border-[#129442] text-xs font-bold cursor-pointer">
                                تمديد
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* 2C: Subscription Plans */}
            {subsSubTab === 'plans' && (() => {
              const filteredPlans = plans.filter((pl) => planCycleFilter === 'ALL' || pl.billingCycle === planCycleFilter);
              return (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-neutral-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: 'ALL', label: `كل الباقات (${plans.length})` },
                        { id: 'WEEKLY', label: 'أسبوعي' },
                        { id: 'MONTHLY', label: 'شهري' },
                      ].map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setPlanCycleFilter(f.id)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                            planCycleFilter === f.id ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setPlanModal({ open: true, plan: null })}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة باقة جديدة</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredPlans.map((pl) => (
                      <div key={pl.id} className={`bg-white rounded-3xl border p-5 flex flex-col justify-between gap-4 ${pl.isActive ? 'border-neutral-200' : 'border-neutral-200 opacity-65'}`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-[#111814] text-white text-[10px] font-bold">
                                {pl.billingCycle === 'WEEKLY' ? 'أسبوعي' : 'شهري'}
                              </span>
                              {pl.isPopular && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">★ الأكثر طلباً</span>}
                            </div>
                            <div className="font-display font-extrabold text-base text-[#111814]">{pick(pl.nameAr, pl.nameEn)}</div>
                            <div className="text-xs text-[#5A665F]">{pick(pl.subtitleAr, pl.subtitleEn)}</div>
                          </div>
                          <div className="text-end shrink-0">
                            <div className="font-display text-xl font-extrabold text-[#129442]">{Number(pl.totalPrice)} <span className="text-xs">ج.م</span></div>
                            <div className="text-[11px] text-[#5A665F] font-semibold">{pl.mealCredits} وجبة • {Number(pl.pricePerMeal)} ج.م/وجبة</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
                          <button onClick={() => setPlanModal({ open: true, plan: pl })} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer">
                            <Pencil className="w-3.5 h-3.5" />
                            <span>تعديل كامل</span>
                          </button>
                          <button onClick={() => handleTogglePlan(pl)} className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${pl.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'}`}>
                            {pl.isActive ? 'مفعلة' : 'موقوفة'}
                          </button>
                          <button onClick={() => handleDeletePlan(pl.id)} className="p-2 rounded-xl text-red-600 hover:bg-red-50 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ============================================================
            SECTION 3: المنيو والأسعار
           ============================================================ */}
        {section === 'menu' && (() => {
          const filteredProducts = products.filter((p) => {
            const matchCat = productCatFilter === 'ALL' || p.categoryId === productCatFilter;
            const q = productSearch.trim().toLowerCase();
            return (
              matchCat &&
              (!q ||
                (p.nameAr || '').toLowerCase().includes(q) ||
                (p.nameEn || '').toLowerCase().includes(q) ||
                (p.descriptionAr || '').toLowerCase().includes(q))
            );
          });

          return (
            <div className="space-y-4">
              {customPricing.length > 0 && (
                <div className="bg-[#0C110E] text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#78C832]">
                    <Scale className="w-4 h-4" />
                    <span>أسعار إضافات الجرامات (+100 جم):</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {customPricing.map((cp) => (
                      <button
                        key={cp.id}
                        onClick={() => handleEditCustomPricing(cp)}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#129442] text-xs font-bold cursor-pointer"
                      >
                        <span>{cp.nameAr}</span>
                        <span className="text-[#78C832] font-extrabold">{Number(cp.pricePer100g)} ج.م</span>
                        <Pencil className="w-3 h-3 opacity-70" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-neutral-200 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="ابحث عن وجبة..."
                      className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-neutral-200 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => setProductCatFilter('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        productCatFilter === 'ALL' ? 'bg-[#111814] text-white' : 'bg-[#F7F8F5] text-[#5A665F]'
                      }`}
                    >
                      الكل ({products.length})
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setProductCatFilter(c.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          productCatFilter === c.id ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F]'
                        }`}
                      >
                        {c.nameAr}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setProductModal({ open: true, product: null })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة وجبة جديدة</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className={`bg-white rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                      p.isAvailable ? 'border-neutral-200' : 'border-neutral-200 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img src={resolveMealImage(p.images?.[0]?.url)} alt="" className="w-15 h-15 rounded-xl object-cover shrink-0 bg-neutral-900" />
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-extrabold text-sm text-[#111814] truncate">{p.nameAr}</div>
                        <div className="text-[11px] flex flex-wrap items-center gap-2">
                          <span className="text-[#129442] font-extrabold">{Number(p.price)} ج.م</span>
                          {p.nutrition && (
                            <span className="text-[#5A665F]">
                              • {Number(p.nutrition.proteinGrams)} جم بروتين • {p.nutrition.calories} سعرات
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button onClick={() => setProductModal({ open: true, product: p })} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer">
                        <Pencil className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button onClick={() => handleToggleProduct(p)} className={`px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${p.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'}`}>
                        {p.isAvailable ? 'متاح' : 'مخفي'}
                      </button>
                      <button onClick={() => handleDeleteProduct(p.id)} className="p-2 rounded-xl text-red-600 hover:bg-red-50 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* ============================================================
            SECTION 4: العملاء والتقارير
           ============================================================ */}
        {section === 'reports' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-neutral-200 p-2 flex flex-wrap gap-2">
              {[
                { id: 'summary', label: 'ملخص المبيعات والإحصائيات' },
                { id: 'customers', label: `العملاء (${customers.length})` },
                { id: 'audit', label: 'سجل التدقيق الأمني' },
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setReportsSubTab(st.id)}
                  className={`flex-1 min-w-[140px] py-2.5 px-4 rounded-xl text-xs font-extrabold cursor-pointer transition-colors ${
                    reportsSubTab === st.id ? 'bg-[#111814] text-white' : 'text-[#5A665F] hover:bg-[#F4F6F2]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {reportsSubTab === 'summary' && overview && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-[#111814] text-white rounded-3xl p-5">
                    <div className="text-xs text-[#78C832] font-bold">إجمالي المبيعات</div>
                    <div className="font-display text-2xl font-extrabold mt-1">{overview.kpis.totalRevenue.toLocaleString()} ج.م</div>
                  </div>
                  <div className="bg-white rounded-3xl border border-neutral-200 p-5">
                    <div className="text-xs text-[#5A665F] font-bold">إجمالي الطلبات</div>
                    <div className="font-display text-2xl font-extrabold mt-1">{overview.kpis.totalOrders}</div>
                  </div>
                  <div className="bg-white rounded-3xl border border-neutral-200 p-5">
                    <div className="text-xs text-[#5A665F] font-bold">الاشتراكات النشطة</div>
                    <div className="font-display text-2xl font-extrabold text-[#129442] mt-1">{overview.kpis.activeSubscriptions}</div>
                  </div>
                  <div className="bg-white rounded-3xl border border-neutral-200 p-5">
                    <div className="text-xs text-[#5A665F] font-bold">إجمالي العملاء</div>
                    <div className="font-display text-2xl font-extrabold mt-1">{overview.kpis.totalCustomers}</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-3">
                    <div className="font-display font-extrabold text-sm">أكثر الوجبات طلباً 🔥</div>
                    {stats.topMeals.length ? (
                      <div className="space-y-2">
                        {stats.topMeals.map(([name, cnt], idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[#F7F8F5]">
                            <span className="font-bold text-[#111814]">{name}</span>
                            <span className="font-extrabold text-[#129442]">{cnt} طلب</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-[#5A665F]">ستظهر تلقائياً مع الطلبات.</div>
                    )}
                  </div>

                  <div className="bg-white rounded-3xl border border-neutral-200 p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="font-display font-extrabold text-sm">تصدير تقارير الحسابات</div>
                      <p className="text-xs text-[#5A665F]">
                        حمّل ملف Excel (CSV) بكل الطلبات وتفاصيل الوجبات والأسعار والعملاء بضغطة واحدة.
                      </p>
                    </div>
                    <button
                      onClick={handleExportOrdersCsv}
                      className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>تصدير كل الطلبات (Excel / CSV)</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {reportsSubTab === 'customers' && (
              <div className="space-y-3">
                <div className="relative max-w-sm">
                  <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="ابحث بالاسم أو الهاتف أو البريد..."
                    className="w-full ps-10 pe-4 py-2.5 rounded-2xl bg-white border border-neutral-200 text-xs"
                  />
                </div>
                <div className="bg-white rounded-3xl border border-neutral-200 overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-start">
                    <thead className="bg-[#F7F8F5] text-xs text-[#5A665F]">
                      <tr>
                        <th className="p-3.5 text-start">الاسم</th>
                        <th className="p-3.5 text-start">الموبايل</th>
                        <th className="p-3.5 text-start">الطلبات</th>
                        <th className="p-3.5 text-start">الرصيد</th>
                        <th className="p-3.5 text-end">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {customers
                        .filter((c) => {
                          const q = customerSearch.trim().toLowerCase();
                          return !q || (c.fullName || '').toLowerCase().includes(q) || (c.phone || '').toLowerCase().includes(q) || (c.email || '').toLowerCase().includes(q);
                        })
                        .map((c) => {
                          const activeSub = c.subscriptions?.find((s) => s.status === 'ACTIVE');
                          return (
                            <tr key={c.id} className="hover:bg-[#F7F9F6]">
                              <td className="p-3.5 font-bold">{c.fullName}</td>
                              <td className="p-3.5" dir="ltr">{c.phone}</td>
                              <td className="p-3.5 font-bold">{c._count?.orders || 0}</td>
                              <td className="p-3.5 font-extrabold text-[#129442]">{activeSub ? activeSub.remainingCredits : 0}</td>
                              <td className="p-3.5">
                                <div className="flex items-center justify-end gap-1.5">
                                  <a href={toWhatsAppUrl(c.phone)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white">
                                    <MessageCircle className="w-4 h-4" />
                                  </a>
                                  <button onClick={() => setSelectedCustomerId(c.id)} className="px-3 py-1.5 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer">
                                    التفاصيل
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {reportsSubTab === 'audit' && (
              <div className="bg-white rounded-3xl border border-neutral-200 overflow-x-auto">
                <div className="p-4 border-b border-neutral-100 text-xs font-bold text-[#129442]">
                  سجل التدقيق الأمني (غير قابل للحذف أو التعديل)
                </div>
                <table className="w-full text-xs text-start">
                  <thead className="bg-[#F7F8F5] text-[#5A665F]">
                    <tr>
                      <th className="p-3.5 text-start">التاريخ والوقت</th>
                      <th className="p-3.5 text-start">المسؤول</th>
                      <th className="p-3.5 text-start">الإجراء</th>
                      <th className="p-3.5 text-start">العميل</th>
                      <th className="p-3.5 text-start">الرصيد</th>
                      <th className="p-3.5 text-start">السبب</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="p-3.5 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                        <td className="p-3.5 font-bold">{log.admin?.email}</td>
                        <td className="p-3.5 font-mono font-bold text-[#129442]">{log.action}</td>
                        <td className="p-3.5">{log.targetUser?.fullName || '—'}</td>
                        <td className="p-3.5 font-mono">
                          {log.previousBalance !== null ? `${log.previousBalance} → ${log.newBalance} (${log.adjustmentAmount > 0 ? '+' : ''}${log.adjustmentAmount})` : '—'}
                        </td>
                        <td className="p-3.5">{log.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modals */}
      {productModal.open && (
        <AdminProductModal
          product={productModal.product}
          categories={categories}
          token={token}
          onClose={() => setProductModal({ open: false, product: null })}
          onSaved={handleProductSaved}
        />
      )}
      {planModal.open && (
        <AdminPlanModal
          plan={planModal.plan}
          token={token}
          onClose={() => setPlanModal({ open: false, plan: null })}
          onSaved={handlePlanSaved}
        />
      )}
      {selectedCustomerId && (
        <AdminCustomerModal customerId={selectedCustomerId} token={token} onClose={() => setSelectedCustomerId(null)} />
      )}
      {receiptOrder && <OrderReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />}
      {proofUrl && (
        <div
          onClick={() => {
            if (proofUrl.startsWith('blob:')) URL.revokeObjectURL(proofUrl);
            setProofUrl('');
          }}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <img src={proofUrl} alt="إيصال إنستا باي" className="max-h-[85vh] max-w-full rounded-2xl shadow-2xl" />
        </div>
      )}
      {creditModalSub && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleAdjustCredits} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-lg">تعديل رصيد الاشتراك</h3>
              <button type="button" onClick={() => setCreditModalSub(null)} className="p-1.5 rounded-lg hover:bg-neutral-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#5A665F]">
              {creditModalSub.user?.fullName} — الرصيد الحالي: <strong>{creditModalSub.remainingCredits}</strong>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">مقدار التعديل (+ للإضافة أو - للخصم)</label>
              <input type="number" required value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">السبب (يُسجل في سجل التدقيق)</label>
              <input type="text" required minLength={3} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-red-700 mb-1">أعد إدخال كلمة مرور الأدمن للتأكيد</label>
              <input type="password" required value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-red-300 text-sm" />
            </div>
            {adjustError && <div className="text-xs font-bold text-red-600">{adjustError}</div>}
            <button type="submit" className="w-full py-3 rounded-2xl bg-[#129442] text-white font-bold text-sm cursor-pointer">
              تأكيد التعديل الأمني
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
