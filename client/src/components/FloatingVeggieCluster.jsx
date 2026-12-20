import React, { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

const VEGGIES = {
  broccoli: '/assets/veggies/broccoli-transparent.png',
  carrot1: '/assets/veggies/carrot-1-transparent.png',
  carrot2: '/assets/veggies/carrot-2-transparent.png',
  bean1: '/assets/veggies/green-bean-1-transparent.png',
  bean2: '/assets/veggies/green-bean-2-transparent.png',
  bean3: '/assets/veggies/green-bean-3-transparent.png',
  red1: '/assets/veggies/red-pepper-1-transparent.png',
  red2: '/assets/veggies/red-pepper-2-transparent.png',
  yellow1: '/assets/veggies/yellow-pepper-1-transparent.png',
  yellow2: '/assets/veggies/yellow-pepper-2-transparent.png',
  zucchini1: '/assets/veggies/zucchini-1-transparent.png',
  zucchini2: '/assets/veggies/zucchini-2-transparent.png',
};

const FRIES = {
  box: '/assets/fries/fries-box-transparent.png?v=3',
  f1: '/assets/fries/fry-01-transparent.png',
  f2: '/assets/fries/fry-02-transparent.png',
  f3: '/assets/fries/fry-03-transparent.png',
  f4: '/assets/fries/fry-04-transparent.png',
  f5: '/assets/fries/fry-05-transparent.png',
  f6: '/assets/fries/fry-06-transparent.png',
  f7: '/assets/fries/fry-07-transparent.png',
  f8: '/assets/fries/fry-08-transparent.png',
  f9: '/assets/fries/fry-09-transparent.png',
  f10: '/assets/fries/fry-10-transparent.png',
  f11: '/assets/fries/fry-11-transparent.png',
  f12: '/assets/fries/fry-12-transparent.png',
  f13: '/assets/fries/fry-13-transparent.png',
};

// Full-page organic scatter clusters (3 pieces top-right, 4-5 bottom-left, a few mid-page, etc.)
// Each page gets its own unique scatter pattern!
const SCATTER_MAPS = {
  // Homepage: 3 top-right, 3 mid-left, 2 center-right, 5 bottom-left
  home: [
    // Cluster A — Top Right (3 pieces)
    { src: VEGGIES.broccoli, x: 92, y: 18, size: 76, rot: -18, spin: 65 },
    { src: VEGGIES.carrot1, x: 87, y: 22, size: 58, rot: 30, spin: -70 },
    { src: VEGGIES.bean1, x: 95, y: 25, size: 56, rot: -28, spin: 60 },
    // Cluster B — Mid Left (3 pieces)
    { src: VEGGIES.red1, x: 5, y: 42, size: 68, rot: 20, spin: -75 },
    { src: VEGGIES.zucchini1, x: 9, y: 46, size: 64, rot: -15, spin: 60 },
    { src: VEGGIES.yellow1, x: 3, y: 49, size: 58, rot: 40, spin: -65 },
    // Cluster C — Center-Right Accent (2 pieces)
    { src: VEGGIES.bean2, x: 91, y: 60, size: 62, rot: -22, spin: 70 },
    { src: VEGGIES.carrot2, x: 95, y: 64, size: 58, rot: 25, spin: -60 },
    // Cluster D — Bottom Left (5 pieces)
    { src: VEGGIES.broccoli, x: 6, y: 78, size: 74, rot: 12, spin: 55 },
    { src: VEGGIES.red2, x: 11, y: 81, size: 60, rot: -32, spin: -75 },
    { src: VEGGIES.yellow2, x: 4, y: 84, size: 62, rot: 28, spin: 70 },
    { src: VEGGIES.zucchini2, x: 9, y: 87, size: 64, rot: -14, spin: -60 },
    { src: VEGGIES.bean3, x: 14, y: 84, size: 54, rot: 36, spin: 80 },
  ],

  // Menu Page: 3 top-left, 4 mid-right, 2 center, 4 bottom-left
  menu: [
    // Top Left (3)
    { src: VEGGIES.yellow1, x: 5, y: 14, size: 66, rot: -22, spin: 70 },
    { src: VEGGIES.bean1, x: 9, y: 17, size: 58, rot: 24, spin: -65 },
    { src: VEGGIES.carrot1, x: 4, y: 20, size: 60, rot: -12, spin: 60 },
    // Mid Right (4)
    { src: VEGGIES.broccoli, x: 94, y: 38, size: 78, rot: 16, spin: -60 },
    { src: VEGGIES.red1, x: 90, y: 42, size: 64, rot: -26, spin: 75 },
    { src: VEGGIES.zucchini1, x: 95, y: 46, size: 66, rot: 30, spin: -65 },
    { src: VEGGIES.bean2, x: 91, y: 49, size: 56, rot: -18, spin: 70 },
    // Center Subtle Drift (2)
    { src: VEGGIES.carrot2, x: 48, y: 56, size: 54, rot: 35, spin: -70 },
    { src: VEGGIES.yellow2, x: 53, y: 58, size: 52, rot: -20, spin: 65 },
    // Bottom Left (4)
    { src: VEGGIES.broccoli, x: 6, y: 76, size: 72, rot: -14, spin: 60 },
    { src: VEGGIES.red2, x: 10, y: 80, size: 58, rot: 28, spin: -70 },
    { src: VEGGIES.zucchini2, x: 4, y: 84, size: 62, rot: -30, spin: 65 },
    { src: VEGGIES.bean3, x: 12, y: 85, size: 54, rot: 18, spin: -60 },
  ],

  // Chicken Category: 4 top-right, 2 center-left, 5 bottom-right
  chicken: [
    { src: VEGGIES.red1, x: 92, y: 12, size: 66, rot: -16, spin: 70 },
    { src: VEGGIES.broccoli, x: 95, y: 18, size: 74, rot: 20, spin: -55 },
    { src: VEGGIES.yellow1, x: 89, y: 21, size: 60, rot: -28, spin: 65 },
    { src: VEGGIES.bean1, x: 94, y: 25, size: 56, rot: 32, spin: -60 },
    { src: VEGGIES.zucchini1, x: 6, y: 48, size: 68, rot: -14, spin: 75 },
    { src: VEGGIES.carrot1, x: 10, y: 53, size: 60, rot: 26, spin: -65 },
    { src: VEGGIES.broccoli, x: 91, y: 76, size: 76, rot: 10, spin: 60 },
    { src: VEGGIES.carrot2, x: 95, y: 80, size: 60, rot: -24, spin: -70 },
    { src: VEGGIES.red2, x: 88, y: 83, size: 62, rot: 34, spin: 65 },
    { src: VEGGIES.bean2, x: 93, y: 87, size: 56, rot: -18, spin: -60 },
    { src: VEGGIES.zucchini2, x: 86, y: 88, size: 60, rot: 22, spin: 75 },
  ],

  // Beef Category: 3 top-left, 3 mid-right, 4 bottom-left
  beef: [
    { src: VEGGIES.broccoli, x: 6, y: 14, size: 76, rot: 18, spin: 60 },
    { src: VEGGIES.red1, x: 10, y: 19, size: 64, rot: -22, spin: -70 },
    { src: VEGGIES.carrot1, x: 4, y: 23, size: 58, rot: 30, spin: 65 },
    { src: VEGGIES.zucchini1, x: 93, y: 45, size: 70, rot: -20, spin: -60 },
    { src: VEGGIES.yellow1, x: 89, y: 50, size: 62, rot: 25, spin: 70 },
    { src: VEGGIES.bean1, x: 95, y: 54, size: 56, rot: -32, spin: -65 },
    { src: VEGGIES.carrot2, x: 5, y: 76, size: 62, rot: 14, spin: 70 },
    { src: VEGGIES.red2, x: 10, y: 80, size: 64, rot: -28, spin: -75 },
    { src: VEGGIES.bean3, x: 4, y: 84, size: 56, rot: 22, spin: 60 },
    { src: VEGGIES.zucchini2, x: 11, y: 87, size: 64, rot: -15, spin: -65 },
  ],

  // Pasta Category: 3 top-right, 3 mid-left, 2 center, 3 bottom-right
  pasta: [
    { src: VEGGIES.zucchini1, x: 93, y: 16, size: 68, rot: -24, spin: 65 },
    { src: VEGGIES.yellow1, x: 89, y: 21, size: 62, rot: 28, spin: -70 },
    { src: VEGGIES.bean2, x: 95, y: 25, size: 56, rot: -12, spin: 60 },
    { src: VEGGIES.broccoli, x: 5, y: 46, size: 76, rot: 16, spin: -55 },
    { src: VEGGIES.red1, x: 10, y: 51, size: 62, rot: -30, spin: 75 },
    { src: VEGGIES.carrot1, x: 4, y: 55, size: 58, rot: 20, spin: -65 },
    { src: VEGGIES.bean1, x: 52, y: 66, size: 52, rot: -22, spin: 70 },
    { src: VEGGIES.carrot2, x: 92, y: 80, size: 60, rot: 26, spin: -60 },
    { src: VEGGIES.yellow2, x: 95, y: 85, size: 62, rot: -18, spin: 65 },
    { src: VEGGIES.red2, x: 88, y: 87, size: 58, rot: 34, spin: -70 },
  ],

  // Salads & Subscriptions & Meal Page: 4 top-left, 2 center-right, 5 bottom-right
  salads: [
    { src: VEGGIES.red1, x: 5, y: 15, size: 66, rot: -18, spin: 70 },
    { src: VEGGIES.yellow1, x: 10, y: 19, size: 62, rot: 24, spin: -65 },
    { src: VEGGIES.bean1, x: 4, y: 24, size: 56, rot: -28, spin: 60 },
    { src: VEGGIES.broccoli, x: 9, y: 28, size: 72, rot: 12, spin: -55 },
    { src: VEGGIES.zucchini1, x: 93, y: 48, size: 68, rot: 22, spin: 65 },
    { src: VEGGIES.carrot1, x: 90, y: 53, size: 60, rot: -26, spin: -70 },
    { src: VEGGIES.broccoli, x: 92, y: 76, size: 74, rot: -14, spin: 60 },
    { src: VEGGIES.red2, x: 87, y: 80, size: 60, rot: 30, spin: -75 },
    { src: VEGGIES.bean3, x: 95, y: 82, size: 56, rot: -20, spin: 65 },
    { src: VEGGIES.zucchini2, x: 90, y: 86, size: 64, rot: 18, spin: -60 },
    { src: VEGGIES.yellow2, x: 84, y: 87, size: 58, rot: -32, spin: 70 },
  ],

  // Page 1 with Fries: Menu Page (original fries box + clean transparent scattered fries)
  'fries-menu': [
    // Top Left (3 fries)
    { src: FRIES.f1, x: 5, y: 14, size: 78, rot: -18, spin: 75 },
    { src: FRIES.f4, x: 10, y: 19, size: 74, rot: 22, spin: -65 },
    { src: FRIES.f7, x: 4, y: 23, size: 68, rot: -30, spin: 70 },
    // Mid Right — Transparent Fries Box + flying fries around it
    { src: FRIES.box, x: 92, y: 44, size: 165, rot: -6, spin: 24 },
    { src: FRIES.f9, x: 86, y: 37, size: 76, rot: 25, spin: -75 },
    { src: FRIES.f12, x: 95, y: 34, size: 68, rot: -15, spin: 65 },
    { src: FRIES.f3, x: 89, y: 52, size: 66, rot: 35, spin: -70 },
    // Bottom Left (4 fries)
    { src: FRIES.f5, x: 6, y: 76, size: 76, rot: 14, spin: 65 },
    { src: FRIES.f8, x: 11, y: 80, size: 72, rot: -26, spin: -75 },
    { src: FRIES.f11, x: 4, y: 84, size: 70, rot: 30, spin: 70 },
    { src: FRIES.f2, x: 12, y: 86, size: 60, rot: -14, spin: -65 },
  ],

  // Page 2 with Fries: Beef Category Page (burger & steak + crispy air-fried fries!)
  'fries-beef': [
    // Top Right (3 fries)
    { src: FRIES.f6, x: 93, y: 15, size: 76, rot: 16, spin: -70 },
    { src: FRIES.f10, x: 88, y: 20, size: 70, rot: -24, spin: 65 },
    { src: FRIES.f13, x: 95, y: 24, size: 72, rot: 28, spin: -60 },
    // Mid Left — Transparent Fries Box + flying fries
    { src: FRIES.box, x: 8, y: 50, size: 165, rot: 6, spin: -24 },
    { src: FRIES.f1, x: 14, y: 43, size: 74, rot: -20, spin: 75 },
    { src: FRIES.f3, x: 4, y: 40, size: 66, rot: 26, spin: -70 },
    { src: FRIES.f9, x: 12, y: 58, size: 74, rot: -30, spin: 65 },
    // Bottom Right (4 fries)
    { src: FRIES.f4, x: 92, y: 78, size: 76, rot: -18, spin: 70 },
    { src: FRIES.f7, x: 87, y: 82, size: 70, rot: 24, spin: -65 },
    { src: FRIES.f12, x: 95, y: 85, size: 72, rot: -28, spin: 75 },
    { src: FRIES.f5, x: 89, y: 88, size: 66, rot: 18, spin: -60 },
  ],
};

function VeggiePiece({ piece, index, mousePos }) {
  const pieceRef = useRef(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawRot = useMotionValue(piece.rot);
  const rawScale = useMotionValue(1);

  const x = useSpring(rawX, { stiffness: 115, damping: 14, mass: 0.7 });
  const y = useSpring(rawY, { stiffness: 115, damping: 14, mass: 0.7 });
  const rotate = useSpring(rawRot, { stiffness: 95, damping: 14 });
  const scale = useSpring(rawScale, { stiffness: 140, damping: 16 });

  useEffect(() => {
    const unsub = mousePos.on('change', (val) => {
      if (!val || !pieceRef.current) {
        rawX.set(0);
        rawY.set(0);
        rawRot.set(piece.rot);
        rawScale.set(1);
        return;
      }
      const rect = pieceRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = cx - val.x;
      const dy = cy - val.y;
      const dist = Math.hypot(dx, dy);

      const scatterRadius = 185;
      if (dist < scatterRadius) {
        const force = Math.pow(1 - dist / scatterRadius, 1.2);
        const angle = Math.atan2(dy, dx);
        const push = force * 125;
        rawX.set(Math.cos(angle) * push);
        rawY.set(Math.sin(angle) * push);
        rawRot.set(piece.rot + force * piece.spin);
        rawScale.set(1 + force * 0.16);
      } else {
        rawX.set(0);
        rawY.set(0);
        rawRot.set(piece.rot);
        rawScale.set(1);
      }
    });
    return unsub;
  }, [mousePos, piece.rot, piece.spin, rawX, rawY, rawRot, rawScale]);

  return (
    <motion.div
      ref={pieceRef}
      style={{
        left: `${piece.x}%`,
        top: `${piece.y}%`,
        width: `${piece.width || piece.size}px`,
        height: `${piece.height || piece.size}px`,
        x,
        y,
        rotate,
        scale,
      }}
      className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none will-change-transform opacity-80 sm:opacity-95"
    >
      <motion.img
        src={piece.src}
        alt=""
        loading="lazy"
        animate={{ y: [0, -9 - (index % 3) * 2, 0] }}
        transition={{
          duration: 4.2 + (index % 4) * 0.8,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: index * 0.2,
        }}
        className="w-full h-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.45)]"
      />
    </motion.div>
  );
}

export default function FloatingVeggieCluster({ variant = 'home' }) {
  const pieces = SCATTER_MAPS[variant] || SCATTER_MAPS.home;
  const mousePos = useMotionValue(null);

  useEffect(() => {
    const onMove = (e) => {
      mousePos.set({ x: e.clientX, y: e.clientY });
    };
    const onLeave = () => {
      mousePos.set(null);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [mousePos]);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
      aria-hidden="true"
    >
      {pieces.map((piece, idx) => (
        <VeggiePiece key={`${variant}-${idx}`} piece={piece} index={idx} mousePos={mousePos} />
      ))}
    </div>
  );
}
