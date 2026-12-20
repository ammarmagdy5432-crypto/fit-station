import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, MessageCircle, ShoppingBag } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api, WHATSAPP_NUMBER } from '../lib/api';

export default function CheckoutPage() {
  const { t, pick } = useI18n();
  const { items, totalMeals, mealSubtotal, customizationTotal, totalAmount, clearCart } = useCart();
  const { user, token, activeSubscription, refreshCustomer } = useAuth();

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [useCredits, setUseCredits] = useState(
    Boolean(activeSubscription && activeSubscription.remainingCredits >= totalMeals && totalMeals > 0)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const canUseCredits = Boolean(
    activeSubscription && activeSubscription.remainingCredits >= totalMeals && totalMeals > 0
  );

  const effectiveCredits = canUseCredits && useCredits ? totalMeals : 0;
  const cashDue = effectiveCredits > 0 ? customizationTotal : totalAmount;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (items.length === 0) return;
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        customerName,
        customerPhone,
        deliveryAddress,
        notes,
        useSubscriptionCredits: Boolean(effectiveCredits > 0),
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          friesSize: item.friesSize || 'NONE',
          ...(item.riceType ? { riceType: item.riceType } : {}),
          customizations: (item.customizations || []).map((c) => ({
            ingredient: c.ingredient,
            selectedGrams: c.selectedGrams,
          })),
        })),
      };

      const res = await api.createOrder(payload, token || undefined);
      setConfirmedOrder(res.order);
      clearCart();
      if (token) await refreshCustomer();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waText = encodeURIComponent(
      `Hello Fit Station! Order #${confirmedOrder.orderNumber} (${confirmedOrder.customerName})`
    );
    return (
      <div className="min-h-screen pt-28 pb-20 bg-[#F7F8F5] px-4">
        <div className="max-w-xl mx-auto bg-white rounded-3xl border border-neutral-200 p-8 text-center space-y-6 shadow-sm">
          <CheckCircle2 className="w-16 h-16 text-[#129442] mx-auto" />
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-extrabold text-[#111814]">
              {t('checkout.confirmedTitle')}
            </h1>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F7F8F5] border border-neutral-200 text-sm font-bold">
              <span>{t('checkout.orderNumber')}:</span>
              <span dir="ltr" className="font-mono text-[#129442]">{confirmedOrder.orderNumber}</span>
            </div>
          </div>

          <div className="text-start bg-[#F7F8F5] rounded-2xl p-4 space-y-2 text-sm">
            {confirmedOrder.items?.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  {item.quantity}x {pick(item.productNameAr, item.productNameEn)}
                </span>
                <span className="font-bold">
                  {item.paidWithCredit
                    ? pick('رصيد اشتراك', '1 Credit') +
                      (Number(item.customizationExtraCost) > 0
                        ? ` + ${Number(item.customizationExtraCost)} ${t('brand.currency')}`
                        : '')
                    : `${Number(item.lineTotal)} ${t('brand.currency')}`}
                </span>
              </div>
            ))}
            <div className="pt-2 border-t border-neutral-200 flex justify-between font-extrabold text-base">
              <span>{t('cart.cashDue')}</span>
              <span className="text-[#129442]">
                {Number(confirmedOrder.totalAmount)} {t('brand.currency')}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#25D366] hover:bg-[#20bd5b] text-white font-bold text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t('checkout.whatsappFollow')}</span>
            </a>
            <Link
              to={user ? '/dashboard' : '/'}
              className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-[#111814] hover:bg-[#129442] text-white font-bold text-sm"
            >
              {user ? t('checkout.viewDashboard') : t('checkout.backHome')}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-28 pb-20 bg-[#F7F8F5] px-4">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-5 shadow-sm"
        >
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111814]">
              {t('checkout.title')}
            </h1>
            {!user && <p className="text-xs sm:text-sm text-[#5A665F] mt-1">{t('checkout.guestNote')}</p>}
          </div>

          {/* Subscription Credit Redemption Toggle */}
          {activeSubscription && (
            <div className="p-4 rounded-2xl bg-[#129442]/10 border border-[#129442]/30 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0B6A2E]">
                  <CreditCard className="w-4 h-4" />
                  <span>{t('cart.useCreditsToggle')}</span>
                </div>
                <input
                  type="checkbox"
                  checked={canUseCredits && useCredits}
                  disabled={!canUseCredits}
                  onChange={(e) => setUseCredits(e.target.checked)}
                  className="w-5 h-5 accent-[#129442] cursor-pointer"
                />
              </div>
              <div className="text-xs text-[#0B6A2E]">
                {t('cart.creditsAvailable')}: <strong>{activeSubscription.remainingCredits}</strong> •{' '}
                {pick('الوجبات في السلة', 'Meals in cart')}: <strong>{totalMeals}</strong>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1.5">
                {t('checkout.fullName')}
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1.5">
                {t('checkout.phone')}
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="01xxxxxxxxx"
                className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111814] mb-1.5">
              {t('checkout.address')}
            </label>
            <textarea
              required
              rows={3}
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#111814] mb-1.5">
              {t('checkout.notes')}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-[#129442]"
            />
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || items.length === 0}
            className="w-full py-4 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] disabled:opacity-50 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {submitting ? t('checkout.placing') : t('checkout.placeOrder')}
          </button>
        </form>

        {/* Order Summary */}
        <aside className="lg:col-span-5 bg-white rounded-3xl border border-neutral-200 p-6 space-y-5 h-fit shadow-sm">
          <div className="flex items-center gap-2 font-display font-extrabold text-lg text-[#111814]">
            <ShoppingBag className="w-5 h-5 text-[#129442]" />
            <span>{t('cart.title')}</span>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <p className="text-sm text-[#5A665F]">{t('cart.empty')}</p>
              <Link to="/" className="inline-flex px-5 py-2.5 rounded-xl bg-[#111814] text-white text-xs font-bold">
                {t('cart.browseMenu')}
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-3 divide-y divide-neutral-100">
                {items.map((item) => (
                  <div key={item.signature} className="pt-3 first:pt-0 flex justify-between gap-3 text-sm">
                    <div>
                      <div className="font-bold text-[#111814]">
                        {item.quantity}x {pick(item.nameAr, item.nameEn)}
                      </div>
                      {item.friesSize && item.friesSize !== 'NONE' && (
                        <div className="text-[11px] font-bold text-[#129442] mt-0.5">
                          {item.friesSize === 'LARGE'
                            ? pick('+ بطاطس إير فراير (كبير) — 55 ج.م', '+ Air-Fried Fries (Large) — 55 EGP')
                            : pick('+ بطاطس إير فراير (صغير) — 35 ج.م', '+ Air-Fried Fries (Small) — 35 EGP')}
                        </div>
                      )}
                      {item.customizations?.length > 0 && (
                        <div className="text-[11px] text-[#5A665F] mt-0.5">
                          {item.customizations
                            .map((c) => `${t(`customizer.ingredients.${c.ingredient}`)} ${c.selectedGrams}g`)
                            .join(' • ')}
                        </div>
                      )}
                    </div>
                    <div className="font-bold shrink-0">
                      {((item.unitPrice + item.extraPerUnit) * item.quantity).toFixed(0)} {t('brand.currency')}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-neutral-200 space-y-2 text-sm">
                <div className="flex justify-between text-[#5A665F]">
                  <span>{t('cart.mealSubtotal')}</span>
                  <span>{effectiveCredits > 0 ? 0 : mealSubtotal} {t('brand.currency')}</span>
                </div>
                {effectiveCredits > 0 && (
                  <div className="flex justify-between text-[#129442] font-bold">
                    <span>{t('cart.creditsDeducted')}</span>
                    <span>-{effectiveCredits} {t('subscriptions.meals')}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#5A665F]">
                  <span>{t('cart.customizations')}</span>
                  <span>{customizationTotal} {t('brand.currency')}</span>
                </div>
                <div className="flex justify-between text-lg font-extrabold text-[#111814] pt-2 border-t border-neutral-200">
                  <span>{t('cart.cashDue')}</span>
                  <span className="text-[#129442]">
                    {cashDue} {t('brand.currency')}
                  </span>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
