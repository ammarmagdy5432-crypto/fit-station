import React, { useEffect, useState } from 'react';
import { CalendarDays, Loader2, Package, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { api } from '../lib/api';

function getInitialPlan(plan) {
  if (plan) {
    return {
      billingCycle: plan.billingCycle || 'MONTHLY',
      nameAr: plan.nameAr || '',
      nameEn: plan.nameEn || '',
      subtitleAr: plan.subtitleAr || '',
      subtitleEn: plan.subtitleEn || '',
      mealCredits: Number(plan.mealCredits || 12),
      durationDays: Number(plan.durationDays || 30),
      totalPrice: Number(plan.totalPrice || 2000),
      isMixedProtein: Boolean(plan.isMixedProtein),
      isPopular: Boolean(plan.isPopular),
      isActive: plan.isActive !== false,
      benefitsAr: Array.isArray(plan.benefitsAr) && plan.benefitsAr.length ? plan.benefitsAr : [''],
      benefitsEn: Array.isArray(plan.benefitsEn) && plan.benefitsEn.length ? plan.benefitsEn : [''],
    };
  }
  return {
    billingCycle: 'MONTHLY',
    nameAr: '',
    nameEn: '',
    subtitleAr: 'رصيد مرن لمدة 30 يوماً بدون إلزام يومي',
    subtitleEn: 'Flexible 30-day meal credits with zero daily lock-in',
    mealCredits: 20,
    durationDays: 30,
    totalPrice: 3600,
    isMixedProtein: true,
    isPopular: false,
    isActive: true,
    benefitsAr: ['صلاحية مرنة لمدة 30 يوماً', 'اختر وجباتك بحرية من المنيو'],
    benefitsEn: ['Flexible 30-day validity', 'Choose any meals freely from the menu'],
  };
}

export default function AdminPlanModal({ plan, token, onClose, onSaved }) {
  const { pick } = useI18n();
  const isEditing = Boolean(plan);
  const [form, setForm] = useState(() => getInitialPlan(plan));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setForm(getInitialPlan(plan));
  }, [plan]);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const pricePerMeal =
    Number(form.mealCredits) > 0
      ? (Number(form.totalPrice || 0) / Number(form.mealCredits)).toFixed(1)
      : '0';

  const updateBenefit = (langKey, idx, val) => {
    setForm((prev) => {
      const next = [...prev[langKey]];
      next[idx] = val;
      return { ...prev, [langKey]: next };
    });
  };

  const addBenefitRow = () => {
    setForm((prev) => ({
      ...prev,
      benefitsAr: [...prev.benefitsAr, ''],
      benefitsEn: [...prev.benefitsEn, ''],
    }));
  };

  const removeBenefitRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      benefitsAr: prev.benefitsAr.filter((_, i) => i !== idx),
      benefitsEn: prev.benefitsEn.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        billingCycle: form.billingCycle,
        nameAr: form.nameAr.trim(),
        nameEn: form.nameEn.trim() || form.nameAr.trim(),
        subtitleAr: form.subtitleAr.trim(),
        subtitleEn: form.subtitleEn.trim() || form.subtitleAr.trim(),
        mealCredits: Math.max(1, Math.round(Number(form.mealCredits))),
        durationDays: Math.max(1, Math.round(Number(form.durationDays))),
        totalPrice: Number(form.totalPrice),
        isMixedProtein: Boolean(form.isMixedProtein),
        isPopular: Boolean(form.isPopular),
        isActive: Boolean(form.isActive),
        benefitsAr: form.benefitsAr.map((b) => b.trim()).filter(Boolean),
        benefitsEn: form.benefitsEn.map((b) => b.trim()).filter(Boolean),
      };

      if (isEditing) {
        await api.adminUpdatePlan(token, plan.id, payload);
      } else {
        await api.adminCreatePlan(token, payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message || pick('حدث خطأ أثناء حفظ الباقة', 'Failed to save plan'));
    } finally {
      setSaving(false);
    }
  };

  const benefitCount = Math.max(form.benefitsAr.length, form.benefitsEn.length);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl border border-neutral-200">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#0A0E0C] text-white px-6 py-4 flex items-center justify-between rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#129442]/20 border border-[#78C832]/30 flex items-center justify-center text-[#78C832]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#78C832] uppercase tracking-wider">
                {isEditing ? pick('تعديل كامل لباقة الاشتراك', 'Edit Subscription Plan') : pick('إضافة باقة اشتراك جديدة', 'Create Subscription Plan')}
              </div>
              <h3 className="font-display text-lg font-extrabold">
                {isEditing ? pick(plan.nameAr, plan.nameEn) : pick('باقة جديدة', 'New Plan')}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
              {error}
            </div>
          )}

          {/* Billing Cycle + Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1.5">
                {pick('نوع الباقة', 'Billing Cycle')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'WEEKLY', label: pick('أسبوعي', 'Weekly') },
                  { id: 'MONTHLY', label: pick('شهري', 'Monthly') },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setField('billingCycle', c.id)}
                    className={`py-2.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                      form.billingCycle === c.id
                        ? 'bg-[#129442] text-white border-[#129442]'
                        : 'bg-[#F7F8F5] text-[#5A665F] border-neutral-200 hover:border-[#129442]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-2 pb-0.5">
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-[#111814] bg-[#F7F8F5] border border-neutral-200 px-3 py-2.5 rounded-xl flex-1 justify-center">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setField('isActive', e.target.checked)}
                  className="accent-[#129442] w-4 h-4"
                />
                <span>{pick('مفعلة', 'Active')}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-[#111814] bg-[#F7F8F5] border border-neutral-200 px-3 py-2.5 rounded-xl flex-1 justify-center">
                <input
                  type="checkbox"
                  checked={form.isPopular}
                  onChange={(e) => setField('isPopular', e.target.checked)}
                  className="accent-amber-500 w-4 h-4"
                />
                <span>{pick('الأكثر طلباً ★', 'Popular ★')}</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-[#111814] bg-[#F7F8F5] border border-neutral-200 px-3 py-2.5 rounded-xl flex-1 justify-center">
                <input
                  type="checkbox"
                  checked={form.isMixedProtein}
                  onChange={(e) => setField('isMixedProtein', e.target.checked)}
                  className="accent-[#129442] w-4 h-4"
                />
                <span>{pick('مكس بروتين', 'Mixed')}</span>
              </label>
            </div>
          </div>

          {/* Names & Subtitles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1">
                {pick('اسم الباقة بالعربية', 'Arabic Name')} *
              </label>
              <input
                required
                value={form.nameAr}
                onChange={(e) => setField('nameAr', e.target.value)}
                placeholder="مثال: باقة 20 وجبة شهرياً"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1">
                {pick('اسم الباقة بالإنجليزية', 'English Name')} *
              </label>
              <input
                required
                dir="ltr"
                value={form.nameEn}
                onChange={(e) => setField('nameEn', e.target.value)}
                placeholder="e.g. Monthly 20 Meals Plan"
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1">
                {pick('الوصف المختصر بالعربية', 'Arabic Subtitle')} *
              </label>
              <input
                required
                value={form.subtitleAr}
                onChange={(e) => setField('subtitleAr', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111814] mb-1">
                {pick('الوصف المختصر بالإنجليزية', 'English Subtitle')} *
              </label>
              <input
                required
                dir="ltr"
                value={form.subtitleEn}
                onChange={(e) => setField('subtitleEn', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm"
              />
            </div>
          </div>

          {/* Pricing & Credits Box (Dark Luxury Summary) */}
          <div className="bg-[#0C110E] text-white rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#78C832] uppercase tracking-wider">
                <CalendarDays className="w-4 h-4" />
                <span>{pick('التسعير وعدد الأرصدة والصلاحية', 'Pricing, Credits & Duration')}</span>
              </div>
              <div className="px-3 py-1 rounded-full bg-[#129442]/25 border border-[#78C832]/40 text-xs font-extrabold text-[#78C832]">
                {pick(`سعر الوجبة: ${pricePerMeal} ج.م`, `Per Meal: ${pricePerMeal} EGP`)}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-neutral-300 mb-1">
                  {pick('عدد أرصدة الوجبات', 'Meal Credits')} *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="200"
                  value={form.mealCredits}
                  onChange={(e) => setField('mealCredits', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-base font-extrabold text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-neutral-300 mb-1">
                  {pick('السعر الإجمالي (ج.م)', 'Total Price (EGP)')} *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.5"
                  value={form.totalPrice}
                  onChange={(e) => setField('totalPrice', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-base font-extrabold text-[#78C832]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-neutral-300 mb-1">
                  {pick('مدة الصلاحية (بالأيام)', 'Validity (Days)')} *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="365"
                  value={form.durationDays}
                  onChange={(e) => setField('durationDays', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-base font-extrabold text-white"
                />
              </div>
            </div>
          </div>

          {/* Benefits List */}
          <div className="bg-[#F7F9F6] rounded-2xl p-4 border border-neutral-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#129442]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{pick('مميزات الباقة', 'Plan Benefits')}</span>
              </div>
              <button
                type="button"
                onClick={addBenefitRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-neutral-300 hover:border-[#129442] text-[11px] font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#129442]" />
                <span>{pick('إضافة ميزة', 'Add Benefit')}</span>
              </button>
            </div>

            <div className="space-y-2">
              {Array.from({ length: benefitCount }).map((_, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center">
                  <input
                    value={form.benefitsAr[idx] || ''}
                    onChange={(e) => updateBenefit('benefitsAr', idx, e.target.value)}
                    placeholder={pick('ميزة بالعربية...', 'Arabic benefit...')}
                    className="px-3 py-2 rounded-xl bg-white border border-neutral-300 text-xs"
                  />
                  <input
                    dir="ltr"
                    value={form.benefitsEn[idx] || ''}
                    onChange={(e) => updateBenefit('benefitsEn', idx, e.target.value)}
                    placeholder="English benefit..."
                    className="px-3 py-2 rounded-xl bg-white border border-neutral-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeBenefitRow(idx)}
                    className="p-2 rounded-xl text-red-500 hover:bg-red-50 cursor-pointer justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-2xl border border-neutral-300 text-xs font-bold text-[#5A665F] hover:bg-neutral-100 cursor-pointer"
            >
              {pick('إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[#129442] hover:bg-[#0e7a36] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer shadow-lg shadow-[#129442]/20"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isEditing ? pick('حفظ تعديلات الباقة', 'Save Plan Changes') : pick('إضافة الباقة', 'Create Plan')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
