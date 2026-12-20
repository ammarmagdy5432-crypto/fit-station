import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Info, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCart } from '../context/CartContext';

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
  { id: 'SMALL', labelAr: 'صغير', labelEn: 'Small', price: 35 },
  { id: 'LARGE', labelAr: 'كبير', labelEn: 'Large', price: 55 },
];

export default function MealDetailModal({ product, pricingList = [], onClose }) {
  const { t, pick } = useI18n();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [friesSize, setFriesSize] = useState('NONE');

  const pricingMap = useMemo(() => {
    const map = { ...DEFAULT_PRICING };
    for (const p of pricingList) {
      map[p.ingredient] = Number(p.pricePer100g);
    }
    return map;
  }, [pricingList]);

  const standardPortion = product?.standardPortion || {};

  const isPastaMeal =
    product?.category?.slug === 'pasta' ||
    (Number(standardPortion.pastaGrams || 0) > 0 && Number(standardPortion.riceGrams || 0) === 0);

  const [selectedGrams, setSelectedGrams] = useState({});

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setFriesSize('NONE');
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

  if (!product) return null;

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

  const handleAdd = () => {
    const activeCustomizations = rows
      .filter((r) => r.selected !== r.standard)
      .map((r) => ({
        ingredient: r.key,
        standardGrams: r.standard,
        selectedGrams: r.selected,
        extraGrams: r.extraGrams,
        extraPrice: r.extraPrice,
      }));
    addItem(product, quantity, activeCustomizations, friesSize);
    onClose();
  };

  const imgUrl = product.images?.[0]?.url || '/assets/meals/grilled-chicken-breast.jpg';

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col">
        {/* Header with image */}
        <div className="relative h-52 sm:h-60 bg-[#0A0E0C] shrink-0">
          <img
            src={imgUrl}
            alt={pick(product.nameAr, product.nameEn)}
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0E0C] via-[#0A0E0C]/35 to-transparent" />
          <button
            onClick={onClose}
            className="absolute top-4 end-4 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 text-white flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-4 inset-x-6 flex flex-wrap items-end justify-between gap-3 text-white">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                {pick(product.nameAr, product.nameEn)}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 mt-1">
                {pick(product.descriptionAr, product.descriptionEn)}
              </p>
            </div>
            {product.nutrition && (
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-bold">
                <Flame className="w-4 h-4 text-[#78C832]" />
                <span>{product.nutrition.calories} {t('featured.calories')}</span>
                <span className="text-neutral-400">•</span>
                <span>P: {Number(product.nutrition.proteinGrams)}g</span>
                <span className="text-neutral-400">•</span>
                <span>C: {Number(product.nutrition.carbsGrams)}g</span>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Customizer Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div>
            <h3 className="font-display font-bold text-lg text-[#111814]">{t('customizer.title')}</h3>
            <p className="text-xs text-[#5A665F] mt-1">{t('customizer.subtitle')}</p>
          </div>

          <div className="space-y-3">
            {rows.map((row) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F7F8F5] border border-neutral-200/70"
              >
                <div>
                  <div className="font-bold text-sm text-[#111814]">
                    {row.label}
                    <span className="ms-2 text-xs font-medium text-[#129442]">
                      (+{row.rate} {t('brand.currency')} {t('customizer.per100g')})
                    </span>
                  </div>
                  <div className="text-xs text-[#5A665F] mt-0.5 flex flex-wrap gap-3">
                    <span>{t('customizer.standard')}: <strong>{row.standard}g</strong></span>
                    <span>{t('customizer.selected')}: <strong>{row.selected}g</strong></span>
                    {row.extraGrams > 0 && (
                      <span className="text-[#129442] font-bold">
                        {t('customizer.extra')}: +{row.extraGrams}g (+{row.extraPrice} {t('brand.currency')})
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
                    className="w-9 h-9 rounded-xl bg-[#111814] hover:bg-[#129442] text-white flex items-center justify-center cursor-pointer"
                    aria-label="Increase 100g"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Air-Fried Fries Add-On */}
          <div className="p-3.5 rounded-2xl bg-[#F7F8F5] border border-neutral-200/70 space-y-2">
            <div className="flex items-center justify-between text-sm font-bold text-[#111814]">
              <span>{pick('إضافة بطاطس إير فراير', 'Add Air-Fried Fries')}</span>
              {friesExtra > 0 && <span className="text-xs text-[#129442]">+{friesExtra} {t('brand.currency')}</span>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {FRIES_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFriesSize(opt.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    friesSize === opt.id
                      ? 'bg-[#129442] text-white border-[#129442]'
                      : 'bg-white text-[#111814] border-neutral-200 hover:border-[#129442]'
                  }`}
                >
                  {pick(opt.labelAr, opt.labelEn)}
                  {opt.price > 0 ? ` (+${opt.price})` : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#129442]/8 text-[#0B6A2E] text-xs leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t('customizer.creditNote')}</span>
          </div>
        </div>

        {/* Sticky Footer Price Summary */}
        <div className="p-5 sm:p-6 bg-[#F7F8F5] border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-5 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-neutral-200">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-6 text-center font-extrabold text-sm">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                className="w-7 h-7 rounded-lg hover:bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div>
              <div className="text-[11px] text-[#5A665F]">
                {t('customizer.basePrice')}: {basePrice} + {t('customizer.extrasTotal')}: {extrasPerUnit}
              </div>
              <div className="text-xl font-extrabold text-[#111814]">
                {totalForQty} <span className="text-sm font-bold text-[#129442]">{t('brand.currency')}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleAdd}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] text-white font-bold text-sm transition-colors cursor-pointer shadow-lg shadow-[#129442]/20"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('customizer.addToCart')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
