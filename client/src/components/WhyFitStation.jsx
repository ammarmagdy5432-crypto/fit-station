import React from 'react';
import { motion } from 'framer-motion';
import { CalendarCheck, CheckCircle2, Leaf, Scale, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

const ICONS = [Scale, CheckCircle2, Sparkles, Leaf, CalendarCheck];

export default function WhyFitStation({ transparent = false }) {
  const { t } = useI18n();
  const items = t('why.items');

  return (
    <section
      className={`py-20 sm:py-24 text-white ${
        transparent ? 'bg-[#0A0E0C]/42 backdrop-blur-[2px] border-t border-white/10' : 'bg-[#0A0E0C]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl space-y-3 mb-14"
        >
          <div className="text-xs font-bold uppercase tracking-[0.2em] text-[#78C832]">
            {t('why.eyebrow')}
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
            {t('why.title')}
          </h2>
          <p className="text-neutral-300 text-sm sm:text-base leading-relaxed">
            {t('why.subtitle')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
          {Array.isArray(items) &&
            items.map((item, idx) => {
              const Icon = ICONS[idx % ICONS.length];
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{
                    duration: 1.0,
                    delay: idx * 0.12,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={{ y: -4, transition: { duration: 0.3 } }}
                  className="p-6 rounded-3xl bg-[#121915]/75 backdrop-blur-md border border-white/15 hover:border-[#78C832]/50 transition-colors space-y-4 shadow-lg"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#129442]/25 text-[#78C832] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display font-bold text-base text-white">{item.title}</h3>
                  <p className="text-xs text-neutral-300 leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
        </div>
      </div>
    </section>
  );
}
