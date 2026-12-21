import React, { useEffect, useState } from 'react';
import { Loader2, MessageCircle, ShoppingBag, User, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { api } from '../lib/api';

function toWhatsAppLink(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  const intl = digits.startsWith('0') ? `2${digits}` : digits;
  return `https://wa.me/${intl}`;
}

export default function AdminCustomerModal({ customerId, token, onClose }) {
  const { pick } = useI18n();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .adminCustomerDetail(token, customerId)
      .then((res) => {
        if (active) setCustomer(res.customer || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customerId, token]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-neutral-200">
        <div className="sticky top-0 z-10 bg-[#0A0E0C] text-white px-6 py-4 flex items-center justify-between rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#129442]/20 border border-[#78C832]/30 flex items-center justify-center text-[#78C832]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#78C832] uppercase tracking-wider">
                {pick('ملف العميل', 'Customer Profile')}
              </div>
              <h3 className="font-display text-lg font-extrabold">
                {customer?.fullName || pick('جاري التحميل...', 'Loading...')}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="py-12 flex items-center justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-[#129442]" />
            </div>
          ) : !customer ? (
            <div className="py-10 text-center text-sm text-[#5A665F]">
              {pick('لم يتم العثور على بيانات العميل', 'Customer not found')}
            </div>
          ) : (
            <>
              {/* Contact & Quick WhatsApp */}
              <div className="bg-[#F7F9F6] rounded-2xl p-4 border border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 text-xs">
                  <div className="font-extrabold text-sm text-[#111814]">{customer.fullName}</div>
                  <div className="text-[#5A665F]" dir="ltr">
                    {customer.phone} • {customer.email}
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    {pick('تاريخ التسجيل:', 'Joined:')} {new Date(customer.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <a
                  href={toWhatsAppLink(customer.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-white text-xs font-bold"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{pick('تواصل واتساب', 'WhatsApp')}</span>
                </a>
              </div>

              {/* Subscriptions */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#129442]">
                  {pick(`الاشتراكات (${customer.subscriptions?.length || 0})`, `Subscriptions (${customer.subscriptions?.length || 0})`)}
                </h4>
                {customer.subscriptions?.length ? (
                  <div className="space-y-2">
                    {customer.subscriptions.map((sub) => (
                      <div
                        key={sub.id}
                        className="p-3.5 rounded-2xl border border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-bold text-[#111814]">
                            {pick(sub.plan?.nameAr, sub.plan?.nameEn)}
                          </div>
                          <div className="text-[#5A665F]">
                            {pick('الرصيد:', 'Credits:')} <strong className="text-[#129442]">{sub.remainingCredits}</strong> / {sub.totalCredits}
                            {sub.expiresAt ? ` • ${pick('ينتهي:', 'Expires:')} ${new Date(sub.expiresAt).toLocaleDateString()}` : ''}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            sub.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : sub.status === 'PENDING_VERIFICATION'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-neutral-200 text-neutral-700'
                          }`}
                        >
                          {sub.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[#5A665F]">{pick('لا توجد اشتراكات بعد.', 'No subscriptions yet.')}</div>
                )}
              </div>

              {/* Orders History */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#129442] flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{pick(`الطلبات السابقة (${customer.orders?.length || 0})`, `Order History (${customer.orders?.length || 0})`)}</span>
                </h4>
                {customer.orders?.length ? (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {customer.orders.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-3.5 rounded-2xl bg-[#F7F8F5] border border-neutral-200/80 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-extrabold text-[#129442]">{ord.orderNumber}</span>
                          <span className="font-extrabold text-[#111814]">{Number(ord.totalAmount)} EGP</span>
                        </div>
                        <div className="text-[11px] text-[#5A665F]">
                          {ord.status} • {new Date(ord.createdAt).toLocaleString()}
                        </div>
                        {ord.items?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {ord.items.map((it) => (
                              <span key={it.id} className="px-2 py-0.5 rounded-lg bg-white border border-neutral-200 text-[10px] font-bold">
                                {it.quantity}× {pick(it.productNameAr, it.productNameEn)}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-[#5A665F]">{pick('لا توجد طلبات بعد.', 'No orders yet.')}</div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
