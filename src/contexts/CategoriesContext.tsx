import React, { createContext, useContext, useState, useEffect } from 'react';
import { ProductService } from '../lib/productService';
interface Category {
  id: string;
  name: string;
  icon: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}
interface CategoriesContextType {
  categories: Category[];
  loading: boolean;
  error: string | null;
  refreshCategories: () => void;
}
const CategoriesContext = createContext<CategoriesContextType>({
  categories: [],
  loading: false,
  error: null,
  refreshCategories: () => {},
});
export const useCategories = () => useContext(CategoriesContext);
export const CategoriesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await ProductService.getCategories();
      if (result.error) {
        throw result.error;
      }
      const categoriesData = result.data || [];
      setCategories(categoriesData);
    } catch (err: any) {
      console.error('❌ CategoriesContext: Error fetching categories:', err);
      setError(err.message || 'Failed to load categories');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };
  const refreshCategories = () => {
    fetchCategories();
  };
  useEffect(() => {
    fetchCategories();
  }, []);
  return (
    <CategoriesContext.Provider value={{ categories, loading, error, refreshCategories }}>
      {children}
    </CategoriesContext.Provider>
  );
};
