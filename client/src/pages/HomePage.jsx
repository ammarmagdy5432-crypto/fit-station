import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Beef,
  CakeSlice,
  Drumstick,
  Flame,
  Loader2,
  PackageCheck,
  Plus,
  Salad,
  Sparkles,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import Hero3DBurger from '../components/Hero3DBurger';
import FloatingVeggieCluster from '../components/FloatingVeggieCluster';
import WhyFitStation from '../components/WhyFitStation';
import OtherSectionsStrip from '../components/OtherSectionsStrip';

const CATEGORY_ICONS = {
  chicken: Drumstick,
  beef: Beef,
  pasta: UtensilsCrossed,
  salads: Salad,
  tayebat: Sparkles,
  desserts: CakeSlice,
  'ready-to-eat': PackageCheck,
  sides: Utensils,
};

function ShowcaseTile({ product, imageOverride, aspectClass = 'aspect-[4/3]', onOpen, onAdd, pick, t }) {
  if (!product) return null;
  const imgUrl =
    imageOverride ||
    product.images?.[0]?.url ||
    '/assets/fit-station-meals-final/grilled-chicken-breast.jpg';

  return (
    <motion.figure
      onClick={() => onOpen(product.slug)}
      initial={{ opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 1.0,
        ease: [0.22, 0.61, 0.36, 1],
      }}
      className={`fs-masonry-item group bg-[#101512] cursor-pointer ${aspectClass}`}
    >
      <img
        src={imgUrl}
        alt={pick(product.nameAr, product.nameEn)}
        loading="lazy"
        decoding="async"
      />

      {/* Exact Qissa-style subtle hover scrim + clean minimal caption on mobile */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080B09]/85 via-[#080B09]/10 to-transparent opacity-60 group-hover:opacity-100 transition-opacity duration-400" />

      <figcaption className="absolute inset-x-2.5 bottom-2 sm:inset-x-3.5 sm:bottom-3 z-10 flex items-end justify-between gap-1.5 sm:gap-2 sm:translate-y-1.5 opacity-95 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-400 ease-out">
        <div className="min-w-0 drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          <div className="font-display text-xs sm:text-base font-extrabold text-[#F6F1E7] leading-tight truncate">
            {pick(product.nameAr, product.nameEn)}
          </div>
          <div className="text-[10px] sm:text-[11px] font-semibold text-neutral-300 flex items-center gap-1 mt-0.5">
            {product.category && (
              <span className="hidden sm:inline">{pick(product.category.nameAr, product.category.nameEn)} •</span>
            )}
            <span className="text-[#78C832] font-extrabold">
              {Number(product.price)} {t('brand.currency')}
            </span>
          </div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onAdd(product, e);
          }}
          aria-label={t('featured.addToOrder')}
          className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-[#129442] hover:bg-[#15a84b] text-white flex items-center justify-center shadow-lg shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </figcaption>
    </motion.figure>
  );
}

export default function HomePage() {
  const { t, pick, isRTL } = useI18n();
  const navigate = useNavigate();
  const ArrowIcon = isRTL ? ArrowUpLeft : ArrowUpRight;

  const { categories, products, loading, error } = useCatalog();
  const { addItem } = useCart();

  // Exact Qissa CSS Multi-Column Masonry sequence (1:1, 4:3, 3:2, and 2:3 vertical portraits flowing naturally across 3 columns!)
  const masonryItems = useMemo(() => {
    if (!products.length) return [];
    const bySlug = (slug) => products.find((p) => p.slug === slug);
    const byCat = (cat, i = 0) => products.filter((p) => p.category?.slug === cat)[i];

    return [
      // Column 1 flow (desktop)
      { product: bySlug('pasta-alfredo') || byCat('pasta', 0), aspect: 'aspect-square' },
      { product: bySlug('beef-piccata') || byCat('beef', 1), aspect: 'aspect-[4/3]' },
      {
        product: bySlug('beef-steak') || byCat('beef', 0),
        imageOverride: '/assets/fit-station-meals-final/beef-steak-vertical.webp',
        aspect: 'aspect-[2/3]',
      },
      { product: bySlug('grilled-chicken-breast') || byCat('chicken', 0), aspect: 'aspect-[3/2]' },
      { product: bySlug('caesar-salad') || byCat('salads', 0), aspect: 'aspect-square' },
      { product: bySlug('choco-bars') || byCat('desserts', 0), aspect: 'aspect-[4/3]' },

      // Column 2 flow (desktop) — Beef Burger placed cleanly in the 3rd/4th row!
      { product: bySlug('chicken-shish-tawook') || byCat('chicken', 2), aspect: 'aspect-[4/3]' },
      { product: bySlug('chicken-apple-pomegranate-salad') || byCat('salads', 1), aspect: 'aspect-square' },
      { product: bySlug('beef-burger') || byCat('beef', 3), aspect: 'aspect-[16/10]' },
      { product: bySlug('mushroom-pasta') || byCat('pasta', 1), aspect: 'aspect-[4/3]' },
      { product: bySlug('beef-shawarma') || byCat('beef', 2), aspect: 'aspect-[3/2]' },
      { product: bySlug('greek-salad') || byCat('salads', 2), aspect: 'aspect-square' },

      // Column 3 flow (desktop): 3:2, 2:3 vertical portrait, 1:1, 4:3, 3:2
      { product: bySlug('chicken-fajita') || byCat('chicken', 3), aspect: 'aspect-[3/2]' },
      {
        product: bySlug('teriyaki-chicken') || byCat('chicken', 1),
        imageOverride: '/assets/fit-station-meals-final/teriyaki-chicken-vertical.webp',
        aspect: 'aspect-[2/3]',
      },
      { product: bySlug('pesto-pasta') || byCat('pasta', 2), aspect: 'aspect-square' },
      { product: bySlug('grilled-kofta') || byCat('beef', 4), aspect: 'aspect-[4/3]' },
      { product: bySlug('pink-sauce-pasta') || byCat('pasta', 3), aspect: 'aspect-[3/2]' },
      { product: bySlug('overnight-oats-berry') || byCat('ready-to-eat', 0), aspect: 'aspect-[4/3]' },
    ].filter((item) => Boolean(item.product));
  }, [products]);

  return (
    <main className="relative bg-[#080B09] text-white min-h-screen overflow-x-clip">
      {/* Scattered interactive sautéed veggies across the entire homepage */}
      <FloatingVeggieCluster variant="home" />

      {/* Clean Dark Luxury Hero */}
      <Hero3DBurger
        onExploreMenu={() => navigate('/menu')}
        onExploreSubscriptions={() => navigate('/subscriptions')}
      />

      {/* 1. Menu & Offers Feature Cards + 4 Category Tiles */}
      <section className="py-12 sm:py-16 bg-[#080B09]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Card 1: Full Menu */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
            >
              <Link
                to="/menu"
                className="group relative overflow-hidden rounded-3xl bg-[#101512] text-white p-7 sm:p-8 min-h-[205px] flex flex-col justify-between border border-white/10 hover:border-[#78C832]/60 shadow-xl transition-colors"
              >
                <img
                  src="/assets/fit-station-meals-final/grilled-chicken-breast.jpg"
                  alt={t('sectionsNav.exploreMenuCardTitle')}
                  className="absolute inset-0 w-full h-full object-cover opacity-22 group-hover:opacity-35 group-hover:scale-105 transition-all duration-500"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#129442] text-white text-xs font-extrabold">
                    <Utensils className="w-3.5 h-3.5" />
                    <span>{t('nav.menu')}</span>
                  </span>
                  <span className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-[#78C832] group-hover:text-[#080B09] flex items-center justify-center transition-colors">
                    <ArrowIcon className="w-5 h-5" />
                  </span>
                </div>
                <div className="relative z-10 space-y-1.5 pt-6">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                    {t('sectionsNav.exploreMenuCardTitle')}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-300 max-w-md leading-relaxed">
                    {t('sectionsNav.exploreMenuCardDesc')}
                  </p>
                </div>
              </Link>
            </motion.div>

            {/* Card 2: Offers & Subscriptions */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.85, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
            >
              <Link
                to="/subscriptions"
                className="group relative overflow-hidden rounded-3xl bg-[#0D1E13] text-white p-7 sm:p-8 min-h-[205px] flex flex-col justify-between border border-[#129442]/35 hover:border-[#78C832]/70 shadow-xl transition-colors"
              >
                <img
                  src="/assets/fit-station-meals-final/steak-meat.jpg"
                  alt={t('sectionsNav.exploreOffersCardTitle')}
                  className="absolute inset-0 w-full h-full object-cover opacity-22 group-hover:opacity-35 group-hover:scale-105 transition-all duration-500"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#78C832] text-[#080B09] text-xs font-extrabold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('nav.offers')}</span>
                  </span>
                  <span className="w-10 h-10 rounded-full bg-white/10 group-hover:bg-[#78C832] group-hover:text-[#080B09] flex items-center justify-center transition-colors">
                    <ArrowIcon className="w-5 h-5" />
                  </span>
                </div>
                <div className="relative z-10 space-y-1.5 pt-6">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                    {t('sectionsNav.exploreOffersCardTitle')}
                  </h2>
                  <p className="text-xs sm:text-sm text-neutral-300 max-w-md leading-relaxed">
                    {t('sectionsNav.exploreOffersCardDesc')}
                  </p>
                </div>
              </Link>
            </motion.div>
          </div>

          {/* 2. Category Tiles */}
          <div className="space-y-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#78C832]">
                {t('categories.eyebrow')}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
                {t('sectionsNav.browseByCategory')}
              </h2>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {categories.map((cat, idx) => {
                const Icon = CATEGORY_ICONS[cat.slug] || Utensils;
                return (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.85,
                      delay: idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={{ y: -4 }}
                  >
                    <Link
                      to={`/category/${cat.slug}`}
                      className="group relative overflow-hidden rounded-2xl bg-[#101512] border border-white/10 hover:border-[#78C832]/60 shadow-lg transition-colors flex flex-col"
                    >
                      <div className="relative aspect-[16/10] bg-[#080B09] overflow-hidden">
                        <img
                          src={cat.heroImage}
                          alt={pick(cat.nameAr, cat.nameEn)}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                        <div className="absolute top-3 start-3 w-8 h-8 rounded-xl bg-[#129442] text-white flex items-center justify-center shadow-md">
                          <Icon className="w-4 h-4" />
                        </div>
                      </div>
                      <div className="p-4 flex items-center justify-between gap-2">
                        <div>
                          <h3 className="font-display font-extrabold text-sm sm:text-base text-white group-hover:text-[#78C832] transition-colors">
                            {pick(cat.nameAr, cat.nameEn)}
                          </h3>
                          <p className="text-xs text-neutral-400 mt-0.5">
                            {cat._count?.products || 0} {t('categories.mealsCount')}
                          </p>
                        </div>
                        <span className="w-8 h-8 rounded-full bg-white/8 group-hover:bg-[#78C832] text-white group-hover:text-[#080B09] flex items-center justify-center transition-colors shrink-0">
                          <ArrowIcon className="w-4 h-4" />
                        </span>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Exact Qissa-Style Pure CSS Multi-Column Masonry Gallery */}
      <section className="py-14 sm:py-20 bg-[#0C110E] border-t border-white/8">
        <div className="fs-masonry-container space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#78C832]">
                <Sparkles className="w-4 h-4" />
                <span>{pick('مختارات الشيف', 'Curated Showcase')}</span>
              </div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white">
                {pick('تشكيلة مميزة من مطبخ فيت ستيشن', 'Handpicked From Fit Station Kitchen')}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400">
                {pick(
                  'تشكيلة مختارة من وجبات الدجاج واللحوم والباستا والسلطات والطيبات والحلويات ووجبات Ready to Eat — اضغط على أي وجبة لتخصيصها بالجرام.',
                  'A curated blend of Chicken, Beef, Pasta, Salads, Al-Tayebat, Desserts & Ready to Eat — tap any dish to customize to the gram.'
                )}
              </p>
            </div>

            <Link
              to="/menu"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#129442] hover:bg-[#15a84b] text-white text-xs sm:text-sm font-bold transition-colors shadow-lg shadow-[#129442]/20"
            >
              <span>{pick('تصفح المنيو الكامل', 'Explore Full Menu')}</span>
              <ArrowIcon className="w-4 h-4" />
            </Link>
          </div>

          {loading && masonryItems.length === 0 ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#78C832]" />
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl bg-red-950/60 border border-red-500/30 text-red-200 text-sm">
              {error}
            </div>
          ) : (
            <div className="fs-masonry">
              {masonryItems.map((item, idx) => (
                <ShowcaseTile
                  key={item.product.id || idx}
                  product={item.product}
                  imageOverride={item.imageOverride}
                  aspectClass={item.aspect}
                  onOpen={(slug) => navigate(`/meal/${slug}`)}
                  onAdd={(p, e) => addItem(p, 1, [], 'NONE', null, e)}
                  pick={pick}
                  t={t}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Brand Value Story */}
      <WhyFitStation />

      {/* 4. Bottom Other Sections Strip */}
      <OtherSectionsStrip exclude={[]} transparent />
    </main>
  );
}
