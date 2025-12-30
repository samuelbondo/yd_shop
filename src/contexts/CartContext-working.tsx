import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, ProductVariant } from '../types';
import { useAuth } from './AuthContext';

export interface CartItemData {
  id: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
}

interface CartContextType {
  items: CartItemData[];
  addItem: (product: Product, quantity?: number, variant?: ProductVariant) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getSubtotal: () => number;
  getItemCount: () => number;
  deliveryFee: number;
  setDeliveryFee: (fee: number) => void;
  getItemsByVendor: () => Record<string, CartItemData[]>;
  getVendorTotals: () => Record<string, { subtotal: number; total: number; itemCount: number }>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItemData[]>([]);
  const [deliveryFee, setDeliveryFee] = useState(0);

  // Load cart from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`cart_${user?.id || 'guest'}`);
      if (stored) {
        setItems(JSON.parse(stored));
      }
    } catch (error) {
      console.warn('Failed to load cart:', error);
    }
  }, [user?.id]);

  // Save cart to localStorage when items change
  useEffect(() => {
    try {
      localStorage.setItem(`cart_${user?.id || 'guest'}`, JSON.stringify(items));
    } catch (error) {
      console.warn('Failed to save cart:', error);
    }
  }, [items, user?.id]);

  const addItem = (product: Product, quantity: number = 1, variant?: ProductVariant) => {
    setItems(prev => {
      const existingIndex = prev.findIndex(
        item => item.product.id === product.id && item.variant?.id === variant?.id
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }

      return [...prev, {
        id: `${product.id}-${variant?.id || 'default'}-${Date.now()}`,
        product,
        variant,
        quantity
      }];
    });
  };

  const removeItem = (itemId: string) => {
    setItems(prev => prev.filter(item => item.id !== itemId));
  };

  const updateQuantity = (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(itemId);
      return;
    }
    setItems(prev => prev.map(item => 
      item.id === itemId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => {
    setItems([]);
    setDeliveryFee(0);
  };

  const getSubtotal = () => {
    return items.reduce((total, item) => {
      const price = item.variant?.price || item.product.price;
      return total + (price * item.quantity);
    }, 0);
  };

  const getTotal = () => {
    return getSubtotal() + deliveryFee;
  };

  const getItemCount = () => {
    return items.reduce((count, item) => count + item.quantity, 0);
  };

  const getItemsByVendor = () => {
    return items.reduce((groups, item) => {
      const vendorId = item.product.vendor_id || 'admin';
      if (!groups[vendorId]) groups[vendorId] = [];
      groups[vendorId].push(item);
      return groups;
    }, {} as Record<string, CartItemData[]>);
  };

  const getVendorTotals = () => {
    const vendorGroups = getItemsByVendor();
    const totals: Record<string, { subtotal: number; total: number; itemCount: number }> = {};
    const vendorCount = Object.keys(vendorGroups).length;
    
    Object.entries(vendorGroups).forEach(([vendorId, vendorItems]) => {
      const subtotal = vendorItems.reduce((sum, item) => {
        const price = item.variant?.price || item.product.price;
        return sum + (price * item.quantity);
      }, 0);
      const itemCount = vendorItems.reduce((count, item) => count + item.quantity, 0);
      
      totals[vendorId] = {
        subtotal,
        total: subtotal + (vendorCount > 0 ? deliveryFee / vendorCount : 0),
        itemCount
      };
    });
    
    return totals;
  };

  return (
    <CartContext.Provider value={{
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getTotal,
      getSubtotal,
      getItemCount,
      deliveryFee,
      setDeliveryFee,
      getItemsByVendor,
      getVendorTotals
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}