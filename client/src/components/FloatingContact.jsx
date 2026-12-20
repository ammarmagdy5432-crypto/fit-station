import React from 'react';
import { useLocation } from 'react-router-dom';
import { Instagram, MessageCircle } from 'lucide-react';
import { INSTAGRAM_URL, WHATSAPP_NUMBER } from '../lib/api';
import { useCart } from '../context/CartContext';

export default function FloatingContact() {
  const { totalMeals } = useCart();
  const location = useLocation();

  const hasBottomBarOnMobile =
    (totalMeals > 0 &&
      location.pathname !== '/checkout' &&
      !location.pathname.startsWith('/admin') &&
      location.pathname !== '/auth') ||
    location.pathname.startsWith('/meal/');

  return (
    <div
      className={`fixed end-4 sm:end-5 z-40 flex flex-col gap-2.5 transition-all duration-300 ${
        hasBottomBarOnMobile ? 'bottom-20 sm:bottom-5' : 'bottom-5'
      }`}
    >
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Fit Station (01147179049)"
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#25D366] hover:bg-[#20bd5b] text-white shadow-lg shadow-black/25 flex items-center justify-center transition-transform hover:scale-105"
      >
        <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
      </a>
      <a
        href={INSTAGRAM_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Fit Station Instagram"
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#111814] hover:bg-[#129442] text-white border border-white/15 shadow-lg shadow-black/25 flex items-center justify-center transition-all hover:scale-105"
      >
        <Instagram className="w-4 h-4 sm:w-5 sm:h-5" />
      </a>
    </div>
  );
}
