import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Info,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import MealCard from '../components/MealCard';
import OtherSectionsStrip from '../components/OtherSectionsStrip';
import FloatingVeggieCluster from '../components/FloatingVeggieCluster';

const DEFAULT_PRICING = {
  RICE: 30,
  CHICKEN: 60,
  BEEF: 80,
  VEGETABLES: 25,
};

const PORTION_KEYS = [
  { key: 'RICE', field: 'riceGrams' },
  { key: 'CHICKEN', field: 'chickenGrams' },
  { key: 'BEEF', field: 'beefGrams' },
  { key: 'VEGETABLES', field: 'vegetablesGrams' },
];

const FRIES_OPTIONS = [
  { id: 'NONE', labelAr: 'بدون بطاطس', labelEn: 'No Fries', price: 0 },
  { id: 'SMALL', labelAr: 'بطاطس إير فراير (صغير)', labelEn: 'Air-Fried Fries (Small)', price: 35 },
  { id: 'LARGE', labelAr: 'بطاطس إير فراير (كبير)', labelEn: 'Air-Fried Fries (Large)', price: 55 },
];

const RICE_TYPES = [
  { id: 'WHITE', labelAr: 'أرز أبيض', labelEn: 'White Rice' },
  { id: 'BASMATI', labelAr: 'أرز بسمتي', labelEn: 'Basmati Rice' },
];

