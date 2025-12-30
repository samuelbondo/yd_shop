import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { Product } from '../types';

interface ProductCacheContextType {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  setProducts: (products: Product[]) => void;
  getProduct: (id: string) => Product | undefined;
  updateProduct: (product: Product) => void;
  clearCache: () => void;
  lastUpdated: number;
}

const ProductCacheContext = createContext<ProductCacheContextType | undefined>(undefined);

const CACHE_KEY = 'product_cache';
const CACHE_DURATION = 30 * 60 * 1000; // 30 minutes
const MAX_CACHE_SIZE = 1000;

export function ProductCacheProvider({ children }: { children: React.ReactNode }) {
  const [products, setProductsState] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(0);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < CACHE_DURATION && Array.isArray(data)) {
          setProductsState(data.slice(0, MAX_CACHE_SIZE));
          setLastUpdated(timestamp);
        }
      }
    } catch (err) {
      console.warn('Failed to load product cache:', err);
    }
  }, []);

  const setProducts = useCallback((newProducts: Product[]) => {
    try {
      const limitedProducts = newProducts.slice(0, MAX_CACHE_SIZE);
      setProductsState(limitedProducts);
      setLastUpdated(Date.now());

      // Persist to localStorage
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        data: limitedProducts,
        timestamp: Date.now()
      }));
    } catch (err) {
      console.error('Failed to cache products:', err);
    }
  }, []);

  const getProduct = useCallback((id: string) => {
    return products.find(p => p.id === id);
  }, [products]);

  const updateProduct = useCallback((updatedProduct: Product) => {
    setProductsState(prev => {
      const updated = prev.map(p => p.id === updatedProduct.id ? updatedProduct : p);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({
          data: updated,
          timestamp: Date.now()
        }));
      } catch (err) {
        console.error('Failed to update cached product:', err);
      }
      return updated;
    });
  }, []);

  const clearCache = useCallback(() => {
    setProductsState([]);
    setLastUpdated(0);
    localStorage.removeItem(CACHE_KEY);
  }, []);

  return (
    <ProductCacheContext.Provider value={{
      products,
      isLoading,
      error,
      setProducts,
      getProduct,
      updateProduct,
      clearCache,
      lastUpdated
    }}>
      {children}
    </ProductCacheContext.Provider>
  );
}

export function useProductCache() {
  const context = useContext(ProductCacheContext);
  if (!context) {
    throw new Error('useProductCache must be used within ProductCacheProvider');
  }
  return context;
}
