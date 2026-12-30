import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'fs_cart_v1';

function getOriginCoords(sourceEvent) {
  if (sourceEvent?.currentTarget?.getBoundingClientRect) {
    const r = sourceEvent.currentTarget.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  if (typeof sourceEvent?.clientX === 'number' && typeof sourceEvent?.clientY === 'number') {
    return { x: sourceEvent.clientX, y: sourceEvent.clientY };
  }
  return {
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 200,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 300,
  };
}

function getCartTargetCoords() {
  if (typeof document === 'undefined') return { x: 200, y: 40 };
  const candidates = document.querySelectorAll('[data-cart-target]');
  for (const el of candidates) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
  }
  // Fallback on mobile when MobileCartBar is about to slide up at bottom
  if (window.innerWidth < 768) {
    return { x: window.innerWidth / 2, y: window.innerHeight - 36 };
  }
  return { x: window.innerWidth - 60, y: 36 };
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [flyingItems, setFlyingItems] = useState([]);
  const [pendingQty, setPendingQty] = useState(0);
  const [cartPulse, setCartPulse] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (
    product,
    quantity = 1,
    customizations = [],
    friesSize = 'NONE',
    riceType = null,
    sourceEvent = null,
    friesAddon = null
  ) => {
    const hasFries = Boolean(friesSize && friesSize !== 'NONE');
    const friesGrams = hasFries ? Number(friesAddon?.grams || 200) : 0;
    const friesPrice = hasFries ? Number(friesAddon?.price ?? 55) : 0;
    const extraPerUnit = Number(
      (customizations.reduce((sum, c) => sum + Number(c.extraPrice || 0), 0) + friesPrice).toFixed(2)
    );
    const sig = `${product.id}::${friesSize}${
      hasFries ? `-${friesGrams}` : ''
    }::${riceType || 'NONE'}::${JSON.stringify(
      customizations.map((c) => [c.ingredient, c.selectedGrams]).sort()
    )}`;
    const imgUrl =
      product.images?.[0]?.url || '/assets/fit-station-meals-final/grilled-chicken-breast.jpg';

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.signature === sig);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
        return next;
      }
      return [
        ...prev,
        {
          signature: sig,
          productId: product.id,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          unitPrice: Number(product.price),
          image: imgUrl,
          quantity,
          customizations,
          friesSize,
          friesGrams,
          friesPrice,
          riceType,
          extraPerUnit,
        },
      ];
    });

    // Launch smooth fly-to-cart animation without popping open the Cart Drawer
    const start = getOriginCoords(sourceEvent);
    const end = getCartTargetCoords();
    const flyId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    setPendingQty((p) => p + quantity);
    setFlyingItems((prev) => [
      ...prev,
      { id: flyId, startX: start.x, startY: start.y, endX: end.x, endY: end.y, image: imgUrl },
    ]);

    setTimeout(() => {
      setFlyingItems((prev) => prev.filter((f) => f.id !== flyId));
      setPendingQty((p) => Math.max(0, p - quantity));
      setCartPulse(true);
      setTimeout(() => setCartPulse(false), 380);
    }, 560);
  };

  const updateQuantity = (signature, delta) => {
    setItems((prev) =>
      prev
        .map((item) =>
          item.signature === signature ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (signature) => {
    setItems((prev) => prev.filter((i) => i.signature !== signature));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    const totalMeals = items.reduce((s, i) => s + i.quantity, 0);
    const displayTotalMeals = Math.max(0, totalMeals - pendingQty);
    const mealSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const customizationTotal = items.reduce((s, i) => s + i.extraPerUnit * i.quantity, 0);
    const totalAmount = Number((mealSubtotal + customizationTotal).toFixed(2));
    return {
      totalMeals,
      displayTotalMeals,
      mealSubtotal: Number(mealSubtotal.toFixed(2)),
      customizationTotal: Number(customizationTotal.toFixed(2)),
      totalAmount,
    };
  }, [items, pendingQty]);

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        setIsDrawerOpen,
        flyingItems,
        cartPulse,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        ...summary,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
