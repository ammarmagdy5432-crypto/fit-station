import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Beef,
  CakeSlice,
  Drumstick,
  LayoutGrid,
  PackageCheck,
  Salad,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

const ALL_SECTIONS = [
  {
    id: 'chicken',
    to: '/category/chicken',
    labelKey: 'nav.chicken',
    image: '/assets/sections/chicken.webp',
    icon: Drumstick,
    badgeAr: '10 وجبات • 190 جم دجاج',
    badgeEn: '10 Meals • 190g Chicken',
  },
  {
    id: 'beef',
    to: '/category/beef',
    labelKey: 'nav.beef',
    image: '/assets/sections/beef.webp',
    icon: Beef,
    badgeAr: '9 وجبات • 130–170 جم لحم',
    badgeEn: '9 Meals • 130–170g Beef',
  },
  {
    id: 'pasta',
    to: '/category/pasta',
    labelKey: 'nav.pasta',
    image: '/assets/sections/pasta.webp',
    icon: UtensilsCrossed,
    badgeAr: '5 وجبات • 37 جم بروتين',
    badgeEn: '5 Meals • 37g Protein',
  },
  {
    id: 'salads',
    to: '/category/salads',
    labelKey: 'nav.salads',
    image: '/assets/sections/salads.webp',
    icon: Salad,
    badgeAr: '5 سلطات طازجة يومياً',
    badgeEn: '5 Crisp Daily Bowls',
  },
  {
    id: 'tayebat',
    to: '/category/tayebat',
    labelKey: 'nav.tayebat',
    image: '/assets/sections/tayebat.webp',
    icon: Sparkles,
    badgeAr: 'أطباق الطيبات المختارة',
    badgeEn: 'Curated Al-Tayebat Dishes',
  },
  {
    id: 'desserts',
    to: '/category/desserts',
    labelKey: 'nav.desserts',
    image: '/assets/sections/desserts.webp',
    icon: CakeSlice,
    badgeAr: '10 أصناف حلويات صحية',
    badgeEn: '10 Healthy Desserts',
  },
  {
    id: 'ready-to-eat',
    to: '/category/ready-to-eat',
    labelKey: 'nav.readyToEat',
    image: '/assets/sections/ready-to-eat.webp',
    icon: PackageCheck,
    badgeAr: 'وجبات جاهزة للتناول فوراً',
    badgeEn: 'Grab & Go Ready Meals',
  },
  {
    id: 'menu',
    to: '/menu',
    labelKey: 'nav.allMeals',
    image: '/assets/fit-station-meals-final/chicken-shish-tawook.webp',
    icon: LayoutGrid,
    badgeAr: 'المنيو الكامل',
    badgeEn: 'Full Menu',
  },
  {
    id: 'subscriptions',
    to: '/subscriptions',
    labelKey: 'nav.offers',
    image: '/assets/fit-station-meals-final/fit-burger.jpg',
    icon: Sparkles,
    badgeAr: 'باقات مرنة لمدة 30 يوماً',
    badgeEn: 'Flexible 30-Day Packs',
  },
];

const STRIP_ANIMS = [
  { x: 14, y: 10 },
  { x: 0, y: 16 },
  { x: -14, y: 10 },
];

export default function OtherSectionsStrip({ exclude = [], transparent = false }) {
  const { t, pick, isRTL } = useI18n();
  const ArrowIcon = isRTL ? ArrowUpLeft : ArrowUpRight;

  const items = ALL_SECTIONS.filter((s) => !exclude.includes(s.id));

  return (
    <section
      className={`py-16 border-t ${
        transparent
          ? 'bg-[#080B09] border-white/8 text-white'
          : 'bg-white border-neutral-200 text-[#111814]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="space-y-1.5"
        >
          <div className={`text-xs font-bold uppercase tracking-[0.2em] ${transparent ? 'text-[#78C832]' : 'text-[#129442]'}`}>
            FIT STATION
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            {t('sectionsNav.otherSectionsTitle')}
          </h2>
          <p className={`text-sm ${transparent ? 'text-neutral-200' : 'text-[#5A665F]'}`}>
            {t('sectionsNav.otherSectionsSub')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item, idx) => {
            const Icon = item.icon;
            const initialAnim = STRIP_ANIMS[idx % STRIP_ANIMS.length];
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, ...initialAnim }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 1.0, delay: idx * 0.11, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3, transition: { duration: 0.3 } }}
              >
                <Link
                  to={item.to}
                  className="group relative overflow-hidden rounded-3xl bg-[#0A0E0C]/85 backdrop-blur-md text-white p-5 flex items-center justify-between gap-4 border border-white/15 hover:border-[#78C832] transition-colors shadow-sm hover:shadow-xl"
                >
                  <img
                    src={item.image}
                    alt={t(item.labelKey)}
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover opacity-30 group-hover:opacity-45 group-hover:scale-105 transition-all duration-500"
                  />
                  <div className="relative z-10 flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-[#129442] text-white flex items-center justify-center shrink-0 shadow-md">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-display font-extrabold text-lg leading-tight">
                        {t(item.labelKey)}
                      </div>
                      <div className="text-xs text-neutral-300 mt-0.5">
                        {pick(item.badgeAr, item.badgeEn)}
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10 w-9 h-9 rounded-full bg-white/10 group-hover:bg-[#78C832] group-hover:text-[#0A0E0C] flex items-center justify-center transition-colors shrink-0">
                    <ArrowIcon className="w-4 h-4" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
