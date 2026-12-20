import React, { useRef } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowDown, Flame, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export default function Hero3DBurger({ onExploreMenu, onExploreSubscriptions }) {
  const { t } = useI18n();
  const panRef = useRef(null);
  const chefRef = useRef(null);

  // Window scroll-driven curved path across the first 100vh:
  // First drifts LEFT, then curves UPWARD, stopping cleanly at 100vh
  const { scrollY } = useScroll();
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  const rawScrollX = useTransform(scrollY, [0, vh * 0.45, vh], [0, -95, -120], { clamp: true });
  const rawScrollY = useTransform(scrollY, [0, vh * 0.4, vh], [0, -18, -165], { clamp: true });
  const panScrollX = useSpring(rawScrollX, { stiffness: 90, damping: 22 });
  const panScrollY = useSpring(rawScrollY, { stiffness: 90, damping: 22 });

  // Opposite-direction mouse repel physics for the bottom-right grill skillet
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const repelX = useSpring(rawX, { stiffness: 75, damping: 18 });
  const repelY = useSpring(rawY, { stiffness: 75, damping: 18 });

  // All-direction magnetic follow physics for top-left chef hand (1x) + chicken breast (1.55x parallax)
  const chefRawX = useMotionValue(0);
  const chefRawY = useMotionValue(0);
  const chefFollowX = useSpring(chefRawX, { stiffness: 75, damping: 18 });
  const chefFollowY = useSpring(chefRawY, { stiffness: 75, damping: 18 });

  const chickenRawX = useMotionValue(0);
  const chickenRawY = useMotionValue(0);
  const chickenFollowX = useSpring(chickenRawX, { stiffness: 65, damping: 16 });
  const chickenFollowY = useSpring(chickenRawY, { stiffness: 65, damping: 16 });

  const handleHeroMouseMove = (e) => {
    const panEl = panRef.current;
    if (panEl) {
      const rect = panEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      const radius = Math.max(rect.width, 320);
      if (dist < radius) {
        const strength = (1 - dist / radius) * 42;
        const nx = dist > 0 ? dx / dist : 0;
        const ny = dist > 0 ? dy / dist : 0;
        rawX.set(-nx * strength);
        rawY.set(-ny * strength);
      } else {
        const normX = (e.clientX / window.innerWidth - 0.5) * 2;
        const normY = (e.clientY / window.innerHeight - 0.5) * 2;
        rawX.set(-normX * 14);
        rawY.set(-normY * 10);
      }
    }

    const chefEl = chefRef.current;
    if (chefEl) {
      const rect = chefEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      const radius = Math.max(rect.width * 1.15, 420);
      if (dist < radius) {
        const factor = (1 - dist / radius) * 0.2;
        const hx = Math.max(-32, Math.min(32, dx * factor));
        const hy = Math.max(-32, Math.min(32, dy * factor));
        chefRawX.set(hx);
        chefRawY.set(hy);
        chickenRawX.set(hx * 1.55);
        chickenRawY.set(hy * 1.55);
      } else {
        chefRawX.set(0);
        chefRawY.set(0);
        chickenRawX.set(0);
        chickenRawY.set(0);
      }
    }
  };

  const handleHeroMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    chefRawX.set(0);
    chefRawY.set(0);
    chickenRawX.set(0);
    chickenRawY.set(0);
  };

  return (
    <section
      id="hero"
      onMouseMove={handleHeroMouseMove}
      onMouseLeave={handleHeroMouseLeave}
      className="relative min-h-[82svh] lg:min-h-[88svh] flex items-center justify-center bg-[#080B09] text-white overflow-hidden border-b border-white/8"
    >
      {/* Warm appetizing kitchen glow: fresh emerald + subtle grill-flame amber */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[760px] h-[460px] rounded-full blur-[150px] opacity-40"
        style={{
          background:
            'radial-gradient(circle, rgba(120,200,50,0.42) 0%, rgba(18,148,66,0.22) 45%, rgba(8,11,9,0) 72%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-10 -left-16 w-[380px] h-[380px] rounded-full blur-[130px] opacity-25"
        style={{
          background: 'radial-gradient(circle, rgba(251,146,60,0.55) 0%, rgba(8,11,9,0) 70%)',
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 -right-12 w-[360px] h-[360px] rounded-full blur-[130px] opacity-22"
        style={{
          background: 'radial-gradient(circle, rgba(245,158,11,0.45) 0%, rgba(8,11,9,0) 70%)',
        }}
        aria-hidden="true"
      />

      {/* Top-Left Stage: Chef Hand + Floating Chicken Breast (clear framing, zero text collision) */}
      <motion.div
        ref={chefRef}
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none select-none absolute -left-10 sm:-left-14 lg:-left-16 xl:-left-14 top-2 sm:top-4 lg:top-6 z-0 w-[230px] sm:w-[340px] lg:w-[430px] xl:w-[510px] aspect-[16/9] opacity-80 sm:opacity-95"
        aria-hidden="true"
      >
        {/* Layer 1: Chef Hand & Flaming Spatula */}
        <motion.div style={{ x: chefFollowX, y: chefFollowY }} className="absolute inset-0">
          <motion.img
            src="/assets/hero-chef-hand-fire.webp"
            alt=""
            animate={{ y: [0, -5, 0], rotate: [0, 0.6, 0] }}
            transition={{ duration: 10.5, repeat: Infinity, ease: 'easeInOut' }}
            className="w-full h-full object-contain drop-shadow-[0_18px_35px_rgba(0,0,0,0.65)]"
          />
        </motion.div>

        {/* Layer 2: Grilled Chicken Breast floating independently mid-air */}
        <motion.div style={{ x: chickenFollowX, y: chickenFollowY }} className="absolute inset-0">
          <motion.img
            src="/assets/hero-chef-chicken.png"
            alt=""
            animate={{ y: [0, -13, 0], rotate: [0, 1.6, 0] }}
            transition={{ duration: 8.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
            className="w-full h-full object-contain drop-shadow-[0_22px_38px_rgba(0,0,0,0.75)]"
          />
        </motion.div>
      </motion.div>

      {/* Bottom-Right Stage: Sizzling Grill Skillet (clear framing, curved scroll + mouse repel) */}
      <motion.div
        style={{ x: panScrollX, y: panScrollY }}
        className="pointer-events-none select-none absolute -right-4 sm:-right-2 lg:right-2 bottom-0 sm:bottom-2 lg:bottom-4 z-0 w-[200px] sm:w-[300px] lg:w-[370px] xl:w-[440px] opacity-80 sm:opacity-95"
        aria-hidden="true"
      >
        <motion.div
          ref={panRef}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          style={{ x: repelX, y: repelY }}
        >
          <motion.img
            src="/assets/hero-grill-pan.webp"
            alt=""
            animate={{ y: [0, -10, 0], rotate: [0, -1.2, 0] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="w-full h-auto object-contain drop-shadow-[0_22px_40px_rgba(0,0,0,0.7)]"
          />
        </motion.div>
      </motion.div>

      {/* Center Editorial Safe Corridor (compact width so text never crowds either photo) */}
      <div className="relative z-10 w-full max-w-[560px] lg:max-w-[600px] mx-auto px-5 sm:px-6 pt-36 pb-36 sm:pt-24 sm:pb-24 lg:py-16 text-center space-y-6">
        {/* Soft invisible readability cushion behind text only */}
        <div
          className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10 rounded-full blur-3xl opacity-75"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(8,11,9,0.88) 0%, rgba(8,11,9,0) 72%)',
          }}
          aria-hidden="true"
        />

        {/* Appetizing Eyebrow Pill */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#129442]/20 via-[#78C832]/15 to-amber-400/15 border border-[#78C832]/30 text-[#a3e635] text-xs font-bold tracking-wide shadow-sm"
        >
          <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{t('hero.badge')}</span>
        </motion.div>

        {/* Juicy Friendly Display Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-[32px] sm:text-5xl lg:text-[54px] font-extrabold leading-[1.18] tracking-tight bg-gradient-to-b from-white via-white to-[#d9f99d] bg-clip-text text-transparent drop-shadow-[0_6px_24px_rgba(0,0,0,0.5)]"
        >
          {t('hero.headline')}
        </motion.h1>

        {/* Warm Friendly Subheadline */}
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="text-[13.5px] sm:text-[15.5px] text-neutral-200/90 leading-[1.85] max-w-[460px] mx-auto font-normal"
        >
          {t('hero.subheadline')}
        </motion.p>

        {/* Juicy Pill CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-3 pt-1"
        >
          <motion.button
            whileHover={{ y: -3, scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onExploreMenu}
            className="inline-flex items-center gap-2 px-8 sm:px-10 py-3.5 rounded-full bg-gradient-to-r from-[#129442] to-[#78C832] hover:from-[#15a84b] hover:to-[#86d83c] text-[#061209] font-display font-extrabold text-sm sm:text-base transition-all shadow-lg shadow-[#78C832]/25 cursor-pointer"
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>{t('hero.exploreMenu')}</span>
          </motion.button>
          <motion.button
            whileHover={{ y: -3, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onExploreSubscriptions}
            className="inline-flex items-center gap-2 px-7 sm:px-9 py-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md border border-white/20 text-white font-display font-bold text-sm sm:text-base transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#78C832]" />
            <span>{t('hero.exploreSubs')}</span>
          </motion.button>
        </motion.div>

        {/* Playful Floating Frosted Pills (friendly & appetizing instead of stiff table) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: 0.36 }}
          className="flex flex-wrap items-center justify-center gap-2.5 pt-2"
        >
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md text-xs">
            <span className="font-display font-extrabold text-[#78C832]">29+</span>
            <span className="text-neutral-300">{t('hero.stat1Label')}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md text-xs">
            <span className="font-display font-extrabold text-amber-300">100%</span>
            <span className="text-neutral-300">{t('hero.stat2Label')}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md text-xs">
            <span className="font-display font-extrabold text-[#78C832]">{t('hero.stat3Value')}</span>
            <span className="text-neutral-300">{t('hero.stat3Label')}</span>
          </div>
        </motion.div>
      </div>

      {/* Minimal Scroll Cue pinned cleanly at bottom-center */}
      <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-10">
        <ArrowDown className="w-4 h-4 text-neutral-500/80 animate-bounce" />
      </div>
    </section>
  );
}
