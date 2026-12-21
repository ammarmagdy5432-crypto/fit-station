import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  BellOff,
  Check,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Flame,
  Globe,
  KeyRound,
  LayoutDashboard,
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
  TrendingUp,
  Users,
  Utensils,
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
  PENDING: 'قيد المراجعة',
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
  CHICKEN: 'فراخ',
  BEEF: 'لحم',
  VEGETABLES: 'خضار',
};

const ORDER_STATUS_COLORS = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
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

function playNewOrderChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.14);
      osc.stop(ctx.currentTime + i * 0.14 + 0.38);
    });
  } catch {
    // ignore audio block
  }
}

export default function AdminDashboardPage() {
  const { t, pick } = useI18n();
  const { token, admin, loading, isAdminAuthenticated, logoutAdmin } = useAdminAuth();

  const [tab, setTab] = useState('overview');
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

  // Live background polling every 20s for new incoming orders & InstaPay receipts
  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => loadAll({ silent: true }), 20000);
    return () => clearInterval(timer);
  }, [token, loadAll]);

  // Today's Live Stats + Top Selling Meals
  const todayStats = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayOrders = orders.filter((o) => new Date(o.createdAt) >= startOfToday);
    const todayRevenue = todayOrders
      .filter((o) => o.status !== 'CANCELLED')
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const inKitchen = orders.filter((o) => ['PENDING', 'CONFIRMED', 'PREPARING'].includes(o.status)).length;

    const mealCounts = new Map();
    for (const o of orders) {
      if (o.status === 'CANCELLED') continue;
      for (const it of o.items || []) {
        const key = it.productNameAr.split(' (')[0].split(' + ')[0];
        mealCounts.set(key, (mealCounts.get(key) || 0) + (it.quantity || 1));
      }
    }
    const topMeals = [...mealCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    return { todayOrdersCount: todayOrders.length, todayRevenue, inKitchen, topMeals };
  }, [orders]);

  if (loading) return <div className="min-h-screen pt-32 text-center text-sm">جاري التحميل...</div>;
  if (!isAdminAuthenticated) return <Navigate to="/" replace />;

  const flash = (msg) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const handleConfirmPayment = async (id) => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'CONFIRMED' } : p)));
    setOverview((prev) =>
      prev
        ? {
            ...prev,
            kpis: {
              ...prev.kpis,
              pendingPayments: Math.max(0, (prev.kpis.pendingPayments || 1) - 1),
              activeSubscriptions: (prev.kpis.activeSubscriptions || 0) + 1,
            },
            recentPendingPayments: (prev.recentPendingPayments || []).filter((p) => p.id !== id),
          }
        : prev
    );
    flash(pick('تم تأكيد الدفع وتفعيل الاشتراك بنجاح', 'Payment confirmed & subscription activated'));
    try {
      await api.adminConfirmPayment(token, id);
      loadAll({ silent: true });
    } catch (err) {
      flash(err.message);
      loadAll({ silent: true });
    }
  };

  const handleRejectPayment = async (id) => {
    const reason = window.prompt(pick('سبب رفض الدفع:', 'Rejection reason:'), 'Invalid transfer receipt');
    if (!reason) return;
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status: 'REJECTED' } : p)));
    setOverview((prev) =>
      prev
        ? {
            ...prev,
            kpis: { ...prev.kpis, pendingPayments: Math.max(0, (prev.kpis.pendingPayments || 1) - 1) },
            recentPendingPayments: (prev.recentPendingPayments || []).filter((p) => p.id !== id),
          }
        : prev
    );
    flash(pick('تم رفض طلب الدفع', 'Payment request rejected'));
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
      flash(pick('تم تعديل الرصيد وتسجيله في سجل التدقيق', 'Credits adjusted & recorded in audit log'));
      loadAll({ silent: true });
    } catch (err) {
      setAdjustError(err.message);
    }
  };

  const handleExtendSub = async (subId) => {
    const days = Number(window.prompt(pick('عدد الأيام الإضافية:', 'Extra days to extend:'), '7'));
    if (!days || days <= 0) return;
    await api.adminExtendSub(token, subId, { extraDays: days, reason: 'Admin goodwill extension' });
    flash(pick('تم تمديد صلاحية الاشتراك', 'Subscription extended'));
    loadAll({ silent: true });
  };

  const handleProductSaved = async () => {
    flash(
      productModal.product
        ? pick('تم حفظ تعديلات الوجبة بنجاح', 'Meal updated successfully')
        : pick('تمت إضافة الوجبة بنجاح', 'Meal created successfully')
    );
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
    if (!window.confirm(pick('هل أنت متأكد من حذف/أرشفة المنتج؟', 'Delete or archive this product?'))) return;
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
    const val = window.prompt(
      pick(`سعر +100 جم من ${item.nameAr} (ج.م):`, `Price per +100g of ${item.nameEn} (EGP):`),
      String(Number(item.pricePer100g))
    );
    if (val === null || val === '' || isNaN(Number(val))) return;
    const newPrice = Number(val);
    setCustomPricing((prev) => prev.map((c) => (c.id === item.id ? { ...c, pricePer100g: newPrice } : c)));
    flash(pick('تم تحديث سعر الإضافة بنجاح', 'Extra gram pricing updated'));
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
    flash(pick('تم تحديث حالة الطلب', 'Order status updated'));
    try {
      await api.adminUpdateOrderStatus(token, orderId, status);
    } catch (err) {
      setOrders(prevOrders);
      flash(err.message);
    }
  };

  const handleExportOrdersCsv = () => {
    const headers = ['Order Number', 'Date', 'Customer', 'Phone', 'Address', 'Status', 'Payment', 'Credits', 'Total EGP', 'Items'];
    const rows = orders.map((o) => [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString(),
      `"${(o.customerName || '').replace(/"/g, '""')}"`,
      o.customerPhone,
      `"${(o.deliveryAddress || '').replace(/"/g, '""')}"`,
      o.status,
      o.paymentMethod,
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
    flash(pick('تم تصدير ملف الطلبات بنجاح', 'Orders exported to CSV'));
  };

  const handlePlanSaved = async () => {
    flash(
      planModal.plan
        ? pick('تم حفظ تعديلات الباقة بنجاح', 'Plan updated successfully')
        : pick('تمت إضافة الباقة بنجاح', 'Plan created successfully')
    );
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
    if (!window.confirm(pick('هل أنت متأكد من حذف/أرشفة هذه الباقة؟', 'Delete or archive this plan?'))) return;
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

  const pendingPaymentsCount = overview?.kpis?.pendingPayments || 0;
  const activeOrdersCount = orders.filter((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)).length;

  const tabs = [
    { id: 'overview', label: t('admin.tabs.overview'), icon: LayoutDashboard },
    {
      id: 'orders',
      label: t('admin.tabs.orders'),
      badge: activeOrdersCount > 0 ? activeOrdersCount : null,
      alert: activeOrdersCount > 0,
      icon: ShoppingBag,
    },
    {
      id: 'payments',
      label: t('admin.tabs.payments'),
      badge: pendingPaymentsCount > 0 ? pendingPaymentsCount : null,
      alert: pendingPaymentsCount > 0,
      icon: CreditCard,
    },
    { id: 'products', label: t('admin.tabs.products'), badge: products.length, icon: Utensils },
    { id: 'plans', label: t('admin.tabs.plans'), badge: plans.length, icon: Package },
    { id: 'subscriptions', label: t('admin.tabs.subscriptions'), badge: subscriptions.length, icon: KeyRound },
    { id: 'customers', label: t('admin.tabs.customers'), badge: customers.length, icon: Users },
    { id: 'audit', label: t('admin.tabs.audit'), icon: FileText },
  ];

  return (
    <div className="min-h-screen py-6 pb-20 bg-[#F4F6F2] px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Executive Header */}
        <div className="bg-gradient-to-br from-[#0A0E0C] via-[#0F1713] to-[#0A0E0C] text-white rounded-3xl p-5 sm:p-6 border border-white/10 shadow-xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/logo.jpg"
              alt="Fit Station"
              className="w-12 h-12 rounded-2xl bg-white p-0.5 object-cover shrink-0"
            />
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#78C832] animate-pulse" />
                <span className="text-[11px] font-extrabold text-[#78C832]">
                  لوحة إدارة فيت ستيشن • مدير النظام
                </span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold">{t('admin.title')}</h1>
              <div className="text-xs text-neutral-400">{admin.email}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSoundEnabled((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                soundEnabled
                  ? 'bg-[#129442]/25 border border-[#78C832]/40 text-[#78C832]'
                  : 'bg-white/10 text-neutral-400'
              }`}
              title="تنبيه صوتي للأوردرات الجديدة"
            >
              {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              <span className="hidden sm:inline">{soundEnabled ? 'تنبيه شغال' : 'صامت'}</span>
            </button>
            <button
              onClick={() => loadAll()}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 text-[#78C832] ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{pick('تحديث', 'Refresh')}</span>
            </button>
            <button
              onClick={() => setProductModal({ open: true, product: null })}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-xs font-extrabold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{pick('وجبة جديدة', 'New Meal')}</span>
            </button>
            <button
              onClick={logoutAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-red-600 text-xs font-bold cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t('auth.logout')}</span>
            </button>
          </div>
        </div>

        {/* Live New Order Incoming Alert Banner */}
        {newOrderBanner && (
          <div className="p-4 rounded-2xl bg-[#111814] border-2 border-[#78C832] text-white shadow-xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#78C832] text-[#0A0E0C] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>
              <div className="text-xs sm:text-sm">
                <div className="font-extrabold text-[#78C832]">
                  {pick('أوردر جديد وصل الآن! 🔥', 'New Order Just Arrived! 🔥')} ({newOrderBanner.orderNumber})
                </div>
                <div className="text-neutral-300">
                  {newOrderBanner.customerName} • {Number(newOrderBanner.totalAmount)} EGP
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
                <span>{pick('طباعة الريسيت', 'Print Receipt')}</span>
              </button>
              <button
                onClick={() => {
                  setTab('orders');
                  setNewOrderBanner(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
              >
                {pick('عرض الطلب', 'View')}
              </button>
              <button
                onClick={() => setNewOrderBanner(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div className="p-3.5 rounded-2xl bg-[#129442] text-white text-xs font-extrabold shadow-md flex items-center justify-between">
            <span>{feedback}</span>
            <button onClick={() => setFeedback('')} className="p-1 hover:bg-white/15 rounded-lg cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  active
                    ? 'bg-[#111814] text-white shadow-md'
                    : 'bg-white border border-neutral-200 text-[#5A665F] hover:border-[#129442]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#78C832]' : ''}`} />
                <span>{item.label}</span>
                {item.badge !== null && item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      item.alert
                        ? 'bg-amber-400 text-[#0A0E0C]'
                        : active
                        ? 'bg-white/15 text-[#78C832]'
                        : 'bg-[#F4F6F2] text-[#111814]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ==================== OVERVIEW ==================== */}
        {tab === 'overview' && overview && (() => {
          const orderRev = Number(overview.kpis.orderRevenue || 0);
          const subRev = Number(overview.kpis.subscriptionRevenue || 0);
          const totalRev = Math.max(1, orderRev + subRev);
          const orderPct = Math.round((orderRev / totalRev) * 100);
          const subPct = Math.max(0, 100 - orderPct);

          return (
            <div className="space-y-5">
              {/* Today's Live Operational Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-[#129442] to-[#0b6a2e] text-white rounded-3xl p-5 shadow-md">
                  <div className="text-xs font-bold text-[#d9f99d]">مبيعات اليوم (اليوم فقط)</div>
                  <div className="font-display text-3xl font-extrabold mt-1">
                    {todayStats.todayRevenue.toLocaleString()} <span className="text-sm">ج.م</span>
                  </div>
                  <div className="text-xs text-white/80 mt-1">
                    {todayStats.todayOrdersCount} طلب جديد اليوم
                  </div>
                </div>
                <button
                  onClick={() => setTab('orders')}
                  className="bg-white rounded-3xl border border-neutral-200 hover:border-[#129442] p-5 text-start transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#5A665F]">
                    <span>{pick('أوردرات نشطة في المطبخ الآن', 'Active Kitchen Orders')}</span>
                    <Flame className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="font-display text-3xl font-extrabold text-[#111814] mt-1">
                    {todayStats.inKitchen}
                  </div>
                  <div className="text-xs text-[#129442] font-bold mt-1">
                    {pick('اضغط للعرض والطباعة ←', 'Click to manage & print →')}
                  </div>
                </button>
                <div className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-2">
                  <div className="text-xs font-extrabold text-[#111814]">
                    {pick('أكثر الوجبات طلباً 🔥', 'Top Selling Meals 🔥')}
                  </div>
                  {todayStats.topMeals.length > 0 ? (
                    <div className="space-y-1">
                      {todayStats.topMeals.map(([name, cnt], idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs">
                          <span className="text-[#5A665F] truncate">{name}</span>
                          <span className="font-extrabold text-[#129442] shrink-0">{cnt}×</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[#5A665F]">{pick('ستظهر تلقائياً مع الطلبات.', 'Appears as orders come in.')}</div>
                  )}
                </div>
              </div>

              {/* All-Time KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                {[
                  { label: t('admin.kpis.revenue'), val: `${overview.kpis.totalRevenue.toLocaleString()} ج.م`, icon: TrendingUp, target: 'orders', dark: true },
                  { label: t('admin.kpis.pendingPayments'), val: overview.kpis.pendingPayments, icon: AlertCircle, target: 'payments', highlight: overview.kpis.pendingPayments > 0 },
                  { label: t('admin.kpis.orders'), val: overview.kpis.totalOrders, icon: ShoppingBag, target: 'orders' },
                  { label: t('admin.kpis.activeSubs'), val: overview.kpis.activeSubscriptions, icon: KeyRound, target: 'subscriptions' },
                  { label: t('admin.kpis.customers'), val: overview.kpis.totalCustomers, icon: Users, target: 'customers' },
                  { label: t('admin.kpis.expiredSubs'), val: overview.kpis.expiredSubscriptions, icon: Clock, target: 'subscriptions' },
                ].map((k, idx) => {
                  const Icon = k.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => setTab(k.target)}
                      className={`p-5 rounded-3xl border text-start transition-all hover:-translate-y-0.5 cursor-pointer ${
                        k.highlight
                          ? 'bg-amber-50 text-amber-950 border-amber-300 shadow-sm'
                          : k.dark
                          ? 'bg-[#111814] text-white border-[#78C832]/50 shadow-md'
                          : 'bg-white text-[#111814] border-neutral-200 hover:border-[#129442]/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] opacity-75 font-bold">{k.label}</span>
                        <Icon className={`w-4 h-4 ${k.highlight ? 'text-amber-600' : k.dark ? 'text-[#78C832]' : 'text-[#129442]'}`} />
                      </div>
                      <div className={`font-display text-xl sm:text-2xl font-extrabold mt-2.5 ${k.dark ? 'text-[#78C832]' : ''}`}>
                        {k.val}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Revenue Split + Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 bg-white rounded-3xl border border-neutral-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-extrabold text-base text-[#111814]">
                      توزيع الإيرادات (الطلبات الفردية مقابل الاشتراكات)
                    </h3>
                    <span className="text-xs font-extrabold text-[#129442]">
                      {overview.kpis.totalRevenue.toLocaleString()} ج.م
                    </span>
                  </div>
                  <div className="h-3.5 rounded-full overflow-hidden flex bg-neutral-100">
                    <div style={{ width: `${orderPct}%` }} className="bg-[#129442]" />
                    <div style={{ width: `${subPct}%` }} className="bg-[#111814]" />
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-[#129442]/8 border border-[#129442]/15">
                      <div className="text-[#5A665F] font-semibold">
                        إيرادات الطلبات الفردية ({orderPct}%)
                      </div>
                      <div className="font-display text-lg font-extrabold text-[#129442] mt-0.5">
                        {orderRev.toLocaleString()} ج.م
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#F4F6F2] border border-neutral-200">
                      <div className="text-[#5A665F] font-semibold">
                        إيرادات باقات الاشتراك ({subPct}%)
                      </div>
                      <div className="font-display text-lg font-extrabold text-[#111814] mt-0.5">
                        {subRev.toLocaleString()} ج.م
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white rounded-3xl border border-neutral-200 p-6 space-y-3.5">
                  <h3 className="font-display font-extrabold text-base text-[#111814]">
                    {pick('إجراءات سريعة', 'Quick Actions')}
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => setProductModal({ open: true, product: null })}
                      className="p-3.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>{pick('إضافة وجبة', 'Add Meal')}</span>
                    </button>
                    <button
                      onClick={() => setPlanModal({ open: true, plan: null })}
                      className="p-3.5 rounded-2xl bg-[#111814] hover:bg-[#1e2923] text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer"
                    >
                      <Package className="w-4 h-4 text-[#78C832] shrink-0" />
                      <span>{pick('إضافة باقة', 'Add Plan')}</span>
                    </button>
                    <button
                      onClick={() => setTab('payments')}
                      className="p-3.5 rounded-2xl bg-[#F7F8F5] hover:bg-amber-50 border border-neutral-200 text-[#111814] text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{pick('طلبات إنستاباي', 'InstaPay Queue')}</span>
                    </button>
                    <button
                      onClick={handleExportOrdersCsv}
                      className="p-3.5 rounded-2xl bg-[#F7F8F5] hover:bg-emerald-50 border border-neutral-200 text-[#111814] text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4 text-[#129442] shrink-0" />
                      <span>{pick('تصدير CSV', 'Export CSV')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Feed: Pending InstaPay + Latest Orders with Quick Print */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-extrabold text-sm text-[#111814]">
                      {pick('تحويلات اشتراكات إنستاباي المعلقة', 'Pending Subscription Payments')}
                    </h3>
                    <button onClick={() => setTab('payments')} className="text-xs font-bold text-[#129442] hover:underline cursor-pointer">
                      {pick('عرض الكل', 'View all')}
                    </button>
                  </div>
                  {overview.recentPendingPayments?.length ? (
                    <div className="space-y-2.5">
                      {overview.recentPendingPayments.map((p) => (
                        <div key={p.id} className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between gap-3">
                          <div className="text-xs space-y-0.5 min-w-0">
                            <div className="font-extrabold text-[#111814] truncate">{p.user?.fullName}</div>
                            <div className="text-[#5A665F]">
                              {pick(p.plan?.nameAr, p.plan?.nameEn)} • <strong>{Number(p.expectedAmount)} EGP</strong>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {p.proofUploads?.[0] && (
                              <button
                                onClick={() => handleViewProof(p.proofUploads[0].filePath)}
                                className="p-2 rounded-xl bg-white border border-neutral-200 hover:bg-neutral-100 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button onClick={() => handleConfirmPayment(p.id)} className="px-3 py-1.5 rounded-xl bg-[#129442] text-white text-xs font-bold cursor-pointer">
                              {pick('تأكيد', 'Confirm')}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-[#5A665F]">
                      {pick('لا توجد طلبات دفع معلقة حالياً 🎉', 'No pending payments right now 🎉')}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-extrabold text-sm text-[#111814]">
                      {pick('أحدث الطلبات الواردة', 'Latest Incoming Orders')}
                    </h3>
                    <button onClick={() => setTab('orders')} className="text-xs font-bold text-[#129442] hover:underline cursor-pointer">
                      {pick('إدارة الطلبات', 'Manage orders')}
                    </button>
                  </div>
                  {orders.length ? (
                    <div className="space-y-2.5">
                      {orders.slice(0, 5).map((o) => (
                        <div key={o.id} className="p-3.5 rounded-2xl bg-[#F7F8F5] border border-neutral-200/70 flex items-center justify-between gap-3">
                          <div className="text-xs space-y-0.5 min-w-0">
                            <div className="font-extrabold text-[#111814] truncate">
                              <span className="font-mono text-[#129442] me-1.5">{o.orderNumber}</span>
                              {o.customerName}
                            </div>
                            <div className="text-[#5A665F]">
                              {o.items?.length || 0} {pick('أصناف', 'items')} • <strong>{Number(o.totalAmount)} EGP</strong>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => setReceiptOrder(o)}
                              className="p-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white cursor-pointer"
                              title={pick('طباعة الريسيت', 'Print Receipt')}
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border ${ORDER_STATUS_COLORS[o.status] || 'bg-neutral-100'}`}>
                              {ORDER_STATUS_LABELS[o.status] || o.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-[#5A665F]">{pick('لا توجد طلبات بعد.', 'No orders yet.')}</div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ==================== ORDERS (WITH PRINT RECEIPT & INSTAPAY) ==================== */}
        {tab === 'orders' && (() => {
          const filteredOrders = orders.filter((o) => {
            const matchStatus = orderStatusFilter === 'ALL' || o.status === orderStatusFilter;
            if (!matchStatus) return false;
            const q = orderSearch.trim().toLowerCase();
            if (!q) return true;
            return (
              (o.orderNumber || '').toLowerCase().includes(q) ||
              (o.customerName || '').toLowerCase().includes(q) ||
              (o.customerPhone || '').toLowerCase().includes(q)
            );
          });

          return (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder={pick('ابحث برقم الطلب أو العميل أو الهاتف...', 'Search orders...')}
                    className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-neutral-200 text-xs font-medium"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {['ALL', ...ORDER_STATUSES].map((st) => (
                    <button
                      key={st}
                      onClick={() => setOrderStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        orderStatusFilter === st ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F] hover:bg-neutral-200'
                      }`}
                    >
                      {ORDER_STATUS_LABELS[st] || st}
                    </button>
                  ))}
                  <button
                    onClick={handleExportOrdersCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer ms-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير إكسل</span>
                  </button>
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center text-sm text-[#5A665F]">
                  {pick('لا توجد طلبات مطابقة.', 'No matching orders.')}
                </div>
              ) : (
                filteredOrders.map((o) => (
                  <div key={o.id} className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-extrabold text-[#129442]">{o.orderNumber}</span>
                        <span className="font-extrabold text-sm text-[#111814]">{o.customerName}</span>
                        <span className="text-xs text-[#5A665F]" dir="ltr">{o.customerPhone}</span>
                        <a
                          href={toWhatsAppUrl(o.customerPhone, `أهلاً ${o.customerName}، بخصوص طلبك رقم ${o.orderNumber} من فيت ستيشن`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white text-[11px] font-bold transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{pick('واتساب', 'WhatsApp')}</span>
                        </a>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(o)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-extrabold cursor-pointer transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5 text-[#78C832]" />
                          <span>{pick('طباعة الريسيت', 'Print Receipt')}</span>
                        </button>
                        <select
                          value={o.status}
                          onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer ${
                            ORDER_STATUS_COLORS[o.status] || 'border-neutral-300'
                          }`}
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st] || st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="text-xs text-[#5A665F] flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span>📍 {o.deliveryAddress}</span>
                      <span>💳 {PAYMENT_METHOD_LABELS[o.paymentMethod] || o.paymentMethod}</span>
                      {o.instaPayReference && <span>🧾 رقم المرجع: {o.instaPayReference}</span>}
                      <span>🎟️ أرصدة: {o.usedCreditsCount}</span>
                      <span>
                        💰 الإجمالي: <strong className="text-[#111814]">{Number(o.totalAmount)} ج.م</strong>
                      </span>
                      <span className="text-[11px] text-neutral-400">{new Date(o.createdAt).toLocaleString()}</span>
                      {o.instaPayProofPath && (
                        <button
                          type="button"
                          onClick={() => setProofUrl(o.instaPayProofPath)}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#129442]/12 hover:bg-[#129442] text-[#129442] hover:text-white text-[11px] font-extrabold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{pick('عرض إيصال إنستا باي', 'View InstaPay Receipt')}</span>
                        </button>
                      )}
                      {o.status === 'PENDING' && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(o.id, 'CONFIRMED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-[11px] font-bold cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{pick('تأكيد الدفع', 'Confirm')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateOrderStatus(o.id, 'CANCELLED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{pick('رفض', 'Reject')}</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {o.notes && (
                      <div className="text-xs bg-amber-50 border border-amber-200/70 text-amber-900 px-3 py-2 rounded-xl">
                        📝 {o.notes}
                      </div>
                    )}

                    {o.items?.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {o.items.map((it) => (
                          <div key={it.id} className="px-3 py-1.5 rounded-xl bg-[#F4F6F2] border border-neutral-200/70 text-[11px] font-bold text-[#111814]">
                            <span>{it.quantity}× {pick(it.productNameAr, it.productNameEn)}</span>
                            {it.customizations?.length > 0 && (
                              <span className="text-[#129442] ms-1.5">
                                ({it.customizations.map((c) => `${INGREDIENT_LABELS[c.ingredient] || c.ingredient}: ${c.selectedGrams} جم`).join('، ')})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          );
        })()}

        {/* ==================== INSTAPAY PAYMENTS QUEUE ==================== */}
        {tab === 'payments' && (
          <div className="space-y-4">
            {payments.length === 0 ? (
              <div className="bg-white rounded-3xl border border-neutral-200 p-10 text-center text-sm text-[#5A665F]">
                {pick('لا توجد طلبات تحويل إنستاباي حالياً.', 'No InstaPay requests yet.')}
              </div>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="bg-white rounded-3xl border border-neutral-200 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 text-sm">
                    <div className="font-extrabold text-[#111814]">
                      {p.user?.fullName} • <span dir="ltr">{p.customerPhone}</span>
                    </div>
                    <div className="text-xs text-[#5A665F]">
                      {p.user?.email} — {pick(p.plan?.nameAr, p.plan?.nameEn)} (<strong>{Number(p.expectedAmount)} EGP</strong>)
                    </div>
                    <div className="text-xs text-[#5A665F]">
                      {new Date(p.createdAt).toLocaleString()}
                      {p.paymentReference ? ` • Ref: ${p.paymentReference}` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                      p.status === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' : p.status === 'REJECTED' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {SUB_STATUS_LABELS[p.status] || p.status}
                    </span>
                    <a
                      href={toWhatsAppUrl(p.customerPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                    {p.proofUploads?.[0] && (
                      <button onClick={() => handleViewProof(p.proofUploads[0].filePath)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold cursor-pointer">
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t('admin.viewScreenshot')}</span>
                      </button>
                    )}
                    {p.status === 'PENDING_VERIFICATION' && (
                      <>
                        <button onClick={() => handleConfirmPayment(p.id)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-bold cursor-pointer">
                          <Check className="w-4 h-4" />
                          <span>{t('admin.confirmPayment')}</span>
                        </button>
                        <button onClick={() => handleRejectPayment(p.id)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer">
                          <X className="w-4 h-4" />
                          <span>{t('admin.rejectPayment')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* ==================== PRODUCTS + CUSTOM PRICING ==================== */}
        {tab === 'products' && (() => {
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
                <div className="bg-[#0C110E] text-white rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#78C832]">
                    <Scale className="w-4 h-4" />
                    <span>{pick('أسعار إضافات الجرامات (+100 جم):', 'Extra Grams Pricing (+100g):')}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {customPricing.map((cp) => (
                      <button
                        key={cp.id}
                        onClick={() => handleEditCustomPricing(cp)}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-[#129442] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <span>{pick(cp.nameAr, cp.nameEn)}</span>
                        <span className="text-[#78C832] font-extrabold">{Number(cp.pricePer100g)} ج.م</span>
                        <Pencil className="w-3 h-3 opacity-70" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-3xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
                  <div className="relative flex-1 min-w-[200px] max-w-xs">
                    <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder={pick('ابحث عن وجبة...', 'Search meals...')}
                      className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-neutral-200 text-xs font-medium"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => setProductCatFilter('ALL')}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        productCatFilter === 'ALL' ? 'bg-[#111814] text-white' : 'bg-[#F7F8F5] text-[#5A665F] hover:bg-neutral-200'
                      }`}
                    >
                      {pick(`الكل (${products.length})`, `All (${products.length})`)}
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setProductCatFilter(c.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                          productCatFilter === c.id ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F] hover:bg-neutral-200'
                        }`}
                      >
                        {pick(c.nameAr, c.nameEn)}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setProductModal({ open: true, product: null })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{pick('إضافة وجبة جديدة', 'Add New Meal')}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredProducts.map((p) => (
                  <div
                    key={p.id}
                    className={`bg-white rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                      p.isAvailable ? 'border-neutral-200 hover:border-[#129442]/50' : 'border-neutral-200 opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={resolveMealImage(p.images?.[0]?.url)}
                        alt=""
                        className="w-16 h-16 rounded-xl object-cover shrink-0 bg-neutral-900"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-[#111814] truncate">{pick(p.nameAr, p.nameEn)}</span>
                          {p.isFeatured && <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold">★</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="text-[#129442] font-extrabold">{Number(p.price)} ج.م</span>
                          {p.nutrition && (
                            <span className="text-[#5A665F] font-semibold">
                              • {Number(p.nutrition.proteinGrams)} جم بروتين • {p.nutrition.calories} سعرات
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-500 truncate max-w-[260px]">{pick(p.descriptionAr, p.descriptionEn)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => setProductModal({ open: true, product: p })}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{pick('تعديل', 'Edit')}</span>
                      </button>
                      <button
                        onClick={() => handleToggleProduct(p)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          p.isAvailable ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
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

        {/* ==================== PLANS ==================== */}
        {tab === 'plans' && (() => {
          const filteredPlans = plans.filter((pl) => planCycleFilter === 'ALL' || pl.billingCycle === planCycleFilter);
          return (
            <div className="space-y-4">
              <div className="bg-white rounded-3xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'ALL', label: pick(`كل الباقات (${plans.length})`, `All Plans (${plans.length})`) },
                    { id: 'WEEKLY', label: pick('أسبوعي', 'Weekly') },
                    { id: 'MONTHLY', label: pick('شهري', 'Monthly') },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setPlanCycleFilter(f.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                        planCycleFilter === f.id ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F] hover:bg-neutral-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setPlanModal({ open: true, plan: null })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{pick('إضافة باقة جديدة', 'Add New Plan')}</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredPlans.map((pl) => (
                  <div
                    key={pl.id}
                    className={`bg-white rounded-3xl border p-5 flex flex-col justify-between gap-4 ${
                      pl.isActive ? 'border-neutral-200 hover:border-[#129442]/50' : 'border-neutral-200 opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#111814] text-white text-[10px] font-bold">
                            {pl.billingCycle === 'WEEKLY' ? pick('أسبوعي', 'WEEKLY') : pick('شهري', 'MONTHLY')}
                          </span>
                          {pl.isPopular && <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">★ {pick('الأكثر طلباً', 'Popular')}</span>}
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
                      <button
                        onClick={() => setPlanModal({ open: true, plan: pl })}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{pick('تعديل كامل', 'Edit Plan')}</span>
                      </button>
                      <button
                        onClick={() => handleTogglePlan(pl)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          pl.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-neutral-200 text-neutral-600'
                        }`}
                      >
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

        {/* ==================== SUBSCRIPTIONS ==================== */}
        {tab === 'subscriptions' && (() => {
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
              <div className="bg-white rounded-3xl border border-neutral-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder={pick('ابحث بالعميل أو الهاتف أو الباقة...', 'Search subscribers...')}
                    className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-[#F7F8F5] border border-neutral-200 text-xs font-medium"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['ALL', 'ACTIVE', 'PENDING_VERIFICATION', 'EXPIRED', 'REJECTED'].map((st) => (
                    <button
                      key={st}
                      onClick={() => setSubStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        subStatusFilter === st ? 'bg-[#129442] text-white' : 'bg-[#F7F8F5] text-[#5A665F] hover:bg-neutral-200'
                      }`}
                    >
                      {SUB_STATUS_LABELS[st] || st}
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
                            {sub.user?.fullName} <span className="text-xs font-normal text-[#5A665F]" dir="ltr">({sub.user?.phone})</span>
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
                            {pick('الأرصدة المتبقية:', 'Remaining:')} <strong className="text-[#129442] text-sm">{sub.remainingCredits}</strong> / {sub.totalCredits}
                          </span>
                          {daysLeft !== null && (
                            <span className={`text-[11px] font-bold ${daysLeft <= 5 ? 'text-red-600' : 'text-[#5A665F]'}`}>
                              {daysLeft > 0 ? pick(`متبقي ${daysLeft} يوم`, `${daysLeft}d left`) : pick('منتهي', 'Expired')}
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
                          <span>{pick('واتساب', 'WhatsApp')}</span>
                        </a>
                        <div className="flex items-center gap-2">
                          <button onClick={() => setCreditModalSub(sub)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer">
                            <ShieldAlert className="w-3.5 h-3.5 text-[#78C832]" />
                            <span>{t('admin.adjustCredits')}</span>
                          </button>
                          <button onClick={() => handleExtendSub(sub.id)} className="px-3 py-2 rounded-xl border border-neutral-300 hover:border-[#129442] text-xs font-bold cursor-pointer">
                            {pick('تمديد', 'Extend')}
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

        {/* ==================== CUSTOMERS ==================== */}
        {tab === 'customers' && (
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder={pick('ابحث بالاسم أو الهاتف أو البريد...', 'Search customers...')}
                className="w-full ps-10 pe-4 py-2.5 rounded-2xl bg-white border border-neutral-200 text-sm"
              />
            </div>
            <div className="bg-white rounded-3xl border border-neutral-200 overflow-x-auto">
              <table className="w-full text-sm text-start">
                <thead className="bg-[#F7F8F5] text-xs text-[#5A665F]">
                  <tr>
                    <th className="p-4 text-start">{t('auth.fullName')}</th>
                    <th className="p-4 text-start">{t('auth.phone')}</th>
                    <th className="p-4 text-start">{t('auth.email')}</th>
                    <th className="p-4 text-start">{t('dashboard.tabs.orders')}</th>
                    <th className="p-4 text-start">{t('dashboard.remainingCredits')}</th>
                    <th className="p-4 text-end">{pick('إجراءات', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {customers
                    .filter((c) => {
                      const q = customerSearch.trim().toLowerCase();
                      return (
                        !q ||
                        (c.fullName || '').toLowerCase().includes(q) ||
                        (c.phone || '').toLowerCase().includes(q) ||
                        (c.email || '').toLowerCase().includes(q)
                      );
                    })
                    .map((c) => {
                      const activeSub = c.subscriptions?.find((s) => s.status === 'ACTIVE');
                      return (
                        <tr key={c.id} className="hover:bg-[#F7F9F6]">
                          <td className="p-4 font-bold">{c.fullName}</td>
                          <td className="p-4" dir="ltr">{c.phone}</td>
                          <td className="p-4 text-xs text-[#5A665F]">{c.email}</td>
                          <td className="p-4 font-bold">{c._count?.orders || 0}</td>
                          <td className="p-4 font-extrabold text-[#129442]">{activeSub ? activeSub.remainingCredits : 0}</td>
                          <td className="p-4">
                            <div className="flex items-center justify-end gap-2">
                              <a href={toWhatsAppUrl(c.phone)} target="_blank" rel="noopener noreferrer" className="p-2 rounded-xl bg-[#25D366]/15 text-[#128C7E] hover:bg-[#25D366] hover:text-white">
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button onClick={() => setSelectedCustomerId(c.id)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#111814] hover:bg-[#129442] text-white text-xs font-bold cursor-pointer">
                                <Eye className="w-3.5 h-3.5" />
                                <span>{pick('التفاصيل', 'Profile')}</span>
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

        {/* ==================== AUDIT LOGS ==================== */}
        {tab === 'audit' && (
          <div className="bg-white rounded-3xl border border-neutral-200 overflow-x-auto">
            <div className="p-4 border-b border-neutral-100 text-xs font-bold text-[#129442]">{t('admin.auditImmutable')}</div>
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
          <img src={proofUrl} alt="InstaPay Receipt" className="max-h-[85vh] max-w-full rounded-2xl shadow-2xl" />
        </div>
      )}
      {creditModalSub && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleAdjustCredits} className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-extrabold text-lg">{t('admin.adjustCredits')}</h3>
              <button type="button" onClick={() => setCreditModalSub(null)} className="p-1.5 rounded-lg hover:bg-neutral-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs text-[#5A665F]">
              {creditModalSub.user?.fullName} — الرصيد الحالي: <strong>{creditModalSub.remainingCredits}</strong>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{pick('مقدار التعديل (+ للإضافة أو - للخصم)', 'Adjustment (+ to add, - to deduct)')}</label>
              <input type="number" required value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{pick('السبب (يُسجل في سجل التدقيق)', 'Reason (Immutable Audit Log)')}</label>
              <input type="text" required minLength={3} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-red-700 mb-1">{t('admin.reenterPassword')}</label>
              <input type="password" required value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-red-300 text-sm" />
            </div>
            {adjustError && <div className="text-xs font-bold text-red-600">{adjustError}</div>}
            <button type="submit" className="w-full py-3 rounded-2xl bg-[#129442] text-white font-bold text-sm cursor-pointer">
              {pick('تأكيد التعديل الأمني', 'Authorize Credit Adjustment')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
