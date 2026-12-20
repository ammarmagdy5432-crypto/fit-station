import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateItemCustomizations, generateOrderNumber } from '../src/lib/pricing.js';

const PRICING = {
  RICE: 30,
  CHICKEN: 60,
  BEEF: 80,
  VEGETABLES: 25,
};

const SAMPLE_BEEF_MEAL = {
  id: 'beef-steak-id',
  price: 255,
  standardPortion: {
    beefGrams: 130,
    riceGrams: 200,
    vegetablesGrams: 50,
    chickenGrams: 0,
  },
};

test('Pricing engine: adding +100g rice (+30), +100g beef (+80), +100g veggies (+25) calculates exact extra cost', () => {
  const result = calculateItemCustomizations(
    SAMPLE_BEEF_MEAL,
    [
      { ingredient: 'RICE', selectedGrams: 300 },
      { ingredient: 'BEEF', selectedGrams: 230 },
      { ingredient: 'VEGETABLES', selectedGrams: 150 },
    ],
    PRICING
  );

  assert.equal(result.extraCostPerUnit, 135);
  assert.equal(result.customizations.length, 3);
  assert.equal(result.customizations[0].extraGrams, 100);
  assert.equal(result.customizations[0].extraPrice, 30);
});

test('Pricing engine: reducing ingredients below standard portion NEVER reduces base meal price', () => {
  const result = calculateItemCustomizations(
    SAMPLE_BEEF_MEAL,
    [
      { ingredient: 'RICE', selectedGrams: 100 },
      { ingredient: 'BEEF', selectedGrams: 100 },
      { ingredient: 'VEGETABLES', selectedGrams: 0 },
    ],
    PRICING
  );

  assert.equal(result.extraCostPerUnit, 0);
  for (const c of result.customizations) {
    assert.equal(c.extraGrams, 0);
    assert.equal(c.extraPrice, 0);
  }
});

test('Pricing engine: adding +200g chicken adds exact 120 EGP', () => {
  const chickenMeal = {
    standardPortion: { chickenGrams: 170, riceGrams: 200, vegetablesGrams: 50, beefGrams: 0 },
  };
  const result = calculateItemCustomizations(
    chickenMeal,
    [{ ingredient: 'CHICKEN', selectedGrams: 370 }],
    PRICING
  );

  assert.equal(result.extraCostPerUnit, 120);
  assert.equal(result.customizations[0].extraGrams, 200);
});

test('Order number generator produces unique FS-YYMMDD-XXXXX codes', () => {
  const a = generateOrderNumber();
  const b = generateOrderNumber();
  assert.match(a, /^FS-\d{6}-\d{5}$/);
  assert.notEqual(a, b);
});
