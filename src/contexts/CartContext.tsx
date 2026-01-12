import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Product, ProductVariant } from '../types';
import { CartService, CartItemData } from '../lib/cartService';
import { useAuth } from './AuthContext';
import { useCartRealtime } from '../realtime/hooks';
interface CartContextType {
  items: CartItemData[];
  addItem: (product: Product, quantity?: number, variant?: ProductVariant, selectedImageId?: string) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  getTotal: () => number;
  getSubtotal: () => number;
  getItemCount: () => number;
  getItemsByVendor: () => Record<string, CartItemData[]>;
  getVendorTotals: () => Record<string, { subtotal: number; total: number; itemCount: number }>;
  loading: boolean;
}
const CartContext = createContext<CartContextType | undefined>(undefined);
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItemData[]>([]);
  const [loading, setLoading] = useState(false);

  // Don't run cart operations on auth pages to prevent redirect loops
  const isAuthPage = window.location.pathname === '/auth' || 
                     window.location.pathname === '/auth/callback' ||
                     window.location.pathname === '/reset-password' || 
                     window.location.pathname === '/forgot-password' ||
                     window.location.pathname === '/change-email';

  const loadCart = async () => {
    if (!user?.id && !getSessionId()) return;
    if (isAuthPage) return; // Skip cart loading on auth pages
    
    setLoading(true);
    try {
      if (user?.id) {
        const cartItems = await CartService.getCartItems(user.id);
        setItems(cartItems);
      } else {
        const sessionId = getSessionId();
        const cartItems = await CartService.getGuestCartItems(sessionId);
        setItems(cartItems);
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to load cart');
      }
      setItems([]);
    } finally {
      setLoading(false);
    }
  };
  const getSessionId = () => {
    let sessionId = localStorage.getItem('cart_session');
    if (!sessionId) {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem('cart_session', sessionId);
    }
    return sessionId;
  };
  useEffect(() => {
    let mounted = true;
    const loadInitialCart = async () => {
      if (!mounted || isAuthPage) return; // Skip on auth pages
      await loadCart();
    };
    loadInitialCart();
    // Handle guest cart migration only if user just logged in
    if (user?.id && !isAuthPage) {
      const sessionId = localStorage.getItem('cart_session');
      if (sessionId) {
        CartService.migrateGuestToUser(sessionId, user.id).then(() => {
          if (mounted) {
            loadCart(); // Reload after migration
            localStorage.removeItem('cart_session');
          }
        }).catch(() => {
          if (process.env.NODE_ENV === 'development') {
            console.error('Failed to migrate guest cart');
          }
        });
      }
    }
    return () => {
      mounted = false;
    };
  }, [user?.id]);
  // Add realtime subscription for cart items - EXCLUDE ADMINS
  const currentUserId = user?.id ?? null;
  const isAdmin = user?.role === 'admin';
  
  useCartRealtime<CartItemData>(
    (item) => {
      if (!isAuthPage && !isAdmin) setItems(prev => [...prev, item]);
    },
    (item) => {
      if (!isAuthPage && !isAdmin) setItems(prev => prev.map(i => i.id === item.id ? item : i));
    },
    (item) => {
      if (!isAuthPage && !isAdmin) setItems(prev => prev.filter(i => i.id !== item.id));
    },
    currentUserId && !isAdmin ? `user_id=eq.${currentUserId}` : undefined,
    Boolean(currentUserId && !isAdmin && !isAuthPage)
  );
  const addItem = async (product: Product, quantity: number = 1, variant?: ProductVariant, selectedImageId?: string) => {
    setLoading(true);
    try {
      if (user?.id) {
        const result = await CartService.addToCart(user.id, product.id, quantity, variant?.id, selectedImageId);
        if (result.success) {
          await loadCart();
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.error('Failed to add to cart:', result.error);
          }
        }
      } else {
        const sessionId = getSessionId();
        const result = await CartService.addToGuestCart(sessionId, product.id, quantity, variant?.id, selectedImageId);
        if (result.success) {
          const cartItems = await CartService.getGuestCartItems(sessionId);
          setItems(cartItems);
        } else {
          if (process.env.NODE_ENV === 'development') {
            console.error('Failed to add to guest cart:', result.error);
          }
        }
      }
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to add item');
      }
    } finally {
      setLoading(false);
    }
  };
  const removeItem = async (itemId: string) => {
    setLoading(true);
    try {
      await CartService.removeItem(itemId);
      await loadCart();
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to remove item:', error);
      }
    } finally {
      setLoading(false);
    }
  };
  const updateQuantity = async (itemId: string, quantity: number) => {
    if (quantity <= 0) {
      await removeItem(itemId);
      return;
    }
    setLoading(true);
    try {
      await CartService.updateQuantity(itemId, quantity);
      await loadCart();
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to update quantity:', error);
      }
    } finally {
      setLoading(false);
    }
  };
  const clearCart = async () => {
    setLoading(true);
    try {
      if (user?.id) {
        await CartService.clearCart(user.id);
      } else {
        const sessionId = getSessionId();
        await CartService.clearGuestCart(sessionId);
      }
      setItems([]);
    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Failed to clear cart:', error);
      }
    } finally {
      setLoading(false);
    }
  };
  const getSubtotal = () => {
    return items.reduce((total, item) => {
      const price = item.variant?.price || item.product.price;
      return total + (price * item.quantity);
    }, 0);
  };
  const getTotal = () => {
    return getSubtotal();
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
        total: subtotal,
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
      getItemsByVendor,
      getVendorTotals,
      loading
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
