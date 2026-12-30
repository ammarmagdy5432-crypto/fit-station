import React from 'react';
import { Printer, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

const INGREDIENT_AR = {
  RICE: 'أرز',
  CHICKEN: 'دجاج',
  BEEF: 'لحم',
  VEGETABLES: 'خضار',
  FRIES: 'بطاطس',
};

const PAYMENT_METHOD_AR = {
  INSTAPAY: 'إنستا باي',
  CASH_ON_DELIVERY: 'دفع عند الاستلام',
  SUBSCRIPTION_CREDITS: 'رصيد اشتراك',
  MIXED_CREDITS_AND_CASH: 'رصيد اشتراك + إضافات',
};

export default function OrderReceiptModal({ order, onClose }) {
  const { pick } = useI18n();
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border border-neutral-200 my-auto">
        {/* Top Modal Controls (hidden on print) */}
        <div className="no-print bg-[#0A0E0C] text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <Printer className="w-4 h-4 text-[#78C832]" />
            <span>{pick('معاينة وطباعة الإيصال', 'Order Receipt Preview')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable 80mm Thermal Receipt */}
        <div id="printable-order-receipt" className="p-6 text-[#111814] space-y-4 text-xs leading-relaxed">
          {/* Header */}
          <div className="text-center space-y-1 border-b border-dashed border-neutral-400 pb-3">
            <img
              src="/assets/logo.jpg"
              alt="Fit Station"
              className="w-12 h-12 rounded-xl mx-auto object-cover border border-neutral-200"
            />
            <div className="font-display text-lg font-extrabold tracking-wide">مطبخ فيت ستيشن</div>
            <div className="text-[11px] text-neutral-600">وجبات صحية • مصر • 01147179049</div>
          </div>

          {/* Order Meta */}
          <div className="space-y-1 border-b border-dashed border-neutral-400 pb-3">
            <div className="flex items-center justify-between text-sm font-extrabold">
              <span>{pick('رقم الطلب:', 'Order #:')}</span>
              <span dir="ltr" className="font-mono text-base">{order.orderNumber}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-neutral-600">
              <span>{pick('التاريخ:', 'Date:')}</span>
              <span dir="ltr">{new Date(order.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-neutral-600">طريقة الدفع:</span>
              <span className="font-bold">{PAYMENT_METHOD_AR[order.paymentMethod] || order.paymentMethod}</span>
            </div>
            {order.instaPayReference && (
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-600">رقم عملية إنستا باي:</span>
                <span dir="ltr" className="font-mono font-bold">{order.instaPayReference}</span>
              </div>
            )}
          </div>

          {/* Customer Details */}
          <div className="space-y-1 border-b border-dashed border-neutral-400 pb-3">
            <div>
              <strong>{pick('العميل:', 'Customer:')}</strong> {order.customerName}
            </div>
            <div>
              <strong>{pick('الهاتف:', 'Phone:')}</strong>{' '}
              <span dir="ltr" className="font-mono">{order.customerPhone}</span>
            </div>
            <div>
              <strong>{pick('العنوان:', 'Address:')}</strong> {order.deliveryAddress}
            </div>
            {order.notes && (
              <div className="p-2 rounded-lg bg-neutral-100 border border-neutral-300 font-bold mt-1">
                {pick('ملاحظات:', 'Notes:')} {order.notes}
              </div>
            )}
          </div>

          {/* Items Table */}
          <div className="space-y-2 border-b border-dashed border-neutral-400 pb-3">
            <div className="font-extrabold text-[11px] uppercase tracking-wider text-neutral-600">
              {pick('تفاصيل الوجبات', 'Order Items')}
            </div>
            {(order.items || []).map((it) => (
              <div key={it.id} className="space-y-0.5">
                <div className="flex items-start justify-between gap-2 font-bold">
                  <span>
                    {it.quantity}× {pick(it.productNameAr, it.productNameEn)}
                  </span>
                  <span className="shrink-0 font-mono">
                    {it.paidWithCredit
                      ? pick('رصيد', 'Credit') +
                        (Number(it.customizationExtraCost) > 0 ? ` +${Number(it.customizationExtraCost)}` : '')
                      : `${Number(it.lineTotal)} ج.م`}
                  </span>
                </div>
                {it.customizations?.length > 0 && (
                  <div className="text-[10.5px] text-neutral-600 ps-3">
                    {it.customizations
                      .map((c) => `${INGREDIENT_AR[c.ingredient] || c.ingredient}: ${c.selectedGrams}g`)
                      .join(' • ')}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="space-y-1.5">
            {Number(order.usedCreditsCount || 0) > 0 && (
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span>{pick('أرصدة اشتراك مخصومة:', 'Credits Used:')}</span>
                <span>{order.usedCreditsCount} {pick('وجبة', 'meals')}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-[11px] text-neutral-600">
              <span>إجمالي الوجبات:</span>
              <span>{Number(order.mealSubtotal || 0)} ج.م</span>
            </div>
            {Number(order.customizationTotal || 0) > 0 && (
              <div className="flex items-center justify-between text-[11px] text-neutral-600">
                <span>إضافات الجرامات / البطاطس:</span>
                <span>+{Number(order.customizationTotal)} ج.م</span>
              </div>
            )}
            <div className="flex items-center justify-between text-base font-extrabold pt-2 border-t border-neutral-800">
              <span>الإجمالي المطلوب:</span>
              <span className="font-mono">{Number(order.totalAmount)} ج.م</span>
            </div>
          </div>

          <div className="text-center text-[10px] text-neutral-500 pt-2 border-t border-dashed border-neutral-300">
            {pick('شكراً لاختيارك فيت ستيشن — نتمنى لكم وجبة صحية وهنيئة 💚', 'Thank you for choosing Fit Station 💚')}
          </div>
        </div>

        {/* Print Action Footer (hidden on print) */}
        <div className="no-print p-4 bg-[#F7F8F5] border-t border-neutral-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold text-[#5A665F] hover:bg-neutral-100 cursor-pointer"
          >
            {pick('إغلاق', 'Close')}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-extrabold cursor-pointer shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>{pick('طباعة الإيصال الآن', 'Print Receipt')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
