import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function CartDrawer() {
  const { t, pick, isRTL } = useI18n();
  const {
    items,
    isDrawerOpen,
    setIsDrawerOpen,
    updateQuantity,
    removeItem,
    mealSubtotal,
    customizationTotal,
    totalAmount,
  } = useCart();
  const { activeSubscription } = useAuth();
  const navigate = useNavigate();

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={() => setIsDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-end"
        >
          <motion.div
            initial={{ x: isRTL ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isRTL ? '-100%' : '100%' }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="p-5 border-b border-neutral-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#129442]" />
                <h3 className="font-display font-extrabold text-lg text-[#111814]">{t('cart.title')}</h3>
              </div>
              <button
                onClick={() => setIsDrawerOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Active Credit Banner */}
            {activeSubscription && (
              <div className="px-5 py-3 bg-[#129442]/10 border-b border-[#129442]/20 text-xs font-bold text-[#0B6A2E] flex items-center justify-between">
                <span>{t('cart.creditsAvailable')}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#129442] text-white">
                  {activeSubscription.remainingCredits}
                </span>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {items.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <ShoppingBag className="w-12 h-12 text-neutral-300 mx-auto" />
                  <div className="font-bold text-[#111814]">{t('cart.empty')}</div>
                  <p className="text-xs text-[#5A665F]">{t('cart.emptyHint')}</p>
                  <button
                    onClick={() => {
                      setIsDrawerOpen(false);
                      navigate('/menu');
                    }}
                    className="inline-flex px-5 py-2.5 rounded-xl bg-[#129442] text-white text-xs font-bold cursor-pointer"
                  >
                    {t('cart.browseMenu')}
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.signature}
                    className="flex gap-3.5 p-3.5 rounded-2xl bg-[#F7F8F5] border border-neutral-200/70"
                  >
                    <img
                      src={item.image}
                      alt={pick(item.nameAr, item.nameEn)}
                      className="w-18 h-18 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-sm text-[#111814] truncate">
                          {pick(item.nameAr, item.nameEn)}
                        </h4>
                        <button
                          onClick={() => removeItem(item.signature)}
                          className="text-neutral-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {(item.customizations?.length > 0 ||
                        (item.friesSize && item.friesSize !== 'NONE') ||
                        item.riceType) && (
                        <div className="flex flex-wrap gap-1">
                          {item.riceType && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-bold">
                              {item.riceType === 'BASMATI'
                                ? pick('أرز بسمتي', 'Basmati Rice')
                                : pick('أرز أبيض', 'White Rice')}
                            </span>
                          )}
                          {item.friesSize && item.friesSize !== 'NONE' && (
                            <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#129442]/12 border border-[#129442]/25 text-[#0B6A2E] font-bold">
                              {pick(
                                `بطاطس إير فراير (${item.friesGrams || 200} جم) +${item.friesPrice ?? 55}`,
                                `Air-Fried Fries (${item.friesGrams || 200}g) +${item.friesPrice ?? 55}`
                              )}
                            </span>
                          )}
                          {item.customizations?.map((c, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] px-2 py-0.5 rounded-md bg-white border border-neutral-200 text-[#5A665F]"
                            >
                              {t(`customizer.ingredients.${c.ingredient}`)}: {c.selectedGrams}g
                              {c.extraPrice > 0 ? ` (+${c.extraPrice})` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-extrabold text-[#129442]">
                          {Number(((item.unitPrice + item.extraPerUnit) * item.quantity).toFixed(2))}{' '}
                          {t('brand.currency')}
                        </span>
                        <div className="flex items-center gap-1.5 bg-white rounded-lg border border-neutral-200 px-1.5 py-0.5">
                          <button
                            onClick={() => updateQuantity(item.signature, -1)}
                            className="w-6 h-6 flex items-center justify-center hover:bg-neutral-100 rounded cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.signature, 1)}
                            className="w-6 h-6 flex items-center justify-center hover:bg-neutral-100 rounded cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="p-5 border-t border-neutral-200 bg-[#F7F8F5] space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#5A665F]">
                    <span>{t('cart.mealSubtotal')}</span>
                    <span className="font-semibold text-[#111814]">
                      {mealSubtotal} {t('brand.currency')}
                    </span>
                  </div>
                  {customizationTotal > 0 && (
                    <div className="flex justify-between text-[#5A665F]">
                      <span>{t('cart.customizations')}</span>
                      <span className="font-semibold text-[#129442]">
                        +{customizationTotal} {t('brand.currency')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-extrabold text-[#111814] pt-2 border-t border-neutral-200">
                    <span>{t('cart.total')}</span>
                    <span>
                      {totalAmount} {t('brand.currency')}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-center text-[#5A665F]">{t('cart.guestBadge')}</div>

                <button
                  onClick={() => {
                    setIsDrawerOpen(false);
                    navigate('/checkout');
                  }}
                  className="w-full py-3.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  {t('cart.checkout')}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
