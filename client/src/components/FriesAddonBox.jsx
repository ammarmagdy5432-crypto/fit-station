import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { FRIES_OPTIONS, STANDARD_FRIES_GRAMS } from '../lib/customizer';

export default function FriesAddonBox({
  friesSize,
  onSelectSize,
  friesAddon,
  onAdjustGrams,
  t,
  pick,
  compact = false,
}) {
  return (
    <div
      className={`${compact ? 'p-3.5 space-y-2' : 'p-4 space-y-3'} rounded-2xl bg-[#F7F8F5] border border-neutral-200/80`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-sm text-[#111814]">
          {pick('إضافة بطاطس إير فراير (بدون قلي)', 'Add Air-Fried Crispy Fries')}
        </span>
        {friesAddon.enabled && (
          <span className="text-xs font-extrabold text-[#129442]">
            +{friesAddon.totalPrice} {t('brand.currency')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {FRIES_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelectSize(opt.id)}
            className={`${compact ? 'py-2 px-2.5' : 'px-3 py-2.5'} rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
              friesSize === opt.id
                ? 'bg-[#129442] text-white border-[#129442] shadow-sm'
                : 'bg-white text-[#111814] border-neutral-200 hover:border-[#129442]'
            }`}
          >
            <div>{pick(opt.labelAr, opt.labelEn)}</div>
            {opt.price > 0 && (
              <div
                className={`text-[10px] mt-0.5 ${
                  friesSize === opt.id ? 'text-[#d9f99d]' : 'text-[#129442]'
                }`}
              >
                +{opt.price} {t('brand.currency')}
              </div>
            )}
          </button>
        ))}
      </div>

      {friesAddon.enabled && (
        <div className="pt-2.5 border-t border-neutral-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="font-bold text-xs sm:text-sm text-[#111814]">
              {pick('تخصيص وزن البطاطس', 'Customize Fries Weight')}
              <span className="ms-2 text-xs font-semibold text-[#129442]">
                (+{friesAddon.stepPrice} {t('brand.currency')}{' '}
                {friesAddon.stepGrams === 50 ? t('customizer.per50g') : t('customizer.per100g')})
              </span>
            </div>
            <div className="text-xs text-[#5A665F] flex flex-wrap gap-3">
              <span>
                {t('customizer.standard')}: <strong>{STANDARD_FRIES_GRAMS}g</strong>
              </span>
              <span>
                {t('customizer.selected')}: <strong>{friesAddon.grams}g</strong>
              </span>
              {friesAddon.extraGrams > 0 && (
                <span className="text-[#129442] font-bold">
                  +{friesAddon.extraGrams}g (+{friesAddon.extraPrice} {t('brand.currency')})
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAdjustGrams(-friesAddon.stepGrams)}
              disabled={friesAddon.grams <= friesAddon.minGrams}
              className="w-9 h-9 rounded-xl bg-white border border-neutral-200 hover:border-[#129442] disabled:opacity-40 flex items-center justify-center cursor-pointer"
              aria-label={`Decrease fries ${friesAddon.stepGrams}g`}
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-14 text-center font-extrabold text-sm text-[#111814]">
              {friesAddon.grams}g
            </span>
            <button
              type="button"
              onClick={() => onAdjustGrams(friesAddon.stepGrams)}
              disabled={friesAddon.grams >= friesAddon.maxGrams}
              className="w-9 h-9 rounded-xl bg-[#111814] hover:bg-[#129442] disabled:opacity-40 text-white flex items-center justify-center cursor-pointer transition-colors"
              aria-label={`Increase fries ${friesAddon.stepGrams}g`}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