export default function MealPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t, pick, isRTL } = useI18n();
  const { products, pricingList, loading } = useCatalog();
  const { addItem, displayTotalMeals, cartPulse, setIsDrawerOpen } = useCart();

  const [quantity, setQuantity] = useState(1);
  const [selectedGrams, setSelectedGrams] = useState({});
  const [friesSize, setFriesSize] = useState('NONE');
  const [riceType, setRiceType] = useState('WHITE');
  const [addedToast, setAddedToast] = useState(false);

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug) || null,
    [products, slug]
  );

  const pricingMap = useMemo(() => {
    const map = { ...DEFAULT_PRICING };
    for (const p of pricingList) {
      map[p.ingredient] = Number(p.pricePer100g);
    }
    return map;
  }, [pricingList]);

  const isPastaMeal =
    product?.category?.slug === 'pasta' ||
    (Number(product?.standardPortion?.pastaGrams || 0) > 0 &&
      Number(product?.standardPortion?.riceGrams || 0) === 0);

  const isRiceMeal = !isPastaMeal && Number(product?.standardPortion?.riceGrams || 0) > 0;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    setQuantity(1);
    setFriesSize('NONE');
    setRiceType('WHITE');
    setAddedToast(false);
    if (!product) return;
    const initial = {};
    for (const item of PORTION_KEYS) {
      if (item.key === 'RICE' && isPastaMeal) {
        initial[item.key] = Number(product.standardPortion?.pastaGrams || 200);
      } else {
        initial[item.key] = Number(product.standardPortion?.[item.field] || 0);
      }
    }
    setSelectedGrams(initial);
  }, [product, isPastaMeal]);

  // Suggested meals: same category first, then top featured from other categories
  const suggestedMeals = useMemo(() => {
    if (!product) return [];
    const sameCat = products.filter(
      (p) => p.id !== product.id && p.category?.slug === product.category?.slug
    );
    const others = products.filter(
      (p) => p.id !== product.id && p.category?.slug !== product.category?.slug
    );
    return [...sameCat.slice(0, 2), ...others.slice(0, 2)].slice(0, 4);
  }, [products, product]);

  if (loading && !product) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#129442]" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] py-24 px-4 text-center space-y-4">
        <h1 className="font-display text-2xl font-extrabold text-[#111814]">
          {pick('الوجبة غير موجودة', 'Meal not found')}
        </h1>
        <Link
          to="/menu"
          className="inline-flex px-6 py-3 rounded-2xl bg-[#129442] text-white font-bold text-sm"
        >
          {t('cart.browseMenu')}
        </Link>
      </div>
    );
  }

  const standardPortion = product.standardPortion || {};

  const adjustIngredient = (key, delta) => {
    setSelectedGrams((prev) => {
      const current = Number(prev[key] ?? 0);
      const next = Math.max(0, Math.min(1000, current + delta));
      return { ...prev, [key]: next };
    });
  };

  const visiblePortionKeys = PORTION_KEYS.filter(({ key }) => {
    const catSlug = product.category?.slug;
    const isChickenMeal =
      catSlug === 'chicken' ||
      (Number(standardPortion.chickenGrams || 0) > 0 && Number(standardPortion.beefGrams || 0) === 0);
    const isBeefMeal =
      catSlug === 'beef' ||
      (Number(standardPortion.beefGrams || 0) > 0 && Number(standardPortion.chickenGrams || 0) === 0);

    if (isChickenMeal && key === 'BEEF') return false;
    if (isBeefMeal && key === 'CHICKEN') return false;
    return true;
  });

  const rows = visiblePortionKeys.map(({ key, field }) => {
    const standard =
      key === 'RICE' && isPastaMeal
        ? Number(standardPortion.pastaGrams || 200)
        : Number(standardPortion[field] || 0);
    const selected = Number(selectedGrams[key] ?? standard);
    const extraGrams = Math.max(0, selected - standard);
    const rate = pricingMap[key] || 0;
    const extraPrice = Number(((extraGrams / 100) * rate).toFixed(2));
    const label =
      key === 'RICE' && isPastaMeal
        ? pick('المكرونة', 'Pasta')
        : t(`customizer.ingredients.${key}`);
    return { key, label, standard, selected, extraGrams, rate, extraPrice };
  });

  const friesExtra = FRIES_OPTIONS.find((f) => f.id === friesSize)?.price || 0;
  const extrasPerUnit = rows.reduce((sum, r) => sum + r.extraPrice, 0) + friesExtra;
  const basePrice = Number(product.price);
  const finalUnitPrice = Number((basePrice + extrasPerUnit).toFixed(2));
  const totalForQty = Number((finalUnitPrice * quantity).toFixed(2));

  const buildCustomizations = () =>
    rows
      .filter((r) => r.selected !== r.standard)
      .map((r) => ({
        ingredient: r.key,
        standardGrams: r.standard,
        selectedGrams: r.selected,
        extraGrams: r.extraGrams,
        extraPrice: r.extraPrice,
      }));

  const handleAddToCart = (e) => {
    addItem(product, quantity, buildCustomizations(), friesSize, isRiceMeal ? riceType : null, e);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2500);
  };

  const handleOrderNow = (e) => {
    addItem(product, quantity, buildCustomizations(), friesSize, isRiceMeal ? riceType : null, e);
    navigate('/checkout');
  };

  const imgUrl = product.images?.[0]?.url || '/assets/fit-station-meals-final/grilled-chicken-breast.jpg';
  const BackIcon = isRTL ? ArrowRight : ArrowLeft;

  return (
    <main className="relative min-h-screen bg-[#F7F8F5] overflow-x-clip">
      <FloatingVeggieCluster variant="beef" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-6">
        {/* Breadcrumb / Back */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#5A665F] hover:text-[#129442] transition-colors cursor-pointer"
          >
            <BackIcon className="w-4 h-4" />
            <span>{pick('العودة', 'Back')}</span>
          </button>

          {product.category && (
            <Link
              to={`/category/${product.category.slug}`}
              className="px-3.5 py-1 rounded-full bg-[#129442]/10 text-[#129442] text-xs font-extrabold hover:bg-[#129442] hover:text-white transition-colors"
            >
              {pick(product.category.nameAr, product.category.nameEn)}
            </Link>
          )}
        </div>

        {/* Main 2-Column Layout: Photo on Physical LEFT, Details & Customizer on Physical RIGHT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-start">
          {/* LEFT COLUMN (on desktop): Meal Photo & Macros Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className={`lg:col-span-5 lg:sticky lg:top-34 space-y-4 ${
              isRTL ? 'lg:order-2' : 'lg:order-1'
            }`}
          >
            <div className="relative rounded-3xl overflow-hidden bg-[#0A0E0C] shadow-xl aspect-[4/3] border border-neutral-200/80">
              <img
                src={imgUrl}
                alt={pick(product.nameAr, product.nameEn)}
                className="w-full h-full object-cover"
              />
              {product.nutrition && (
                <div className="absolute top-4 start-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0A0E0C]/85 backdrop-blur-md text-white text-xs font-bold border border-white/10">
                  <Flame className="w-4 h-4 text-[#78C832]" />
                  <span>
                    {product.nutrition.calories} {t('featured.calories')}
                  </span>
                </div>
              )}
              <div className="absolute bottom-4 end-4 px-4 py-2 rounded-full bg-[#78C832] text-[#0A0E0C] text-base font-extrabold shadow-lg">
                {basePrice} {t('brand.currency')}
              </div>
            </div>

            {/* Nutrition Summary Card */}
            {product.nutrition && (
              <div className="bg-white rounded-3xl border border-neutral-200 p-5 space-y-3 shadow-xs">
                <div className="text-xs font-bold text-[#5A665F] uppercase tracking-wider">
                  {pick('القيمة الغذائية للوجبة القياسية', 'Standard Nutritional Facts')}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#F7F8F5] rounded-2xl p-3 text-center">
                    <div className="text-[11px] text-[#5A665F]">{t('featured.calories')}</div>
                    <div className="text-base font-extrabold text-[#111814] mt-0.5">
                      {product.nutrition.calories}
                    </div>
                  </div>
                  <div className="bg-[#129442]/10 rounded-2xl p-3 text-center">
                    <div className="text-[11px] text-[#0B6A2E]">{t('featured.protein')}</div>
                    <div className="text-base font-extrabold text-[#129442] mt-0.5">
                      {Number(product.nutrition.proteinGrams)}g
                    </div>
                  </div>
                  <div className="bg-[#F7F8F5] rounded-2xl p-3 text-center">
                    <div className="text-[11px] text-[#5A665F]">{t('featured.carbs')}</div>
                    <div className="text-base font-extrabold text-[#111814] mt-0.5">
                      {Number(product.nutrition.carbsGrams)}g
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* RIGHT COLUMN (on desktop): Details, Grams Customizer, Quantity & Order Actions */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className={`lg:col-span-7 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-6 ${
              isRTL ? 'lg:order-1' : 'lg:order-2'
            }`}
          >
            {/* Title & Description */}
            <div className="space-y-2.5 border-b border-neutral-100 pb-5">
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#111814]">
                {pick(product.nameAr, product.nameEn)}
              </h1>
              <p className="text-sm sm:text-base text-[#5A665F] leading-relaxed">
                {pick(product.descriptionAr, product.descriptionEn)}
              </p>
              {product.standardPortion && (
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#129442]/10 text-[#0B6A2E] text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-[#129442]" />
                  <span>{pick(product.standardPortion.summaryAr, product.standardPortion.summaryEn)}</span>
                </div>
              )}
            </div>

            {/* Standalone Fries Size Switcher OR Interactive Grams Customizer */}
            {product.slug?.startsWith('air-fried-fries') ? (
              <div className="space-y-3">
                <h2 className="font-display font-extrabold text-lg text-[#111814]">
                  {pick('اختر حجم البطاطس', 'Choose Fries Size')}
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/meal/air-fried-fries-small')}
                    className={`p-4 rounded-2xl border-2 text-center font-bold transition-all cursor-pointer ${
                      product.slug === 'air-fried-fries-small'
                        ? 'bg-[#129442] text-white border-[#129442] shadow-md'
                        : 'bg-[#F7F8F5] text-[#111814] border-neutral-200 hover:border-[#129442]'
                    }`}
                  >
                    <div className="text-base">{pick('حجم صغير (150 جم)', 'Small (150g)')}</div>
                    <div className={`text-xs mt-1 ${product.slug === 'air-fried-fries-small' ? 'text-[#d9f99d]' : 'text-[#129442]'}`}>
                      35 {t('brand.currency')}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/meal/air-fried-fries-large')}
                    className={`p-4 rounded-2xl border-2 text-center font-bold transition-all cursor-pointer ${
                      product.slug === 'air-fried-fries-large'
                        ? 'bg-[#129442] text-white border-[#129442] shadow-md'
                        : 'bg-[#F7F8F5] text-[#111814] border-neutral-200 hover:border-[#129442]'
                    }`}
                  >
                    <div className="text-base">{pick('حجم كبير (250 جم)', 'Large (250g)')}</div>
                    <div className={`text-xs mt-1 ${product.slug === 'air-fried-fries-large' ? 'text-[#d9f99d]' : 'text-[#129442]'}`}>
                      55 {t('brand.currency')}
                    </div>
                  </button>
                </div>
              </div>
            ) : (
            <div className="space-y-3">
              <div>
                <h2 className="font-display font-extrabold text-lg text-[#111814]">
                  {t('customizer.title')}
                </h2>
                <p className="text-xs text-[#5A665F] mt-0.5">{t('customizer.subtitle')}</p>
              </div>

              <div className="space-y-2.5">
                {rows.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F7F8F5] border border-neutral-200/80"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#111814]">
                          {row.label}
                          <span className="ms-2 text-xs font-semibold text-[#129442]">
                            (+{row.rate} {t('brand.currency')} {t('customizer.per100g')})
                          </span>
                        </span>

                        {/* White Rice vs Basmati Rice Selector (ONLY on Rice meals) */}
                        {row.key === 'RICE' && isRiceMeal && (
                          <div className="inline-flex items-center p-0.5 rounded-xl bg-white border border-neutral-200 shadow-2xs">
                            {RICE_TYPES.map((rt) => (
                              <button
                                key={rt.id}
                                type="button"
                                onClick={() => setRiceType(rt.id)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all cursor-pointer ${
                                  riceType === rt.id
                                    ? 'bg-[#129442] text-white shadow-xs'
                                    : 'text-[#5A665F] hover:text-[#111814]'
                                }`}
                              >
                                {pick(rt.labelAr, rt.labelEn)}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-[#5A665F] flex flex-wrap gap-3">
                        <span>
                          {t('customizer.standard')}: <strong>{row.standard}g</strong>
                        </span>
                        <span>
                          {t('customizer.selected')}: <strong>{row.selected}g</strong>
                        </span>
                        {row.extraGrams > 0 && (
                          <span className="text-[#129442] font-bold">
                            +{row.extraGrams}g (+{row.extraPrice} {t('brand.currency')})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adjustIngredient(row.key, -100)}
                        disabled={row.selected <= 0}
                        className="w-9 h-9 rounded-xl bg-white border border-neutral-200 hover:border-[#129442] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                        aria-label="Decrease 100g"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-14 text-center font-extrabold text-sm text-[#111814]">
                        {row.selected}g
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustIngredient(row.key, 100)}
                        className="w-9 h-9 rounded-xl bg-[#111814] hover:bg-[#129442] text-white flex items-center justify-center cursor-pointer transition-colors"
                        aria-label="Increase 100g"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Air-Fried Fries Add-On (Small / Large) */}
              <div className="p-4 rounded-2xl bg-[#F7F8F5] border border-neutral-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-[#111814]">
                    {pick('إضافة بطاطس إير فراير (بدون قلي)', 'Add Air-Fried Crispy Fries')}
                  </span>
                  {friesExtra > 0 && (
                    <span className="text-xs font-extrabold text-[#129442]">
                      +{friesExtra} {t('brand.currency')}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {FRIES_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFriesSize(opt.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                        friesSize === opt.id
                          ? 'bg-[#129442] text-white border-[#129442] shadow-sm'
                          : 'bg-white text-[#111814] border-neutral-200 hover:border-[#129442]'
                      }`}
                    >
                      <div>{pick(opt.labelAr, opt.labelEn)}</div>
                      {opt.price > 0 && (
                        <div className={`text-[10px] mt-0.5 ${friesSize === opt.id ? 'text-[#d9f99d]' : 'text-[#129442]'}`}>
                          +{opt.price} {t('brand.currency')}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#129442]/8 text-[#0B6A2E] text-xs leading-relaxed">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{t('customizer.creditNote')}</span>
              </div>
            </div>
            )}

            {/* Quantity + Price Breakdown + Action Buttons */}
            <div className="pt-5 border-t border-neutral-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[#111814]">{t('customizer.quantity')}:</span>
                  <div className="flex items-center gap-2 bg-[#F7F8F5] px-2.5 py-1.5 rounded-xl border border-neutral-200">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 rounded-lg hover:bg-white flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-7 text-center font-extrabold text-base">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="w-8 h-8 rounded-lg hover:bg-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-end">
                  <div className="text-xs text-[#5A665F]">
                    {t('customizer.basePrice')}: {basePrice} + {t('customizer.extrasTotal')}: {extrasPerUnit}
                  </div>
                  <div className="font-display text-3xl font-extrabold text-[#111814]">
                    {totalForQty}{' '}
                    <span className="text-base font-bold text-[#129442]">{t('brand.currency')}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleAddToCart}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-extrabold text-sm transition-colors cursor-pointer shadow-lg shadow-[#129442]/20"
                >
                  {addedToast ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                  <span>
                    {addedToast
                      ? pick('تمت الإضافة للسلة!', 'Added to Cart!')
                      : t('customizer.addToCart')}
                  </span>
                </button>
                <button
                  onClick={handleOrderNow}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-[#111814] hover:bg-[#1f2a24] text-white font-extrabold text-sm transition-colors cursor-pointer"
                >
                  <span>{pick('اطلب الآن (Checkout)', 'Order Now (Checkout)')}</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Suggested Meals Section */}
      {suggestedMeals.length > 0 && (
        <section className="py-14 bg-[#F2F4EF] border-t border-neutral-200 mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#129442]">
                {pick('اقتراحات لك', 'Recommended For You')}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#111814]">
                {pick('وجبات أخرى قد تعجبك', 'You Might Also Like')}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {suggestedMeals.map((meal, idx) => (
                <MealCard key={meal.id} product={meal} index={idx} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Other Categories Strip */}
      <OtherSectionsStrip exclude={product.category ? [product.category.slug] : []} />

      {/* Mobile Sticky Bottom Order Bar (thumb-friendly live total + Add to Cart + Cart Icon Target) */}
      <div className="fixed bottom-0 inset-x-0 z-40 sm:hidden bg-white/95 backdrop-blur-md border-t border-neutral-200 px-3.5 py-3 flex items-center justify-between gap-2.5 shadow-[0_-6px_24px_rgba(0,0,0,0.08)]">
        <button
          type="button"
          data-cart-target="mobile"
          data-allow-overflow="true"
          onClick={() => setIsDrawerOpen(true)}
          className={`relative w-11 h-11 rounded-2xl bg-[#0A0E0C] text-white flex items-center justify-center shrink-0 cursor-pointer transition-transform ${
            cartPulse ? 'scale-115' : 'scale-100'
          }`}
          aria-label={t('nav.cart')}
        >
          <ShoppingBag className="w-5 h-5 text-[#78C832]" />
          {displayTotalMeals > 0 && (
            <span className="absolute -top-1.5 -end-1.5 min-w-5 h-5 px-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-[10px] font-extrabold flex items-center justify-center">
              {displayTotalMeals}
            </span>
          )}
        </button>
        <div>
          <div className="text-[10px] text-[#5A665F]">{t('cart.total')}</div>
          <div className="font-display text-base font-extrabold text-[#111814]">
            {totalForQty}{' '}
            <span className="text-xs font-bold text-[#129442]">{t('brand.currency')}</span>
          </div>
        </div>
        <button
          onClick={handleAddToCart}
          className="flex-1 max-w-[190px] inline-flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-extrabold text-xs shadow-md cursor-pointer"
        >
          {addedToast ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
          <span>
            {addedToast ? pick('تمت الإضافة!', 'Added!') : t('customizer.addToCart')}
          </span>
        </button>
      </div>
      <div className="h-16 sm:hidden" aria-hidden="true" />
    </main>
  );
}
