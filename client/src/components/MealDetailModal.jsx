import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Info, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCart } from '../context/CartContext';
import FriesAddonBox from './FriesAddonBox';
import {
  buildPricingMaps,
  computeMealCustomizationState,
  getInitialSelectedGrams,
  MAX_CUSTOM_GRAMS,
  MIN_FRIES_GRAMS,
  STANDARD_FRIES_GRAMS,
} from '../lib/customizer';

export default function MealDetailModal({ product, pricingList = [], onClose }) {
  const { t, pick } = useI18n();
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [friesSize, setFriesSize] = useState('NONE');
  const [friesAddonGrams, setFriesAddonGrams] = useState(STANDARD_FRIES_GRAMS);

  const { pricingMap, stepMap } = useMemo(() => buildPricingMaps(pricingList), [pricingList]);

  const standardPortion = product?.standardPortion || {};

  const isPastaMeal =
    product?.category?.slug === 'pasta' ||
    (Number(standardPortion.pastaGrams || 0) > 0 && Number(standardPortion.riceGrams || 0) === 0);

  const [selectedGrams, setSelectedGrams] = useState({});

  useEffect(() => {
    if (!product) return;
    setQuantity(1);
    setFriesSize('NONE');
    setFriesAddonGrams(STANDARD_FRIES_GRAMS);
    setSelectedGrams(getInitialSelectedGrams(product, isPastaMeal));
  }, [product, isPastaMeal]);

  if (!product) return null;

  const adjustIngredient = (key, delta) => {
    const min = key === 'FRIES' ? MIN_FRIES_GRAMS : 0;
    setSelectedGrams((prev) => {
      const current = Number(prev[key] ?? min);
      const next = Math.max(min, Math.min(MAX_CUSTOM_GRAMS, current + delta));
      return { ...prev, [key]: next };
    });
  };

  const adjustFriesAddon = (delta) => {
    setFriesAddonGrams((prev) =>
      Math.max(MIN_FRIES_GRAMS, Math.min(MAX_CUSTOM_GRAMS, Number(prev || STANDARD_FRIES_GRAMS) + delta))
    );
  };

  const handleSelectFriesSize = (nextSize) => {
    setFriesSize(nextSize);
    if (nextSize === 'NONE') {
      setFriesAddonGrams(STANDARD_FRIES_GRAMS);
    }
  };

  const { isFriesProduct, isCustomizingDisabled, rows, friesAddon, extrasPerUnit } =
    computeMealCustomizationState({
      product,
      pricingMap,
      stepMap,
      selectedGrams,
      friesSize,
      friesAddonGrams,
      t,
      pick,
    });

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
    const friesPayload = friesAddon.enabled
      ? { grams: friesAddon.grams, price: friesAddon.totalPrice }
      : null;
    addItem(product, quantity, activeCustomizations, friesSize, null, null, friesPayload);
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
          {isCustomizingDisabled ? (
            <div className="p-4 rounded-2xl bg-[#F7F8F5] border border-neutral-200/70 text-xs sm:text-sm text-[#5A665F] leading-relaxed">
              {pick(
                'يُقدّم هذا الصنف جاهزاً بالكمية القياسية المحسوبة بدقة. اختر العدد المطلوب وأضفه إلى السلة مباشرة.',
                'This item is freshly prepared in its exact macro-counted portion. Choose your quantity and add directly to cart.'
              )}
            </div>
          ) : (
          <>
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
                      (+{row.stepPrice} {t('brand.currency')} {row.stepGrams === 50 ? t('customizer.per50g') : t('customizer.per100g')})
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
                    onClick={() => adjustIngredient(row.key, -row.stepGrams)}
                    disabled={row.selected <= row.minGrams}
                    className="w-9 h-9 rounded-xl bg-white border border-neutral-200 hover:border-[#129442] disabled:opacity-40 flex items-center justify-center cursor-pointer"
                    aria-label={`Decrease ${row.stepGrams}g`}
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-14 text-center font-extrabold text-sm text-[#111814]">
                    {row.selected}g
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustIngredient(row.key, row.stepGrams)}
                    className="w-9 h-9 rounded-xl bg-[#111814] hover:bg-[#129442] text-white flex items-center justify-center cursor-pointer"
                    aria-label={`Increase ${row.stepGrams}g`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Air-Fried Fries Add-On */}
          {!isFriesProduct && (
            <FriesAddonBox
              friesSize={friesSize}
              onSelectSize={handleSelectFriesSize}
              friesAddon={friesAddon}
              onAdjustGrams={adjustFriesAddon}
              t={t}
              pick={pick}
              compact
            />
          )}

          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#129442]/8 text-[#0B6A2E] text-xs leading-relaxed">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t('customizer.creditNote')}</span>
          </div>
          </>
          )}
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
