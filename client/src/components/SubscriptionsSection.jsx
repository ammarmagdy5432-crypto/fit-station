import React, { useState } from 'react';
import { Calendar, Check, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export default function SubscriptionsSection({ plans = [], onSelectPlan }) {
  const { t, pick } = useI18n();
  const [cycle, setCycle] = useState('ALL');

  const filtered =
    cycle === 'ALL' ? plans : plans.filter((p) => p.billingCycle === cycle);

  const steps = t('subscriptions.steps');

  return (
    <section id="subscriptions" className="py-20 sm:py-24 bg-[#F7F8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#129442]">
              {t('subscriptions.eyebrow')}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111814]">
              {t('subscriptions.title')}
            </h2>
            <p className="text-sm sm:text-base text-[#5A665F] leading-relaxed">
              {t('subscriptions.subtitle')}
            </p>
          </div>

          {/* Cycle Filter */}
          <div className="inline-flex p-1.5 rounded-2xl bg-white border border-neutral-200 self-start">
            {[
              { id: 'ALL', label: pick('الكل', 'All Plans') },
              { id: 'WEEKLY', label: t('subscriptions.weekly') },
              { id: 'MONTHLY', label: t('subscriptions.monthly') },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCycle(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  cycle === tab.id
                    ? 'bg-[#111814] text-white'
                    : 'text-[#5A665F] hover:text-[#111814]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* How Credit Subscriptions Work (4-step flexible model) */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#0A0E0C] text-white space-y-6">
          <div className="flex items-center gap-2 text-[#78C832] font-bold text-sm">
            <Sparkles className="w-4 h-4" />
            <span>{t('subscriptions.howTitle')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.isArray(steps) &&
              steps.map((step, i) => (
                <div key={i} className="flex gap-3.5 items-start">
                  <div className="w-8 h-8 rounded-xl bg-[#129442] text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {i + 1}
                  </div>
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">{step}</p>
                </div>
              ))}
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((plan) => {
            const benefits = pick(plan.benefitsAr || [], plan.benefitsEn || []);
            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all ${
                  plan.isPopular
                    ? 'bg-[#111814] text-white ring-2 ring-[#78C832] shadow-xl'
                    : 'bg-white text-[#111814] border border-neutral-200 hover:border-[#129442]'
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3.5 end-6 px-3.5 py-1 rounded-full bg-[#78C832] text-[#0A0E0C] text-xs font-extrabold">
                    {t('subscriptions.popular')}
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                        plan.isPopular
                          ? 'bg-white/10 text-[#78C832]'
                          : 'bg-[#129442]/10 text-[#129442]'
                      }`}
                    >
                      {plan.billingCycle === 'WEEKLY'
                        ? t('subscriptions.weekly')
                        : t('subscriptions.monthly')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs opacity-75">
                      <Calendar className="w-3.5 h-3.5" />
                      {plan.durationDays}{' '}
                      {pick(
                        plan.durationDays >= 11 ? 'يوماً' : plan.durationDays >= 3 ? 'أيام' : 'يوم',
                        'Days'
                      )}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-extrabold">
                      {pick(plan.nameAr, plan.nameEn)}
                    </h3>
                    <p
                      className={`text-xs mt-1 ${
                        plan.isPopular ? 'text-neutral-300' : 'text-[#5A665F]'
                      }`}
                    >
                      {pick(plan.subtitleAr, plan.subtitleEn)}
                    </p>
                  </div>

                  <div className="pt-2 pb-4 border-b border-current/10">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-4xl font-extrabold">
                        {Number(plan.totalPrice).toLocaleString()}
                      </span>
                      <span className="text-sm font-bold text-[#78C832]">
                        {t('brand.currency')}
                      </span>
                    </div>
                    <div
                      className={`text-xs mt-1 ${
                        plan.isPopular ? 'text-neutral-400' : 'text-[#5A665F]'
                      }`}
                    >
                      {plan.mealCredits} {t('subscriptions.meals')} •{' '}
                      <strong>
                        {Number(plan.pricePerMeal).toFixed(0)} {t('brand.currency')}
                      </strong>{' '}
                      / {t('subscriptions.perMeal')}
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs sm:text-sm">
                    {benefits.map((b, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#78C832] shrink-0 mt-0.5" />
                        <span className={plan.isPopular ? 'text-neutral-200' : 'text-[#313B35]'}>
                          {b}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => onSelectPlan(plan)}
                  className={`w-full py-3.5 rounded-2xl font-bold text-sm transition-colors cursor-pointer ${
                    plan.isPopular
                      ? 'bg-[#78C832] hover:bg-[#89d643] text-[#0A0E0C]'
                      : 'bg-[#129442] hover:bg-[#0e7a36] text-white'
                  }`}
                >
                  {t('subscriptions.subscribeNow')}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
