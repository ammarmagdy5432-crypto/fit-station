import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Plus, SlidersHorizontal } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCart } from '../context/CartContext';

const CARD_VARIANTS = [
  { initial: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } },
  { initial: { opacity: 0, y: 14, scale: 0.985 }, visible: { opacity: 1, y: 0, scale: 1 } },
];

export default function MealCard({ product, glass = false, index = 0 }) {
  const { t, pick } = useI18n();
  const { addItem } = useCart();
  const navigate = useNavigate();

  const imgUrl =
    product.images?.[0]?.url || '/assets/fit-station-meals-final/grilled-chicken-breast.jpg';
  const nutrition = product.nutrition;
  const portion = product.standardPortion;
  const anim = CARD_VARIANTS[index % CARD_VARIANTS.length];

  const openOrderPage = () => {
    navigate(`/meal/${product.slug}`);
  };

  return (
    <motion.article
      onClick={openOrderPage}
      initial={anim.initial}
      whileInView={anim.visible}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.85,
        delay: (index % 4) * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -5, transition: { duration: 0.25 } }}
      className={`group rounded-2xl overflow-hidden transition-all duration-300 flex flex-col cursor-pointer ${
        glass
          ? 'bg-[#101512] border border-white/10 hover:border-[#78C832]/55 shadow-lg shadow-black/40'
          : 'bg-white border border-neutral-200/90 shadow-xs hover:shadow-xl hover:shadow-black/6 hover:border-[#129442]/40'
      }`}
    >
      {/* Meal Photo */}
      <div className="relative aspect-[16/10] bg-[#0B0F0D] overflow-hidden">
        <img
          src={imgUrl}
          alt={pick(product.nameAr, product.nameEn)}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15" />

        {nutrition && (
          <div className="absolute top-2.5 start-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A0E0C]/85 backdrop-blur-md text-white text-[11px] font-bold border border-white/10">
            <Flame className="w-3 h-3 text-[#78C832]" />
            <span>
              {nutrition.calories} {t('featured.calories')}
            </span>
          </div>
        )}
        <div className="absolute bottom-2.5 end-2.5 px-3 py-1 rounded-full bg-[#78C832] text-[#080B09] text-xs font-extrabold shadow-md">
          {Number(product.price)} {t('brand.currency')}
        </div>
      </div>

      {/* Content — Compact & Balanced for 4-per-row Luxury Grid */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-2">
          <h3
            className={`font-display font-extrabold text-[15px] leading-snug line-clamp-1 ${
              glass ? 'text-white group-hover:text-[#78C832]' : 'text-[#111814] group-hover:text-[#129442]'
            } transition-colors`}
          >
            {pick(product.nameAr, product.nameEn)}
          </h3>

          <p
            className={`text-xs line-clamp-2 leading-relaxed ${
              glass ? 'text-neutral-400' : 'text-[#5A665F]'
            }`}
          >
            {pick(product.descriptionAr, product.descriptionEn)}
          </p>

          {portion && (
            <div
              className={`text-[10.5px] font-semibold px-2.5 py-1 rounded-lg leading-snug ${
                glass
                  ? 'text-[#78C832] bg-[#129442]/15 border border-[#78C832]/15'
                  : 'text-[#129442] bg-[#129442]/8'
              }`}
            >
              {pick(portion.summaryAr, portion.summaryEn)}
            </div>
          )}

          {nutrition && (
            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              <div
                className={`rounded-lg py-1.5 px-1 text-center ${
                  glass ? 'bg-white/5 border border-white/6' : 'bg-[#F7F8F5]'
                }`}
              >
                <div className={`text-[9.5px] ${glass ? 'text-neutral-400' : 'text-[#5A665F]'}`}>
                  {t('featured.protein')}
                </div>
                <div className={`text-xs font-extrabold ${glass ? 'text-[#78C832]' : 'text-[#129442]'}`}>
                  {Number(nutrition.proteinGrams)}g
                </div>
              </div>
              <div
                className={`rounded-lg py-1.5 px-1 text-center ${
                  glass ? 'bg-white/5 border border-white/6' : 'bg-[#F7F8F5]'
                }`}
              >
                <div className={`text-[9.5px] ${glass ? 'text-neutral-400' : 'text-[#5A665F]'}`}>
                  {t('featured.carbs')}
                </div>
                <div className={`text-xs font-extrabold ${glass ? 'text-white' : 'text-[#111814]'}`}>
                  {Number(nutrition.carbsGrams)}g
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div
          className={`flex items-center gap-1.5 pt-2.5 border-t ${
            glass ? 'border-white/8' : 'border-neutral-100'
          }`}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              openOrderPage();
            }}
            className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
              glass
                ? 'bg-white/6 hover:bg-white/14 border-white/12 text-neutral-200'
                : 'border-neutral-200 hover:border-[#129442] text-[#111814] hover:text-[#129442]'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span className="truncate">{t('featured.viewDetails')}</span>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              addItem(product, 1, [], 'NONE', null, e);
            }}
            className={`inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-white text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
              glass
                ? 'bg-[#129442] hover:bg-[#15a84b]'
                : 'bg-[#111814] hover:bg-[#129442]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t('featured.addToOrder')}</span>
          </button>
        </div>
      </div>
    </motion.article>
  );
}
