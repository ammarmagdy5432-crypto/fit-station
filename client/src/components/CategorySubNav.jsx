import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Beef, CakeSlice, Drumstick, PackageCheck, Salad, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

const CATEGORY_LINKS = [
  { slug: 'chicken', key: 'nav.chicken', icon: Drumstick },
  { slug: 'beef', key: 'nav.beef', icon: Beef },
  { slug: 'pasta', key: 'nav.pasta', icon: UtensilsCrossed },
  { slug: 'salads', key: 'nav.salads', icon: Salad },
  { slug: 'tayebat', key: 'nav.tayebat', icon: Sparkles },
  { slug: 'desserts', key: 'nav.desserts', icon: CakeSlice },
  { slug: 'ready-to-eat', key: 'nav.readyToEat', icon: PackageCheck },
];

export default function CategorySubNav() {
  const { t } = useI18n();
  const location = useLocation();

  // Hide on admin & auth pages to keep those focused
  if (location.pathname.startsWith('/admin') || location.pathname === '/auth') {
    return null;
  }

  return (
    <div className="sticky top-16 sm:top-18 z-40 bg-white/95 backdrop-blur-md border-b border-neutral-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex items-center justify-start lg:justify-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar">
        {CATEGORY_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.slug}
              to={`/category/${item.slug}`}
              className={({ isActive }) =>
                `shrink-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-sm font-extrabold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#129442] text-white shadow-md shadow-[#129442]/25'
                    : 'bg-[#F2F4EF] text-[#111814] hover:bg-[#129442]/12 hover:text-[#129442]'
                }`
              }
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{t(item.key)}</span>
            </NavLink>
          );
        })}
      </div>
    </div>
  );
}
