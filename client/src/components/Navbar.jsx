import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import SearchModal from './SearchModal';

export default function Navbar() {
  const { t, toggleLang, pick } = useI18n();
  const { isAuthenticated, activeSubscription, unreadNotificationsCount, markAllNotificationsRead } = useAuth();
  const { displayTotalMeals, cartPulse, setIsDrawerOpen } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const mainLinks = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/menu', label: t('nav.menu') },
    { to: '/subscriptions', label: pick('العروض', 'Offers') },
  ];

  const creditsCount = activeSubscription?.remainingCredits ?? 0;

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#0A0E0C]/92 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-2 sm:gap-4">
        {/* Official Fit Station Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img
            src="/assets/logo.jpg"
            alt="Fit Station Kitchen"
            className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl object-cover bg-white p-0.5 shadow-sm"
          />
          <div className="leading-tight">
            <div className="font-display font-extrabold text-sm sm:text-base lg:text-lg text-white tracking-wide">
              FIT <span className="text-[#78C832]">STATION</span>
            </div>
            <div className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-neutral-400">
              {t('brand.kitchen')}
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-1.5">
          {mainLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#129442] text-white shadow-md shadow-[#129442]/30'
                    : 'text-neutral-300 hover:text-white hover:bg-white/8'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions: Mobile = ONLY Search + Hamburger Menu | Desktop = Full Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Search — Always visible */}
          <button
            onClick={() => setSearchOpen(true)}
            className="w-9 h-9 rounded-full bg-white/8 hover:bg-white/18 text-white flex items-center justify-center transition-colors cursor-pointer"
            title={pick('بحث', 'Search')}
            aria-label="Search meals"
          >
            <Search className="w-4 h-4 text-[#78C832]" />
          </button>

          {/* Desktop-only Language, Account, Cart */}
          <button
            onClick={toggleLang}
            className="hidden md:flex w-9 h-9 rounded-full bg-white/8 hover:bg-white/18 text-white items-center justify-center transition-colors cursor-pointer"
            title={t('nav.langSwitch')}
            aria-label="Switch Language"
          >
            <Globe className="w-4 h-4 text-[#78C832]" />
          </button>

          <Link
            to={isAuthenticated ? '/dashboard' : '/auth'}
            data-allow-overflow="true"
            onClick={() => {
              if (isAuthenticated && unreadNotificationsCount > 0) {
                markAllNotificationsRead();
              }
            }}
            className={`hidden md:inline-flex relative items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
              location.pathname === '/dashboard' || location.pathname === '/auth'
                ? 'bg-[#129442] text-white'
                : 'bg-white/10 hover:bg-white/18 text-white'
            }`}
            title={isAuthenticated ? t('nav.dashboard') : t('nav.signIn')}
          >
            <User className="w-3.5 h-3.5 text-[#78C832] shrink-0" />
            <span>Me</span>
            <span className="min-w-4 h-4 px-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-[10px] font-extrabold flex items-center justify-center">
              {creditsCount}
            </span>
            {isAuthenticated && unreadNotificationsCount > 0 && (
              <span
                className="absolute -top-1.5 -end-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#0A0E0C] shadow-md animate-pulse"
                aria-label={`${unreadNotificationsCount} unread notifications`}
              >
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
          </Link>

          <button
            data-cart-target="desktop"
            onClick={() => setIsDrawerOpen(true)}
            className={`hidden md:inline-flex relative items-center justify-center gap-1.5 h-9 px-3.5 rounded-full bg-[#129442] hover:bg-[#15a84b] text-white text-xs font-bold transition-transform cursor-pointer ${
              cartPulse ? 'scale-110' : 'scale-100'
            }`}
            aria-label={t('nav.cart')}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('nav.cart')}</span>
            {displayTotalMeals > 0 && (
              <span className="min-w-4 h-4 px-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-[10px] font-extrabold flex items-center justify-center">
                {displayTotalMeals}
              </span>
            )}
          </button>

          {/* Mobile-only Hamburger Menu (3 lines) containing all other items */}
          <button
            data-allow-overflow="true"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden relative w-9 h-9 rounded-full bg-white/10 hover:bg-white/18 text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Open menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-[#78C832]" /> : <Menu className="w-5 h-5 text-white" />}
            {isAuthenticated && unreadNotificationsCount > 0 && !mobileMenuOpen && (
              <span className="absolute -top-1 -end-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-extrabold flex items-center justify-center ring-2 ring-[#0A0E0C]">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Hamburger Dropdown Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden overflow-hidden bg-[#0A0E0C]/98 border-t border-white/10 backdrop-blur-xl"
          >
            <div className="px-4 py-4 space-y-3">
              {/* Primary Pages */}
              <div className="grid grid-cols-3 gap-2">
                {mainLinks.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `py-2.5 px-2 rounded-2xl text-center text-xs font-extrabold transition-all ${
                        isActive
                          ? 'bg-[#129442] text-white shadow-md shadow-[#129442]/30'
                          : 'bg-white/6 text-neutral-200 hover:bg-white/12'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>

              {/* Account + Cart + Language */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/10">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/auth'}
                  onClick={() => {
                    if (isAuthenticated && unreadNotificationsCount > 0) {
                      markAllNotificationsRead();
                    }
                  }}
                  className="relative flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-white/8 hover:bg-white/15 text-white text-xs font-bold"
                >
                  <User className="w-4 h-4 text-[#78C832]" />
                  <span>{isAuthenticated ? pick('حسابي', 'My Account') : t('nav.signIn')}</span>
                  <span className="min-w-4 h-4 px-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-[10px] font-extrabold flex items-center justify-center">
                    {creditsCount}
                  </span>
                  {isAuthenticated && unreadNotificationsCount > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </Link>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsDrawerOpen(true);
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-[#129442] text-white text-xs font-bold cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{t('nav.cart')}</span>
                  {displayTotalMeals > 0 && (
                    <span className="min-w-4 h-4 px-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-[10px] font-extrabold flex items-center justify-center">
                      {displayTotalMeals}
                    </span>
                  )}
                </button>
              </div>

              <button
                onClick={() => {
                  toggleLang();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-white/6 hover:bg-white/12 text-neutral-200 text-xs font-bold cursor-pointer"
              >
                <Globe className="w-4 h-4 text-[#78C832]" />
                <span>{pick('تغيير اللغة إلى English', 'Switch Language to العربية')}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
