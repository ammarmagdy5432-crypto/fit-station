import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateFriesAddon, calculateItemCustomizations, generateOrderNumber } from '../src/lib/pricing.js';

const PRICING = {
  RICE: 30,
  CHICKEN: 60,
  BEEF: 80,
  VEGETABLES: 25,
  FRIES: 30,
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
    standardPortion: { chickenGrams: 190, riceGrams: 200, vegetablesGrams: 50, beefGrams: 0 },
  };
  const result = calculateItemCustomizations(
    chickenMeal,
    [{ ingredient: 'CHICKEN', selectedGrams: 390 }],
    PRICING
  );

  assert.equal(result.extraCostPerUnit, 120);
  assert.equal(result.customizations[0].extraGrams, 200);
});

test('Pricing engine: adding +50g increments calculates exact half-100g prices', () => {
  const chickenMeal = {
    standardPortion: { chickenGrams: 190, riceGrams: 200, vegetablesGrams: 50, beefGrams: 0 },
  };
  const result = calculateItemCustomizations(
    chickenMeal,
    [
      { ingredient: 'RICE', selectedGrams: 250 },
      { ingredient: 'CHICKEN', selectedGrams: 240 },
      { ingredient: 'VEGETABLES', selectedGrams: 100 },
    ],
    PRICING
  );

  assert.equal(result.extraCostPerUnit, 57.5);
  assert.equal(result.customizations[0].extraGrams, 50);
  assert.equal(result.customizations[0].extraPrice, 15);
  assert.equal(result.customizations[1].extraPrice, 30);
  assert.equal(result.customizations[2].extraPrice, 12.5);
});

test('Order number generator produces unique FS-YYMMDD-XXXXX codes', () => {
  const a = generateOrderNumber();
  const b = generateOrderNumber();
  assert.match(a, /^FS-\d{6}-\d{5}$/);
  assert.notEqual(a, b);
});

test('Pricing engine: standalone fries +-50g from 200g charges +15 EGP per +50g and 0 when reduced', () => {
  const standaloneFries = {
    price: 55,
    standardPortion: { friesGrams: 200, chickenGrams: 0, riceGrams: 0, beefGrams: 0, vegetablesGrams: 0 },
  };
  const added = calculateItemCustomizations(
    standaloneFries,
    [{ ingredient: 'FRIES', selectedGrams: 250 }],
    PRICING
  );
  assert.equal(added.extraCostPerUnit, 15);
  assert.equal(added.customizations[0].extraGrams, 50);
  assert.equal(added.customizations[0].extraPrice, 15);

  const reduced = calculateItemCustomizations(
    standaloneFries,
    [{ ingredient: 'FRIES', selectedGrams: 150 }],
    PRICING
  );
  assert.equal(reduced.extraCostPerUnit, 0);
  assert.equal(reduced.customizations[0].selectedGrams, 150);
  assert.equal(reduced.customizations[0].extraPrice, 0);
});

test('Pricing engine: meal add-on fries (200g @ 55 EGP) supports +-50g with +15 EGP per +50g', () => {
  assert.equal(calculateFriesAddon('NONE', 200, PRICING).totalPrice, 0);

  const std = calculateFriesAddon('STANDARD', 200, PRICING);
  assert.equal(std.selectedGrams, 200);
  assert.equal(std.extraPrice, 0);
  assert.equal(std.totalPrice, 55);

  const plus100 = calculateFriesAddon('STANDARD', 300, PRICING);
  assert.equal(plus100.extraGrams, 100);
  assert.equal(plus100.extraPrice, 30);
  assert.equal(plus100.totalPrice, 85);

  const minus50 = calculateFriesAddon('STANDARD', 150, PRICING);
  assert.equal(minus50.selectedGrams, 150);
  assert.equal(minus50.extraPrice, 0);
  assert.equal(minus50.totalPrice, 55);
});
