import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCatalog } from '../context/CatalogContext';
import MealCard from '../components/MealCard';
import MealDetailModal from '../components/MealDetailModal';
import OtherSectionsStrip from '../components/OtherSectionsStrip';
import FloatingVeggieCluster from '../components/FloatingVeggieCluster';

export default function MenuPage() {
  const { t, pick } = useI18n();
  const { categories, products, pricingList, loading, error } = useCatalog();
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const catMatch = activeCategory === 'all' || p.category?.slug === activeCategory;
      const q = search.trim().toLowerCase();
      const qMatch =
        !q ||
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [products, activeCategory, search]);

  return (
    <main className="relative min-h-screen bg-[#F7F8F5] overflow-x-clip">
      <FloatingVeggieCluster variant="fries-menu" />
      <section className="bg-[#0A0E0C] text-white pt-10 pb-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#78C832]">
              {t('featured.eyebrow')}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold">{t('nav.allMeals')}</h1>
            <p className="text-sm text-neutral-300">{t('sectionsNav.exploreMenuCardDesc')}</p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('featured.searchPlaceholder')}
              className="w-full ps-10 pe-4 py-3 rounded-2xl bg-white/10 border border-white/15 text-white placeholder:text-neutral-400 text-sm focus:outline-none focus:border-[#78C832]"
            />
          </div>
        </div>
      </section>

      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#129442] text-white'
                : 'bg-white border border-neutral-200 text-[#5A665F] hover:border-[#129442]'
            }`}
          >
            {t('categories.all')} ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.slug)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                activeCategory === cat.slug
                  ? 'bg-[#129442] text-white'
                  : 'bg-white border border-neutral-200 text-[#5A665F] hover:border-[#129442]'
              }`}
            >
              {pick(cat.nameAr, cat.nameEn)}
            </button>
          ))}
        </div>

        {loading && products.length === 0 ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#129442]" />
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center text-sm text-[#5A665F]">{t('featured.noResults')}</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((product, idx) => (
              <MealCard
                key={product.id}
                product={product}
                index={idx}
              />
            ))}
          </div>
        )}
      </section>

      <OtherSectionsStrip exclude={['menu']} />

      <MealDetailModal
        product={selectedProduct}
        pricingList={pricingList}
        onClose={() => setSelectedProduct(null)}
      />
    </main>
  );
}
