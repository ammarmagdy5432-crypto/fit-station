import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, Search } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCatalog } from '../context/CatalogContext';
import MealCard from '../components/MealCard';
import MealDetailModal from '../components/MealDetailModal';
import OtherSectionsStrip from '../components/OtherSectionsStrip';
import FloatingVeggieCluster from '../components/FloatingVeggieCluster';

const CATEGORY_VEGGIE_VARIANT = {
  chicken: 'chicken',
  beef: 'fries-beef',
  pasta: 'pasta',
  salads: 'salads',
  tayebat: 'chicken',
  desserts: 'salads',
  'ready-to-eat': 'pasta',
  sides: 'fries-beef',
};

const SLUG_TO_NAV_KEY = {
  'ready-to-eat': 'readyToEat',
};

export default function CategoryPage() {
  const { slug } = useParams();
  const { t, pick } = useI18n();
  const { categories, products: allProducts, pricingList, loading, error } = useCatalog();
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setSearch('');
  }, [slug]);

  const category = useMemo(
    () => categories.find((c) => c.slug === slug) || null,
    [categories, slug]
  );

  const products = useMemo(
    () => allProducts.filter((p) => p.category?.slug === slug),
    [allProducts, slug]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q)
    );
  }, [products, search]);

  return (
    <main className="relative min-h-screen bg-[#F7F8F5] overflow-x-clip">
      <FloatingVeggieCluster variant={CATEGORY_VEGGIE_VARIANT[slug] || 'chicken'} />
      <section className="relative bg-[#0A0E0C] text-white pt-10 pb-14 overflow-hidden">
        {category?.heroImage && (
          <img
            src={category.heroImage}
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
        )}
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex px-3.5 py-1 rounded-full bg-[#129442]/25 border border-[#78C832]/40 text-[#78C832] text-xs font-extrabold">
              {products.length} {t('categories.mealsCount')}
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold">
              {category ? pick(category.nameAr, category.nameEn) : t(`nav.${SLUG_TO_NAV_KEY[slug] || slug}`, slug)}
            </h1>
            {category && (
              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
                {pick(category.descriptionAr, category.descriptionEn)}
              </p>
            )}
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

      <section className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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

      <OtherSectionsStrip exclude={[slug]} />

      <MealDetailModal
        product={selectedProduct}
        pricingList={pricingList}
        onClose={() => setSelectedProduct(null)}
      />
    </main>
  );
}
