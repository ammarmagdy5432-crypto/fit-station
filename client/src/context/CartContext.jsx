import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'fs_cart_v1';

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

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1, customizations = [], friesSize = 'NONE', riceType = null) => {
    const friesPrice = friesSize === 'LARGE' ? 55 : friesSize === 'SMALL' ? 35 : 0;
    const extraPerUnit =
      customizations.reduce((sum, c) => sum + Number(c.extraPrice || 0), 0) + friesPrice;
    const sig = `${product.id}::${friesSize}::${riceType || 'NONE'}::${JSON.stringify(
      customizations.map((c) => [c.ingredient, c.selectedGrams]).sort()
    )}`;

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
          image: product.images?.[0]?.url || '/assets/fit-station-meals-final/grilled-chicken-breast.jpg',
          quantity,
          customizations,
          friesSize,
          friesPrice,
          riceType,
          extraPerUnit,
        },
      ];
    });
    setIsDrawerOpen(true);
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
    const mealSubtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const customizationTotal = items.reduce((s, i) => s + i.extraPerUnit * i.quantity, 0);
    const totalAmount = Number((mealSubtotal + customizationTotal).toFixed(2));
    return {
      totalMeals,
      mealSubtotal: Number(mealSubtotal.toFixed(2)),
      customizationTotal: Number(customizationTotal.toFixed(2)),
      totalAmount,
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        isDrawerOpen,
        setIsDrawerOpen,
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
