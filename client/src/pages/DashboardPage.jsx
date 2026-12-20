import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertTriangle, Bell, Calendar, CheckCircle2, Clock, CreditCard, LogOut, Package, User, Utensils } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import MealCard from '../components/MealCard';
import MealDetailModal from '../components/MealDetailModal';

export default function DashboardPage() {
  const { t, pick } = useI18n();
  const {
    user,
    token,
    loading,
    isAuthenticated,
    activeSubscription,
    daysRemaining,
    subscriptions,
    paymentRequests,
    notifications,
    unreadNotificationsCount,
    markAllNotificationsRead,
    logout,
    refreshCustomer,
  } = useAuth();

  const [tab, setTab] = useState('overview');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [pricingList, setPricingList] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfileName(user.fullName);
    setProfilePhone(user.phone);
  }, [user]);

  useEffect(() => {
    if (!token) return;
    Promise.all([api.getMyOrders(token), api.getProducts(), api.getCustomizationPricing()])
      .then(([oRes, pRes, prRes]) => {
        setOrders(oRes.orders || []);
        setProducts(pRes.products || []);
        setPricingList(prRes.pricing || []);
      })
      .catch(() => {});
  }, [token]);

  // Auto-clear unread notification badge as soon as customer opens their profile
  useEffect(() => {
    if (isAuthenticated && unreadNotificationsCount > 0) {
      markAllNotificationsRead();
    }
  }, [isAuthenticated, unreadNotificationsCount, markAllNotificationsRead]);

  if (loading) {
    return <div className="min-h-screen pt-32 text-center text-sm">Loading...</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    await api.updateProfile(token, { fullName: profileName, phone: profilePhone });
    await refreshCustomer();
    setProfileMsg(t('dashboard.saved'));
  };

  const tabs = [
    { id: 'overview', label: t('dashboard.tabs.overview'), icon: CreditCard },
    { id: 'subscription', label: t('dashboard.tabs.subscription'), icon: Calendar },
    { id: 'orderMeals', label: t('dashboard.tabs.orderMeals'), icon: Utensils },
    { id: 'orders', label: t('dashboard.tabs.orders'), icon: Package },
    { id: 'profile', label: t('dashboard.tabs.profile'), icon: User },
  ];

  return (
    <div className="min-h-screen pt-24 pb-20 bg-[#F7F8F5] px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-[#0A0E0C] text-white p-6 rounded-3xl">
          <div>
            <div className="text-xs text-[#78C832] font-bold">{t('dashboard.title')}</div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold mt-0.5">{user.fullName}</h1>
            <p className="text-xs text-neutral-400 mt-1">{user.email} • {user.phone}</p>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-red-600/80 text-xs font-bold cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('auth.logout')}</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#129442] text-white'
                    : 'bg-white border border-neutral-200 text-[#5A665F] hover:border-[#129442]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white rounded-3xl border border-neutral-200 p-6">
                <div className="text-xs font-bold text-[#5A665F]">{t('dashboard.remainingCredits')}</div>
                <div className="font-display text-4xl font-extrabold text-[#129442] mt-2">
                  {activeSubscription ? activeSubscription.remainingCredits : 0}
                </div>
                <div className="text-xs text-[#5A665F] mt-1">
                  {activeSubscription
                    ? pick(activeSubscription.plan?.nameAr, activeSubscription.plan?.nameEn)
                    : t('dashboard.noActiveSub')}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-neutral-200 p-6">
                <div className="text-xs font-bold text-[#5A665F] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#129442]" />
                  <span>{t('dashboard.daysRemaining')}</span>
                </div>
                <div className="font-display text-4xl font-extrabold text-[#111814] mt-2">
                  {daysRemaining}
                </div>
                <div className="text-xs text-[#5A665F] mt-1">
                  {activeSubscription?.expiresAt
                    ? `${t('dashboard.expiresOn')}: ${new Date(activeSubscription.expiresAt).toLocaleDateString()}`
                    : '—'}
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-neutral-200 p-6">
                <div className="text-xs font-bold text-[#5A665F]">{t('dashboard.tabs.orders')}</div>
                <div className="font-display text-4xl font-extrabold text-[#111814] mt-2">
                  {orders.length}
                </div>
                {!activeSubscription && (
                  <Link
                    to="/subscriptions"
                    className="inline-block mt-2 text-xs font-bold text-[#129442] underline"
                  >
                    {t('dashboard.explorePlans')}
                  </Link>
                )}
              </div>
            </div>

            {/* Notifications */}
            {notifications.length > 0 && (
              <div className="bg-white rounded-3xl border border-neutral-200 p-6 space-y-3">
                <div className="flex items-center gap-2 font-bold text-sm text-[#111814]">
                  <Bell className="w-4 h-4 text-[#129442]" />
                  <span>{t('dashboard.notifications')}</span>
                </div>
                <div className="space-y-2.5">
                  {notifications.slice(0, 8).map((n) => {
                    const isRejected = n.type === 'PAYMENT_REJECTED';
                    const isApproved = n.type === 'SUBSCRIPTION_ACTIVATED';
                    const isPending = n.type === 'PAYMENT_PENDING';

                    const cardStyle = isRejected
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : isApproved
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : isPending
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-white border-neutral-200 text-[#111814]';

                    const titleStyle = isRejected
                      ? 'text-red-700'
                      : isApproved
                      ? 'text-[#0B6A2E]'
                      : isPending
                      ? 'text-amber-800'
                      : 'text-[#111814]';

                    const msgStyle = isRejected
                      ? 'text-red-700 font-semibold'
                      : isApproved
                      ? 'text-emerald-800 font-medium'
                      : isPending
                      ? 'text-amber-800 font-medium'
                      : 'text-[#5A665F]';

                    return (
                      <div key={n.id} className={`p-4 rounded-2xl text-xs space-y-1 border ${cardStyle}`}>
                        <div className={`font-extrabold flex items-center gap-1.5 ${titleStyle}`}>
                          {isRejected && <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />}
                          {isApproved && <CheckCircle2 className="w-4 h-4 text-[#129442] shrink-0" />}
                          {isPending && <Clock className="w-4 h-4 text-amber-600 shrink-0" />}
                          <span>{pick(n.titleAr, n.titleEn)}</span>
                        </div>
                        <div className={`leading-relaxed ${msgStyle}`}>
                          {pick(n.messageAr, n.messageEn)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MY SUBSCRIPTION */}
        {tab === 'subscription' && (
          <div className="space-y-6">
            {activeSubscription ? (
              <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 grid grid-cols-2 sm:grid-cols-4 gap-5">
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.activePlan')}</div>
                  <div className="font-bold text-base mt-1">
                    {pick(activeSubscription.plan?.nameAr, activeSubscription.plan?.nameEn)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.totalCredits')}</div>
                  <div className="font-extrabold text-xl mt-1">{activeSubscription.totalCredits}</div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.usedCredits')}</div>
                  <div className="font-extrabold text-xl mt-1">{activeSubscription.usedCredits}</div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.remainingCredits')}</div>
                  <div className="font-extrabold text-xl text-[#129442] mt-1">
                    {activeSubscription.remainingCredits}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.purchasedAt')}</div>
                  <div className="text-sm font-semibold mt-1">
                    {new Date(activeSubscription.purchasedAt).toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.activatedAt')}</div>
                  <div className="text-sm font-semibold mt-1">
                    {activeSubscription.activatedAt
                      ? new Date(activeSubscription.activatedAt).toLocaleDateString()
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.expiresOn')}</div>
                  <div className="text-sm font-semibold mt-1">
                    {activeSubscription.expiresAt
                      ? new Date(activeSubscription.expiresAt).toLocaleDateString()
                      : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5A665F]">{t('dashboard.status')}</div>
                  <span className="inline-flex mt-1 px-3 py-0.5 rounded-full bg-[#129442]/15 text-[#129442] text-xs font-extrabold">
                    {activeSubscription.status}
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-neutral-200 p-8 text-center space-y-3">
                <p className="text-sm font-bold">{t('dashboard.noActiveSub')}</p>
                <Link
                  to="/subscriptions"
                  className="inline-flex px-6 py-3 rounded-2xl bg-[#129442] text-white text-sm font-bold"
                >
                  {t('dashboard.explorePlans')}
                </Link>
              </div>
            )}

            {/* Payment Requests Status */}
            <div className="bg-white rounded-3xl border border-neutral-200 p-6 space-y-4">
              <h3 className="font-display font-bold text-lg">{t('dashboard.pendingPayments')}</h3>
              {paymentRequests.length === 0 ? (
                <p className="text-xs text-[#5A665F]">—</p>
              ) : (
                <div className="space-y-3">
                  {paymentRequests.map((pr) => {
                    const isRej = pr.status === 'REJECTED';
                    const isConf = pr.status === 'CONFIRMED';
                    const isPend = pr.status === 'PENDING_VERIFICATION';
                    return (
                      <div
                        key={pr.id}
                        className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl text-sm border ${
                          isRej
                            ? 'bg-red-50 border-red-200'
                            : isConf
                            ? 'bg-emerald-50 border-emerald-200'
                            : isPend
                            ? 'bg-amber-50 border-amber-200'
                            : 'bg-white border-neutral-200'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div
                            className={`font-bold ${
                              isRej ? 'text-red-800' : isConf ? 'text-[#0B6A2E]' : isPend ? 'text-amber-900' : ''
                            }`}
                          >
                            {pick(pr.plan?.nameAr, pr.plan?.nameEn)}
                          </div>
                          <div
                            className={`text-xs ${
                              isRej ? 'text-red-700' : isConf ? 'text-emerald-800' : isPend ? 'text-amber-800' : 'text-[#5A665F]'
                            }`}
                          >
                            {Number(pr.expectedAmount)} {t('brand.currency')} •{' '}
                            {new Date(pr.createdAt).toLocaleDateString()}
                          </div>
                          {isRej && pr.rejectionReason && (
                            <div className="text-xs font-bold text-red-700 pt-0.5">
                              {pick('سبب الرفض:', 'Reason:')} {pr.rejectionReason}
                            </div>
                          )}
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                            isConf
                              ? 'bg-[#129442] text-white'
                              : isRej
                              ? 'bg-red-600 text-white'
                              : 'bg-amber-400 text-amber-950'
                          }`}
                        >
                          {pr.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ORDER MEALS USING CREDITS */}
        {tab === 'orderMeals' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p) => (
              <MealCard key={p.id} product={p} onOpenDetails={(prod) => setSelectedProduct(prod)} />
            ))}
          </div>
        )}

        {/* ORDER HISTORY */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-neutral-200 p-8 text-center text-sm text-[#5A665F]">
                —
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-mono font-extrabold text-sm text-[#129442]">
                      {order.orderNumber}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[#5A665F]">{new Date(order.createdAt).toLocaleString()}</span>
                      <span className="px-2.5 py-1 rounded-full bg-[#111814] text-white font-bold">
                        {order.status}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1 text-xs sm:text-sm">
                    {order.items?.map((i) => (
                      <div key={i.id} className="flex justify-between">
                        <span>
                          {i.quantity}x {pick(i.productNameAr, i.productNameEn)}
                        </span>
                        <span className="font-semibold">
                          {Number(i.lineTotal)} {t('brand.currency')}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-neutral-100 flex justify-between text-sm font-extrabold">
                    <span>
                      {order.usedCreditsCount > 0
                        ? `${t('cart.creditsDeducted')}: ${order.usedCreditsCount}`
                        : t('cart.total')}
                    </span>
                    <span className="text-[#129442]">
                      {Number(order.totalAmount)} {t('brand.currency')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* PROFILE */}
        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-lg bg-white rounded-3xl border border-neutral-200 p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-bold mb-1">{t('auth.fullName')}</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">{t('auth.phone')}</label>
              <input
                type="tel"
                required
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            {profileMsg && <div className="text-xs font-bold text-[#129442]">{profileMsg}</div>}
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-bold text-sm cursor-pointer"
            >
              {t('dashboard.saveProfile')}
            </button>
          </form>
        )}
      </div>

      <MealDetailModal
        product={selectedProduct}
        pricingList={pricingList}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
