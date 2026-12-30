export const DEFAULT_PRICING = {
  RICE: 30,
  CHICKEN: 60,
  BEEF: 80,
  VEGETABLES: 25,
  FRIES: 30,
};

export const PORTION_KEYS = [
  { key: 'RICE', field: 'riceGrams' },
  { key: 'CHICKEN', field: 'chickenGrams' },
  { key: 'BEEF', field: 'beefGrams' },
  { key: 'VEGETABLES', field: 'vegetablesGrams' },
  { key: 'FRIES', field: 'friesGrams' },
];

export const STANDARD_FRIES_GRAMS = 200;
export const STANDARD_FRIES_BASE_PRICE = 55;
export const MIN_FRIES_GRAMS = 50;
export const MAX_CUSTOM_GRAMS = 1000;

export const FRIES_OPTIONS = [
  { id: 'NONE', labelAr: 'بدون بطاطس', labelEn: 'No Fries', price: 0 },
  {
    id: 'STANDARD',
    labelAr: 'بطاطس إير فراير (200 جم)',
    labelEn: 'Air-Fried Fries (200g)',
    price: STANDARD_FRIES_BASE_PRICE,
  },
];

export function buildPricingMaps(pricingList = []) {
  const pricingMap = { ...DEFAULT_PRICING };
  const stepMap = { RICE: 50, CHICKEN: 50, BEEF: 50, VEGETABLES: 50, FRIES: 50 };
  for (const p of pricingList) {
    pricingMap[p.ingredient] = Number(p.pricePer100g);
    stepMap[p.ingredient] = Number(p.stepGrams || 50);
  }
  return { pricingMap, stepMap };
}

export function getInitialSelectedGrams(product, isPastaMeal) {
  if (!product) return {};
  const sp = product.standardPortion || {};
  const isFriesSlug = Boolean(product.slug?.startsWith('air-fried-fries'));
  const initial = {};
  for (const item of PORTION_KEYS) {
    if (item.key === 'RICE' && isPastaMeal) {
      initial[item.key] = Number(sp.pastaGrams || 200);
    } else if (item.key === 'FRIES' && isFriesSlug) {
      initial[item.key] = Number(sp.friesGrams || STANDARD_FRIES_GRAMS);
    } else {
      initial[item.key] = Number(sp[item.field] || 0);
    }
  }
  return initial;
}

