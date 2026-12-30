import React, { useEffect, useState } from 'react';
import { Calculator, Flame, Image as ImageIcon, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { api, resolveMealImage } from '../lib/api';

function buildSummary(portion) {
  const arParts = [];
  const enParts = [];
  if (Number(portion.chickenGrams) > 0) {
    arParts.push(`${portion.chickenGrams} جم دجاج`);
    enParts.push(`${portion.chickenGrams}g chicken`);
  }
  if (Number(portion.beefGrams) > 0) {
    arParts.push(`${portion.beefGrams} جم لحم`);
    enParts.push(`${portion.beefGrams}g beef`);
  }
  if (Number(portion.riceGrams) > 0) {
    arParts.push(`${portion.riceGrams} جم أرز`);
    enParts.push(`${portion.riceGrams}g rice`);
  }
  if (Number(portion.pastaGrams) > 0) {
    arParts.push(`${portion.pastaGrams} جم باستا`);
    enParts.push(`${portion.pastaGrams}g pasta`);
  }
  if (Number(portion.vegetablesGrams) > 0) {
    arParts.push(`${portion.vegetablesGrams} جم خضار`);
    enParts.push(`${portion.vegetablesGrams}g veggies`);
  }
  if (Number(portion.friesGrams) > 0) {
    arParts.push(`${portion.friesGrams} جم بطاطس إير فراير`);
    enParts.push(`${portion.friesGrams}g air-fried fries`);
  }
  return {
    summaryAr: arParts.length ? arParts.join(' • ') : 'وجبة صحية متوازنة',
    summaryEn: enParts.length ? enParts.join(' • ') : 'Balanced healthy meal',
  };
}

function getInitialForm(product, categories) {
  if (product) {
    return {
      categoryId: product.categoryId || categories[0]?.id || '',
      nameAr: product.nameAr || '',
      nameEn: product.nameEn || '',
      descriptionAr: product.descriptionAr || '',
      descriptionEn: product.descriptionEn || '',
      price: Number(product.price || 0),
      imageUrl: product.images?.[0]?.url || '/assets/meals/grilled-chicken-breast.jpg',
      isAvailable: product.isAvailable !== false,
      isFeatured: Boolean(product.isFeatured),
      calories: Number(product.nutrition?.calories ?? 550),
      proteinGrams: Number(product.nutrition?.proteinGrams ?? 45),
      netProtein: Number(product.nutrition?.netProtein ?? 42),
      carbsGrams: Number(product.nutrition?.carbsGrams ?? 50),
      fatGrams: Number(product.nutrition?.fatGrams ?? 14),
      chickenGrams: Number(product.standardPortion?.chickenGrams ?? 0),
      beefGrams: Number(product.standardPortion?.beefGrams ?? 0),
      riceGrams: Number(product.standardPortion?.riceGrams ?? 0),
      pastaGrams: Number(product.standardPortion?.pastaGrams ?? 0),
      vegetablesGrams: Number(product.standardPortion?.vegetablesGrams ?? 0),
      friesGrams: Number(product.standardPortion?.friesGrams ?? 0),
      summaryAr: product.standardPortion?.summaryAr || '',
      summaryEn: product.standardPortion?.summaryEn || '',
    };
  }
  return {
    categoryId: categories[0]?.id || '',
    nameAr: '',
    nameEn: '',
    descriptionAr: '',
    descriptionEn: '',
    price: 200,
    imageUrl: '/assets/meals/grilled-chicken-breast.jpg',
    isAvailable: true,
    isFeatured: false,
    calories: 560,
    proteinGrams: 48,
    netProtein: 44,
    carbsGrams: 52,
    fatGrams: 14,
    chickenGrams: 190,
    beefGrams: 0,
    riceGrams: 200,
    pastaGrams: 0,
    vegetablesGrams: 50,
    friesGrams: 0,
    summaryAr: '190 جم دجاج • 200 جم أرز • 50 جم خضار',
    summaryEn: '190g chicken • 200g rice • 50g veggies',
  };
}

export default function AdminProductModal({ product, categories, token, onClose, onSaved }) {
  const { pick } = useI18n();
  const isEditing = Boolean(product);
  const [form, setForm] = useState(() => getInitialForm(product, categories));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(getInitialForm(product, categories));
  }, [product, categories]);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleCategoryChange = (newCatId) => {
    setField('categoryId', newCatId);
    if (isEditing) return; // Don't overwrite grams when editing existing meal
    const cat = categories.find((c) => c.id === newCatId);
    const slug = cat?.slug || '';
    let preset = { chickenGrams: 190, beefGrams: 0, riceGrams: 200, pastaGrams: 0, vegetablesGrams: 50, friesGrams: 0 };
    if (slug === 'beef') {
      preset = { chickenGrams: 0, beefGrams: 130, riceGrams: 200, pastaGrams: 0, vegetablesGrams: 50, friesGrams: 0 };
    } else if (slug === 'pasta') {
      preset = { chickenGrams: 190, beefGrams: 0, riceGrams: 0, pastaGrams: 200, vegetablesGrams: 0, friesGrams: 0 };
    } else if (slug === 'salads') {
      preset = { chickenGrams: 120, beefGrams: 0, riceGrams: 0, pastaGrams: 0, vegetablesGrams: 200, friesGrams: 0 };
    } else if (slug === 'tayebat') {
      preset = { chickenGrams: 190, beefGrams: 0, riceGrams: 200, pastaGrams: 0, vegetablesGrams: 50, friesGrams: 0 };
    } else if (slug === 'desserts' || slug === 'ready-to-eat' || slug === 'sides') {
      preset = { chickenGrams: 0, beefGrams: 0, riceGrams: 0, pastaGrams: 0, vegetablesGrams: 0, friesGrams: 0 };
    }
    const summaries = buildSummary(preset);
    setForm((prev) => ({ ...prev, categoryId: newCatId, ...preset, ...summaries }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await api.adminUploadProductImage(token, fd);
      if (res?.url) {
        setField('imageUrl', res.url);
      }
    } catch (err) {
      setError(err.message || pick('فشل رفع الصورة', 'Image upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleAutoCalories = () => {
    const calc = Math.round(
      Number(form.proteinGrams || 0) * 4 +
        Number(form.carbsGrams || 0) * 4 +
        Number(form.fatGrams || 0) * 9
    );
    setField('calories', calc);
  };

  const handleAutoSummary = () => {
    const { summaryAr, summaryEn } = buildSummary(form);
    setForm((prev) => ({ ...prev, summaryAr, summaryEn }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const generated = buildSummary(form);
      const payload = {
        categoryId: form.categoryId,
        nameAr: form.nameAr.trim(),
        nameEn: form.nameEn.trim() || form.nameAr.trim(),
        descriptionAr: form.descriptionAr.trim(),
        descriptionEn: form.descriptionEn.trim() || form.descriptionAr.trim(),
        price: Number(form.price),
        imageUrl: form.imageUrl.trim() || '/assets/meals/grilled-chicken-breast.jpg',
        isAvailable: Boolean(form.isAvailable),
        isFeatured: Boolean(form.isFeatured),
        nutrition: {
          calories: Math.max(0, Math.round(Number(form.calories || 0))),
          proteinGrams: Math.max(0, Number(form.proteinGrams || 0)),
          netProtein: Math.max(0, Number(form.netProtein || 0)),
          carbsGrams: Math.max(0, Number(form.carbsGrams || 0)),
          fatGrams: Math.max(0, Number(form.fatGrams || 0)),
        },
        standardPortion: {
          riceGrams: Math.max(0, Math.round(Number(form.riceGrams || 0))),
          chickenGrams: Math.max(0, Math.round(Number(form.chickenGrams || 0))),
          beefGrams: Math.max(0, Math.round(Number(form.beefGrams || 0))),
          vegetablesGrams: Math.max(0, Math.round(Number(form.vegetablesGrams || 0))),
          pastaGrams: Math.max(0, Math.round(Number(form.pastaGrams || 0))),
          friesGrams: Math.max(0, Math.round(Number(form.friesGrams || 0))),
          summaryAr: form.summaryAr.trim() || generated.summaryAr,
          summaryEn: form.summaryEn.trim() || generated.summaryEn,
        },
      };

      if (isEditing) {
        await api.adminUpdateProduct(token, product.id, payload);
      } else {
        await api.adminCreateProduct(token, payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || pick('حدث خطأ أثناء الحفظ', 'Failed to save product'));
    } finally {
      setSaving(false);
    }
  };

  // Live macro percentage distribution
  const pKcal = Number(form.proteinGrams || 0) * 4;
  const cKcal = Number(form.carbsGrams || 0) * 4;
  const fKcal = Number(form.fatGrams || 0) * 9;
  const totalMacroKcal = Math.max(1, pKcal + cKcal + fKcal);
  const pPct = Math.round((pKcal / totalMacroKcal) * 100);
  const cPct = Math.round((cKcal / totalMacroKcal) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl border border-neutral-200">
        {/* Modal Header */}
        <div className="sticky top-0 z-10 bg-[#0A0E0C] text-white px-6 py-4 flex items-center justify-between rounded-t-3xl">
          <div>
            <div className="text-[11px] font-bold text-[#78C832] uppercase tracking-wider">
              {isEditing ? pick('تعديل كامل للوجبة', 'Edit Meal Details') : pick('إضافة وجبة باحترافية', 'Add New Meal')}
            </div>
            <h3 className="font-display text-lg font-extrabold">
              {isEditing ? pick(product.nameAr, product.nameEn) : pick('منتج جديد في المنيو', 'New Menu Item')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-6">
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
              {error}
            </div>
          )}

          {/* 1. Image Upload & Preview */}
          <div className="bg-[#F7F9F6] rounded-2xl p-4 border border-neutral-200/80 flex flex-col sm:flex-row items-center gap-4">
            <div className="w-28 h-28 rounded-2xl overflow-hidden bg-neutral-900 border border-neutral-200 shrink-0 relative">
              {form.imageUrl ? (
                <img src={resolveMealImage(form.imageUrl)} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-500">
                  <ImageIcon className="w-8 h-8" />
                </div>
              )}
              {uploading && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-[#78C832] animate-spin" />
                </div>
              )}
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-[#111814]">
                  {pick('صورة الوجبة', 'Meal Image')}
                </label>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#129442] hover:bg-[#0e7a36] text-white text-xs font-bold cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? pick('جاري الرفع...', 'Uploading...') : pick('رفع صورة من الجهاز', 'Upload Image')}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                value={form.imageUrl}
                onChange={(e) => setField('imageUrl', e.target.value)}
                placeholder="/assets/meals/..."
                dir="ltr"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-neutral-300 text-xs font-mono text-neutral-700"
              />
              <p className="text-[11px] text-[#5A665F]">
                {pick('ارفع صورة مباشرة (PNG / JPG / WebP) أو الصق رابط الصورة.', 'Upload an image directly (PNG/JPG/WebP) or paste an image URL.')}
              </p>
            </div>
          </div>

          {/* 2. Basic Info & Descriptions */}
          <div className="space-y-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#129442]">
              {pick('1. البيانات الأساسية والسعر', '1. Basic Info & Pricing')}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {pick('القسم (السيكشن)', 'Category')}
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pick(c.nameAr, c.nameEn)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {pick('السعر (ج.م)', 'Price (EGP)')}
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.5"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-extrabold text-[#129442]"
                />
              </div>

              <div className="flex items-end gap-3 pb-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#111814] bg-neutral-100 px-3 py-2.5 rounded-xl flex-1 justify-center">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setField('isAvailable', e.target.checked)}
                    className="accent-[#129442] w-4 h-4"
                  />
                  <span>{pick('متاح', 'Available')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#111814] bg-neutral-100 px-3 py-2.5 rounded-xl flex-1 justify-center">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setField('isFeatured', e.target.checked)}
                    className="accent-[#129442] w-4 h-4"
                  />
                  <span>{pick('مميز', 'Featured')}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {pick('اسم الوجبة بالعربية', 'Arabic Name')} *
                </label>
                <input
                  required
                  value={form.nameAr}
                  onChange={(e) => setField('nameAr', e.target.value)}
                  placeholder="مثال: دجاج مشوي بالأعشاب"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {pick('اسم الوجبة بالإنجليزية', 'English Name')} *
                </label>
                <input
                  required
                  dir="ltr"
                  value={form.nameEn}
                  onChange={(e) => setField('nameEn', e.target.value)}
                  placeholder="e.g. Herb Grilled Chicken"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {pick('الوصف بالعربية', 'Arabic Description')} *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.descriptionAr}
                  onChange={(e) => setField('descriptionAr', e.target.value)}
                  placeholder="مثال: صدور دجاج مشوية بتتبيلة الأعشاب الطبيعية مع الأرز وخضار السوتيه"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111814] mb-1">
                  {pick('الوصف بالإنجليزية', 'English Description')} *
                </label>
                <textarea
                  required
                  rows={3}
                  dir="ltr"
                  value={form.descriptionEn}
                  onChange={(e) => setField('descriptionEn', e.target.value)}
                  placeholder="Describe ingredients, seasoning, and cooking method..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm resize-none"
                />
              </div>
            </div>
          </div>

          {/* 3. Nutrition & Macros (Sliders + Live Percentage Bar) */}
          <div className="bg-[#0C110E] text-white rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#78C832]" />
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#78C832]">
                  {pick('2. القيم الغذائية ونسبة البروتين (الماكروز)', '2. Nutrition & Macros')}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleAutoCalories}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-[#129442] text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>{pick('احسب السعرات تلقائياً', 'Auto-calc Calories')}</span>
              </button>
            </div>

            {/* Live Macro Ratio Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-bold text-neutral-300">
                <span className="text-[#78C832]">{pick(`بروتين ${pPct}%`, `Protein ${pPct}%`)}</span>
                <span className="text-amber-400">{pick(`كارب ${cPct}%`, `Carbs ${cPct}%`)}</span>
                <span className="text-rose-400">{pick(`دهون ${fPct}%`, `Fat ${fPct}%`)}</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex bg-white/10">
                <div style={{ width: `${pPct}%` }} className="bg-[#78C832] transition-all duration-300" />
                <div style={{ width: `${cPct}%` }} className="bg-amber-400 transition-all duration-300" />
                <div style={{ width: `${fPct}%` }} className="bg-rose-400 transition-all duration-300" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { key: 'netProtein', label: pick('بروتين صافي (جم)', 'Net Protein (g)'), max: 120, color: 'accent-[#78C832]' },
                { key: 'proteinGrams', label: pick('إجمالي البروتين (جم)', 'Total Protein (g)'), max: 120, color: 'accent-[#78C832]' },
                { key: 'carbsGrams', label: pick('كارب (جم)', 'Carbs (g)'), max: 150, color: 'accent-amber-400' },
                { key: 'fatGrams', label: pick('دهون (جم)', 'Fat (g)'), max: 80, color: 'accent-rose-400' },
                { key: 'calories', label: pick('السعرات (Kcal)', 'Calories'), max: 1500, color: 'accent-white' },
              ].map((m) => (
                <div key={m.key} className="bg-white/5 border border-white/10 rounded-xl p-2.5 space-y-1.5">
                  <label className="block text-[10px] font-bold text-neutral-300">{m.label}</label>
                  <input
                    type="number"
                    min="0"
                    step={m.key === 'calories' ? '1' : '0.5'}
                    value={form[m.key]}
                    onChange={(e) => setField(m.key, e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-sm font-extrabold text-white"
                  />
                  <input
                    type="range"
                    min="0"
                    max={m.max}
                    value={Math.min(m.max, Number(form[m.key] || 0))}
                    onChange={(e) => setField(m.key, e.target.value)}
                    className={`w-full h-1.5 cursor-pointer ${m.color}`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* 4. Standard Portion Grams */}
          <div className="space-y-3.5 bg-[#F7F9F6] rounded-2xl p-4 border border-neutral-200/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#129442]">
                {pick('3. جرامات الوجبة الأساسية (للتخصيص)', '3. Standard Portion Grams')}
              </h4>
              <button
                type="button"
                onClick={handleAutoSummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-neutral-300 hover:border-[#129442] text-[11px] font-bold text-[#111814] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#129442]" />
                <span>{pick('توليد ملخص الجرامات تلقائياً', 'Auto-fill Summary')}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              {[
                { key: 'chickenGrams', label: pick('دجاج (جم)', 'Chicken (g)') },
                { key: 'beefGrams', label: pick('لحم (جم)', 'Beef (g)') },
                { key: 'riceGrams', label: pick('أرز (جم)', 'Rice (g)') },
                { key: 'pastaGrams', label: pick('باستا (جم)', 'Pasta (g)') },
                { key: 'vegetablesGrams', label: pick('خضار (جم)', 'Veggies (g)') },
                { key: 'friesGrams', label: pick('بطاطس (جم)', 'Fries (g)') },
              ].map((g) => (
                <div key={g.key}>
                  <label className="block text-[11px] font-bold text-[#5A665F] mb-1">{g.label}</label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={form[g.key]}
                    onChange={(e) => setField(g.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-300 text-sm font-bold"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5A665F] mb-1">
                  {pick('ملخص المكونات بالعربية', 'Portion Summary (AR)')}
                </label>
                <input
                  value={form.summaryAr}
                  onChange={(e) => setField('summaryAr', e.target.value)}
                  placeholder="190 جم دجاج • 200 جم أرز • 50 جم خضار"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5A665F] mb-1">
                  {pick('ملخص المكونات بالإنجليزية', 'Portion Summary (EN)')}
                </label>
                <input
                  dir="ltr"
                  value={form.summaryEn}
                  onChange={(e) => setField('summaryEn', e.target.value)}
                  placeholder="190g chicken • 200g rice • 50g veggies"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-neutral-300 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-2xl border border-neutral-300 text-xs font-bold text-[#5A665F] hover:bg-neutral-100 cursor-pointer"
            >
              {pick('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer shadow-lg shadow-[#129442]/20"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isEditing ? pick('حفظ كل التعديلات', 'Save Changes') : pick('إضافة الوجبة للمنيو', 'Add Meal to Menu')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
