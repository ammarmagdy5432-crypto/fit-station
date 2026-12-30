/**
 * Authoritative server-side meal customization & pricing calculator.
 *
 * Rules:
 * - Standard extra prices per 100g (loaded from DB CustomizationPricing):
 *   Rice: 30 EGP, Chicken: 60 EGP, Beef: 80 EGP, Vegetables: 25 EGP, Fries: 30 EGP.
 * - Every additional 50g step increases price proportionally (e.g. +50g Rice/Fries: +15 EGP, +50g Chicken: +30 EGP, +50g Beef: +40 EGP, +50g Vegetables: +12.5 EGP).
 * - Reducing an ingredient below the standard portion NEVER reduces the base meal price.
 * - Never charges customers for extra grams they did not select.
 */

export const STANDARD_FRIES_GRAMS = 200;
export const STANDARD_FRIES_BASE_PRICE = 55;

const INGREDIENT_PORTION_FIELD = {
  RICE: 'riceGrams',
  CHICKEN: 'chickenGrams',
  BEEF: 'beefGrams',
  VEGETABLES: 'vegetablesGrams',
  FRIES: 'friesGrams',
};

export function calculateItemCustomizations(product, requestedCustomizations = [], pricingMap = {}) {
  const portion = product.standardPortion || {
    riceGrams: 0,
    chickenGrams: 0,
    beefGrams: 0,
    vegetablesGrams: 0,
    friesGrams: 0,
  };

  let extraCostPerUnit = 0;
  const resolved = [];

  for (const item of requestedCustomizations) {
    const ingredient = item.ingredient;
    const portionField = INGREDIENT_PORTION_FIELD[ingredient];
    if (!portionField) continue;

    const isPastaCarb =
      ingredient === 'RICE' && Number(portion.riceGrams || 0) === 0 && Number(portion.pastaGrams || 0) > 0;
    const standardGrams = isPastaCarb ? Number(portion.pastaGrams) : Number(portion[portionField] || 0);
    const selectedGrams = Math.max(0, Math.round(Number(item.selectedGrams ?? standardGrams)));

    // Only charge for grams strictly ABOVE the standard portion (supports 50g / 100g increments)
    const extraGrams = Math.max(0, selectedGrams - standardGrams);
    const pricePer100g = Number(pricingMap[ingredient] ?? 0);
    const extraPrice = Number(((extraGrams / 100) * pricePer100g).toFixed(2));

    if (selectedGrams !== standardGrams) {
      resolved.push({
        ingredient,
        standardGrams,
        selectedGrams,
        extraGrams,
        extraPrice,
      });
      extraCostPerUnit += extraPrice;
    }
  }

  return {
    customizations: resolved,
    extraCostPerUnit: Number(extraCostPerUnit.toFixed(2)),
  };
}

export function calculateFriesAddon(friesSize, requestedGrams, pricingMap = {}) {
  if (!friesSize || friesSize === 'NONE') {
    return {
      hasFries: false,
      standardGrams: 0,
      selectedGrams: 0,
      extraGrams: 0,
      basePrice: 0,
      extraPrice: 0,
      totalPrice: 0,
    };
  }

  const parsedGrams = Number(requestedGrams);
  const selectedGrams =
    requestedGrams != null && Number.isFinite(parsedGrams)
      ? Math.max(50, Math.round(parsedGrams))
      : STANDARD_FRIES_GRAMS;
  const extraGrams = Math.max(0, selectedGrams - STANDARD_FRIES_GRAMS);
  const ratePer100g = Number(pricingMap.FRIES ?? 30);
  const extraPrice = Number(((extraGrams / 100) * ratePer100g).toFixed(2));
  const totalPrice = Number((STANDARD_FRIES_BASE_PRICE + extraPrice).toFixed(2));

  return {
    hasFries: true,
    standardGrams: STANDARD_FRIES_GRAMS,
    selectedGrams,
    extraGrams,
    basePrice: STANDARD_FRIES_BASE_PRICE,
    extraPrice,
    totalPrice,
  };
}

export function generateOrderNumber() {
  const now = new Date();
  const y = String(now.getFullYear()).slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `FS-${y}${m}${d}-${rand}`;
}
