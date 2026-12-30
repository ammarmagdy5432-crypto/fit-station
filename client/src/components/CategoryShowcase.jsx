import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import MealCard from './MealCard';

const CATEGORY_THEMES = {
  chicken: {
    bg: 'bg-white',
    badge: 'bg-[#129442]/10 text-[#129442]',
    border: 'border-neutral-200',
  },
  beef: {
    bg: 'bg-[#F2F4EF]',
    badge: 'bg-[#0A0E0C] text-[#78C832]',
    border: 'border-neutral-200',
  },
  pasta: {
    bg: 'bg-white',
    badge: 'bg-amber-100 text-amber-900',
    border: 'border-neutral-200',
  },
  salads: {
    bg: 'bg-[#EFF6F0]',
    badge: 'bg-[#129442] text-white',
    border: 'border-[#129442]/20',
  },
  tayebat: {
    bg: 'bg-white',
    badge: 'bg-[#129442]/10 text-[#129442]',
    border: 'border-neutral-200',
  },
  desserts: {
    bg: 'bg-[#FAF7F2]',
    badge: 'bg-amber-100 text-amber-900',
    border: 'border-neutral-200',
  },
  'ready-to-eat': {
    bg: 'bg-[#EFF6F0]',
    badge: 'bg-[#0A0E0C] text-[#78C832]',
    border: 'border-[#129442]/20',
  },
  sides: {
    bg: 'bg-[#F2F4EF]',
    badge: 'bg-[#129442]/10 text-[#129442]',
    border: 'border-neutral-200',
  },
};

export default function CategoryShowcase({ categories = [], products = [], onExploreCategory, onOpenDetails }) {
  const { t, pick, isRTL } = useI18n();
  const ArrowIcon = isRTL ? ArrowUpLeft : ArrowUpRight;

  return (
    <div className="space-y-0">
      {categories.map((cat) => {
        const theme = CATEGORY_THEMES[cat.slug] || CATEGORY_THEMES.chicken;
        const catProducts = products.filter((p) => p.category?.slug === cat.slug).slice(0, 3);

        return (
          <section
            key={cat.id}
            id={`cat-${cat.slug}`}
            className={`py-16 sm:py-20 border-b ${theme.border} ${theme.bg}`}
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Category Intro */}
                <div className="lg:col-span-7 space-y-4">
                  <span className={`inline-flex px-3.5 py-1 rounded-full text-xs font-extrabold ${theme.badge}`}>
                    {cat._count?.products || catProducts.length} {t('categories.mealsCount')}
                  </span>
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111814]">
                    {pick(cat.nameAr, cat.nameEn)}
                  </h2>
                  <p className="text-sm sm:text-base text-[#5A665F] max-w-xl leading-relaxed">
                    {pick(cat.descriptionAr, cat.descriptionEn)}
                  </p>
                  <button
                    onClick={() => onExploreCategory(cat.slug)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111814] hover:bg-[#129442] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    <span>{t('categories.exploreCategory')}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>
                </div>

                {/* Stable Category Visual with subtle entrance */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.55, ease: 'easeOut' }}
                  className="lg:col-span-5"
                >
                  <div className="relative rounded-3xl overflow-hidden aspect-[16/10] bg-[#0A0E0C] shadow-lg">
                    <img
                      src={cat.heroImage}
                      alt={pick(cat.nameAr, cat.nameEn)}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </motion.div>
              </div>

              {/* Relevant Products Preview */}
              {catProducts.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {catProducts.map((product) => (
                    <MealCard key={product.id} product={product} onOpenDetails={onOpenDetails} />
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
