import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, MessageCircle, Phone } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { INSTAGRAM_URL, INSTAPAY_NUMBER, WHATSAPP_NUMBER } from '../lib/api';

export default function Footer() {
  const { t, pick } = useI18n();

  return (
    <footer id="contact" className="relative z-10 bg-[#0A0E0C] text-neutral-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-8">
        {/* Brand */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-3">
            <img src="/assets/logo.jpg" alt="Fit Station" className="h-12 w-12 rounded-xl bg-white p-0.5 object-cover" />
            <div>
              <div className="font-display font-extrabold text-xl text-white">
                FIT <span className="text-[#78C832]">STATION</span>
              </div>
              <div className="text-xs text-neutral-400">{t('brand.subTagline')}</div>
            </div>
          </div>
          <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">{t('footer.about')}</p>
        </div>

        {/* Quick Links & Policies — Side-by-side in the same row on Mobile & Desktop! */}
        <div className="lg:col-span-5 grid grid-cols-2 gap-6 sm:gap-8">
          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs sm:text-sm uppercase tracking-wider">{t('footer.quickLinks')}</h4>
            <div className="flex flex-col gap-2 text-xs sm:text-sm">
              <Link to="/menu" className="hover:text-[#78C832] transition-colors">{t('nav.allMeals')}</Link>
              <Link to="/category/chicken" className="hover:text-[#78C832] transition-colors">{t('nav.chicken')}</Link>
              <Link to="/category/beef" className="hover:text-[#78C832] transition-colors">{t('nav.beef')}</Link>
              <Link to="/category/pasta" className="hover:text-[#78C832] transition-colors">{t('nav.pasta')}</Link>
              <Link to="/category/salads" className="hover:text-[#78C832] transition-colors">{t('nav.salads')}</Link>
              <Link to="/category/tayebat" className="hover:text-[#78C832] transition-colors">{t('nav.tayebat')}</Link>
              <Link to="/category/desserts" className="hover:text-[#78C832] transition-colors">{t('nav.desserts')}</Link>
              <Link to="/category/ready-to-eat" className="hover:text-[#78C832] transition-colors">{t('nav.readyToEat')}</Link>
              <Link to="/subscriptions" className="hover:text-[#78C832] transition-colors">{t('nav.subscriptions')}</Link>
            </div>
          </div>

          {/* Policies & Legal */}
          <div className="space-y-3">
            <h4 className="font-bold text-white text-xs sm:text-sm uppercase tracking-wider">
              {pick('السياسات والشروط', 'Policies & Legal')}
            </h4>
            <div className="flex flex-col gap-2 text-xs sm:text-sm">
              <Link to="/privacy" className="hover:text-[#78C832] transition-colors">
                {pick('سياسة الخصوصية', 'Privacy Policy')}
              </Link>
              <Link to="/terms" className="hover:text-[#78C832] transition-colors">
                {pick('الشروط والأحكام', 'Terms & Conditions')}
              </Link>
              <Link to="/subscription-policy" className="hover:text-[#78C832] transition-colors">
                {pick('سياسة الاشتراكات وإنستا باي', 'Subscription & InstaPay Policy')}
              </Link>
              <Link to="/delivery-refund" className="hover:text-[#78C832] transition-colors">
                {pick('سياسة التوصيل والاسترجاع', 'Delivery & Refund Policy')}
              </Link>
              <Link to="/dashboard" className="hover:text-[#78C832] transition-colors">{t('nav.dashboard')}</Link>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="lg:col-span-3 space-y-4">
          <h4 className="font-bold text-white text-sm uppercase tracking-wider">{t('footer.contactTitle')}</h4>
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2 text-white font-semibold">
              <MessageCircle className="w-4 h-4 text-[#78C832]" />
              <span>{pick('واتساب:', 'WhatsApp:')}</span>
              <span dir="ltr" className="text-[#78C832] font-mono">01147179049</span>
            </div>
            <div className="flex items-center gap-2 text-white font-semibold">
              <Phone className="w-4 h-4 text-[#78C832]" />
              <span>{pick('إنستا باي:', 'InstaPay:')}</span>
              <span dir="ltr" className="text-[#78C832] font-mono">{INSTAPAY_NUMBER}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#129442] hover:bg-[#15a84b] text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/18 text-white text-xs font-bold transition-colors"
            >
              <Instagram className="w-4 h-4" />
              <span>Instagram</span>
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 text-center text-xs text-neutral-500">
        {t('footer.rights')} — {new Date().getFullYear()}
      </div>
    </footer>
  );
}