export function computeMealCustomizationState({
  product,
  pricingMap,
  stepMap,
  selectedGrams,
  friesSize,
  friesAddonGrams,
  t,
  pick,
}) {
  const sp = product?.standardPortion || {};
  const catSlug = product?.category?.slug;
  const isFriesSlug = Boolean(product?.slug?.startsWith('air-fried-fries'));
  const effectiveFriesGrams = isFriesSlug
    ? Number(sp.friesGrams || STANDARD_FRIES_GRAMS)
    : Number(sp.friesGrams || 0);

  const isPastaMeal =
    catSlug === 'pasta' || (Number(sp.pastaGrams || 0) > 0 && Number(sp.riceGrams || 0) === 0);
  const isRiceMeal = !isPastaMeal && Number(sp.riceGrams || 0) > 0;

  const isFriesProduct =
    effectiveFriesGrams > 0 &&
    Number(sp.chickenGrams || 0) === 0 &&
    Number(sp.beefGrams || 0) === 0 &&
    Number(sp.riceGrams || 0) === 0 &&
    Number(sp.pastaGrams || 0) === 0 &&
    Number(sp.vegetablesGrams || 0) === 0;

  const hasAnyPortionGrams =
    Number(sp.chickenGrams || 0) > 0 ||
    Number(sp.beefGrams || 0) > 0 ||
    Number(sp.riceGrams || 0) > 0 ||
    Number(sp.pastaGrams || 0) > 0 ||
    Number(sp.vegetablesGrams || 0) > 0 ||
    effectiveFriesGrams > 0;

  const isCustomizingDisabled =
    !hasAnyPortionGrams || catSlug === 'desserts' || catSlug === 'ready-to-eat';

  const visiblePortionKeys = isCustomizingDisabled
    ? []
    : PORTION_KEYS.filter(({ key }) => {
        if (isFriesProduct) return key === 'FRIES';
        if (key === 'FRIES') return effectiveFriesGrams > 0;

        const isChickenMeal =
          catSlug === 'chicken' ||
          (Number(sp.chickenGrams || 0) > 0 && Number(sp.beefGrams || 0) === 0);
        const isBeefMeal =
          catSlug === 'beef' ||
          (Number(sp.beefGrams || 0) > 0 && Number(sp.chickenGrams || 0) === 0);

        if (isChickenMeal && key === 'BEEF') return false;
        if (isBeefMeal && key === 'CHICKEN') return false;
        if (key === 'RICE' && !isPastaMeal && Number(sp.riceGrams || 0) === 0) return false;
        return true;
      });

  const rows = visiblePortionKeys.map(({ key, field }) => {
    const standard =
      key === 'RICE' && isPastaMeal
        ? Number(sp.pastaGrams || 200)
        : key === 'FRIES'
        ? effectiveFriesGrams
        : Number(sp[field] || 0);
    const minGrams = key === 'FRIES' ? MIN_FRIES_GRAMS : 0;
    const selected = Math.max(minGrams, Number(selectedGrams[key] ?? standard));
    const extraGrams = Math.max(0, selected - standard);
    const rate = pricingMap[key] || 0;
    const stepGrams = stepMap[key] || 50;
    const stepPrice = Number(((rate * stepGrams) / 100).toFixed(2));
    const extraPrice = Number(((extraGrams / 100) * rate).toFixed(2));
    const label =
      key === 'RICE' && isPastaMeal ? pick('الباستا', 'Pasta') : t(`customizer.ingredients.${key}`);
    return {
      key,
      label,
      standard,
      selected,
      minGrams,
      extraGrams,
      rate,
      stepGrams,
      stepPrice,
      extraPrice,
    };
  });

  const friesEnabled = !isFriesProduct && Boolean(friesSize && friesSize !== 'NONE');
  const friesRate = pricingMap.FRIES || 30;
  const friesStepGrams = stepMap.FRIES || 50;
  const friesStepPrice = Number(((friesRate * friesStepGrams) / 100).toFixed(2));
  const safeFriesGrams = Math.max(
    MIN_FRIES_GRAMS,
    Math.min(MAX_CUSTOM_GRAMS, Number(friesAddonGrams || STANDARD_FRIES_GRAMS))
  );
  const friesExtraGrams = friesEnabled ? Math.max(0, safeFriesGrams - STANDARD_FRIES_GRAMS) : 0;
  const friesExtraPrice = friesEnabled
    ? Number(((friesExtraGrams / 100) * friesRate).toFixed(2))
    : 0;
  const friesTotalPrice = friesEnabled
    ? Number((STANDARD_FRIES_BASE_PRICE + friesExtraPrice).toFixed(2))
    : 0;

  const friesAddon = {
    enabled: friesEnabled,
    grams: safeFriesGrams,
    standardGrams: STANDARD_FRIES_GRAMS,
    minGrams: MIN_FRIES_GRAMS,
    maxGrams: MAX_CUSTOM_GRAMS,
    stepGrams: friesStepGrams,
    stepPrice: friesStepPrice,
    extraGrams: friesExtraGrams,
    basePrice: STANDARD_FRIES_BASE_PRICE,
    extraPrice: friesExtraPrice,
    totalPrice: friesTotalPrice,
  };

  const extrasPerUnit = Number(
    (rows.reduce((sum, r) => sum + r.extraPrice, 0) + friesTotalPrice).toFixed(2)
  );

  return {
    isPastaMeal,
    isRiceMeal,
    isFriesProduct,
    isCustomizingDisabled,
    rows,
    friesAddon,
    extrasPerUnit,
  };
}
