import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCart } from '../context/CartContext';

export default function FlyToCartOverlay() {
  const { flyingItems } = useCart();

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {flyingItems.map((item) => {
          const midX = (item.startX + item.endX) / 2;
          const midY = Math.min(item.startY, item.endY) - 70;
          return (
            <motion.div
              key={item.id}
              initial={{
                x: item.startX - 18,
                y: item.startY - 18,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: [item.startX - 18, midX - 18, item.endX - 12],
                y: [item.startY - 18, midY - 18, item.endY - 12],
                scale: [1, 1.15, 0.35],
                opacity: [1, 1, 0.85],
              }}
              exit={{ opacity: 0, scale: 0.2 }}
              transition={{
                duration: 0.56,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="fixed top-0 left-0 w-9 h-9 rounded-full overflow-hidden ring-2 ring-[#78C832] shadow-lg shadow-[#129442]/50 bg-[#0A0E0C] will-change-transform"
            >
              <img src={item.image} alt="" className="w-full h-full object-cover" />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
