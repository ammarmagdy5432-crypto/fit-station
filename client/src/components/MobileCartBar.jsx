import React from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useI18n } from '../i18n/I18nContext';

export default function MobileCartBar() {
  const { displayTotalMeals, totalAmount, cartPulse, setIsDrawerOpen } = useCart();
  const { t, pick } = useI18n();
  const location = useLocation();

  // Hide on checkout, meal detail (has its own sticky bar), auth, and admin pages
  const hidden =
    displayTotalMeals === 0 ||
    location.pathname === '/checkout' ||
    location.pathname.startsWith('/meal/') ||
    location.pathname.startsWith('/admin') ||
    location.pathname === '/auth';

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-3 inset-x-3 z-40 md:hidden"
        >
          <button
            data-cart-target="mobile"
            onClick={() => setIsDrawerOpen(true)}
            className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-[#129442] text-white shadow-2xl shadow-black/40 border border-[#78C832]/40 cursor-pointer transition-transform ${
              cartPulse ? 'scale-[1.04]' : 'scale-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className={`min-w-7 h-7 px-2 rounded-xl bg-[#78C832] text-[#0A0E0C] text-xs font-extrabold flex items-center justify-center transition-transform ${
                  cartPulse ? 'scale-125' : 'scale-100'
                }`}
              >
                {displayTotalMeals}
              </span>
              <span className="font-bold text-sm">{pick('عرض سلة الطلبات', 'View Your Order')}</span>
            </div>
            <div className="flex items-center gap-1.5 font-extrabold text-sm">
              <span>
                {totalAmount} {t('brand.currency')}
              </span>
              <ShoppingBag className="w-4 h-4 text-[#78C832]" />
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
