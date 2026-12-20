import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Globe, Search, ShoppingBag, User } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import SearchModal from './SearchModal';

export default function Navbar() {
  const { t, toggleLang, pick } = useI18n();
  const { isAuthenticated, activeSubscription, unreadNotificationsCount, markAllNotificationsRead } = useAuth();
  const { totalMeals, setIsDrawerOpen } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  const mainLinks = [
    { to: '/', label: t('nav.home'), end: true },
    { to: '/menu', label: t('nav.menu') },
    { to: '/subscriptions', label: pick('العروض', 'Offers') },
  ];

  const creditsCount = activeSubscription?.remainingCredits ?? 0;

  return (
    <header className="fixed top-0 inset-x-0 z-50 bg-[#0A0E0C]/92 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-1.5 sm:gap-4">
        {/* Official Fit Station Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <img
            src="/assets/logo.jpg"
            alt="Fit Station Kitchen"
            className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl object-cover bg-white p-0.5 shadow-sm"
          />
          <div className="hidden md:block leading-tight">
            <div className="font-display font-extrabold text-base lg:text-lg text-white tracking-wide">
              FIT <span className="text-[#78C832]">STATION</span>
            </div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-neutral-400">
              {t('brand.kitchen')}
            </div>
          </div>
        </Link>

        {/* Always-Visible Nav Links (No Hamburger Menu on Mobile!) */}
        <nav className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto">
          {mainLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-bold whitespace-nowrap transition-all ${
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

        {/* Right Compact Actions: Search Icon, Language (Icon only), Admin (Icon only), Me + Icon + Credits, Cart */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Search — Icon Only */}
          <button
            onClick={() => setSearchOpen(true)}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/8 hover:bg-white/18 text-white flex items-center justify-center transition-colors cursor-pointer"
            title={pick('بحث', 'Search')}
            aria-label="Search meals"
          >
            <Search className="w-4 h-4 text-[#78C832]" />
          </button>

          {/* Language — Icon Only */}
          <button
            onClick={toggleLang}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/8 hover:bg-white/18 text-white flex items-center justify-center transition-colors cursor-pointer"
            title={t('nav.langSwitch')}
            aria-label="Switch Language"
          >
            <Globe className="w-4 h-4 text-[#78C832]" />
          </button>

          {/* Account: Me + Icon + Credits count + Red Unread Notification Badge */}
          <Link
            to={isAuthenticated ? '/dashboard' : '/auth'}
            onClick={() => {
              if (isAuthenticated && unreadNotificationsCount > 0) {
                markAllNotificationsRead();
              }
            }}
            className={`relative inline-flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold transition-colors ${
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

          {/* Cart Button */}
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="relative inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-full bg-[#129442] hover:bg-[#15a84b] text-white text-xs font-bold transition-colors cursor-pointer"
            aria-label={t('nav.cart')}
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">{t('nav.cart')}</span>
            {totalMeals > 0 && (
              <span className="min-w-4 h-4 px-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-[10px] font-extrabold flex items-center justify-center">
                {totalMeals}
              </span>
            )}
          </button>
        </div>
      </div>
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
