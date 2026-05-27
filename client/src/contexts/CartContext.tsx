/**
 * CartContext - Gestión del carrito de solicitud
 * Paleta: Naranjo #FF8C00, Blanco #FFFFFF, Gris #2D3748
 */

import React, { createContext, useContext, useState } from 'react';
import { CartItem, Profile } from '@/lib/data';
import { calculatePricing } from '@/lib/pricing';

interface CartContextType {
  items: CartItem[];
  addItem: (profile: Profile, durationMonths: number) => void;
  removeItem: (profileId: string | number) => void;
  updateDuration: (profileId: string | number, durationMonths: number) => void;
  clearCart: () => void;
  getTotalEstimate: () => number;
  getItemCount: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (profile: Profile, durationMonths: number) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.profileId === profile.id);
      if (existing) {
        return prev.map((item) =>
          item.profileId === profile.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          profileId: profile.id,
          profile,
          quantity: 1,
          durationMonths,
        },
      ];
    });
  };

  const removeItem = (profileId: string | number) => {
    setItems((prev) => prev.filter((item) => item.profileId !== profileId));
  };

  const updateDuration = (profileId: string | number, durationMonths: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.profileId === profileId
          ? { ...item, durationMonths }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getTotalEstimate = () => {
    return items.reduce((total, item) => {
      const pricing = calculatePricing(item.profile.tariffMin, item.profile.tariffMax, item.durationMonths);
      return total + pricing.discountedTariff * item.durationMonths * item.quantity;
    }, 0);
  };

  const getItemCount = () => {
    return items.reduce((count, item) => count + item.quantity, 0);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateDuration,
        clearCart,
        getTotalEstimate,
        getItemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
}
