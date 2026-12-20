import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Flame, Search, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useCatalog } from '../context/CatalogContext';

export default function SearchModal({ isOpen, onClose }) {
  const { t, pick } = useI18n();
  const { products } = useCatalog();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.descriptionAr.toLowerCase().includes(q) ||
        p.descriptionEn.toLowerCase().includes(q) ||
        p.category?.nameAr?.toLowerCase().includes(q) ||
        p.category?.nameEn?.toLowerCase().includes(q)
    );
  }, [products, query]);

  const handleSelect = (slug) => {
    onClose();
    navigate(`/meal/${slug}`);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 sm:pt-24 px-4"
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#101512] border border-white/15 rounded-3xl shadow-2xl overflow-hidden text-white"
          >
            {/* Search Input Header */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/10">
              <Search className="w-5 h-5 text-[#78C832] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={pick('ابحث عن أي وجبة، بطاطس، باستا، سلطة...', 'Search meals, fries, pasta, salads...')}
                className="flex-1 bg-transparent text-white placeholder:text-neutral-400 text-sm sm:text-base focus:outline-none"
              />
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center text-neutral-300 cursor-pointer"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Instant Results */}
            <div className="max-h-[62vh] overflow-y-auto p-3 space-y-1.5">
              {results.length === 0 ? (
                <div className="py-10 text-center text-sm text-neutral-400">
                  {t('featured.noResults')}
                </div>
              ) : (
                results.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelect(p.slug)}
                    className="w-full flex items-center justify-between gap-3 p-2.5 rounded-2xl hover:bg-white/8 transition-colors text-start cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={p.images?.[0]?.url || '/assets/fit-station-meals-final/grilled-chicken-breast.jpg'}
                        alt={pick(p.nameAr, p.nameEn)}
                        className="w-14 h-12 rounded-xl object-cover bg-black shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-white truncate">
                          {pick(p.nameAr, p.nameEn)}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-neutral-400 mt-0.5">
                          {p.category && <span>{pick(p.category.nameAr, p.category.nameEn)}</span>}
                          {p.nutrition && (
                            <span className="inline-flex items-center gap-0.5 text-[#78C832]">
                              <Flame className="w-3 h-3" />
                              {p.nutrition.calories}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#78C832] text-[#080B09] text-xs font-extrabold shrink-0">
                      {Number(p.price)} {t('brand.currency')}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
