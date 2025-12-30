import { supabase } from './supabase';
import { Product } from '../types';
import { cacheService, CACHE_KEYS, CACHE_TTL } from './cacheService';

export class OptimizedProductService {
  // Get public products with caching
  static async getPublicProducts() {
    try {
      // Check cache first
      const cachedProducts = cacheService.get(CACHE_KEYS.PRODUCTS);
      if (cachedProducts) {
        return { data: cachedProducts, error: null, fromCache: true };
      }

      // Fetch from database
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          product_images(id, image_url, alt_text, is_primary, sort_order)
        `)
        .eq('status', 'active')
        .or('is_approved.is.true,is_approved.is.null')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching public products:', error);
        return { data: [], error };
      }

      const transformedProducts = data?.map(product => ({
        ...product,
        product_images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || []
      })) || [];

      // Cache the results
      cacheService.set(CACHE_KEYS.PRODUCTS, transformedProducts, CACHE_TTL.PRODUCTS);

      return { data: transformedProducts, error: null, fromCache: false };
    } catch (error) {
      console.error('Error in getPublicProducts:', error);
      return { data: [], error };
    }
  }

  // Get categories with caching
  static async getCategories() {
    try {
      // Check cache first
      const cachedCategories = cacheService.get(CACHE_KEYS.CATEGORIES);
      if (cachedCategories) {
        return { data: cachedCategories, error: null, fromCache: true };
      }

      // Fetch from database
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, slug, description, icon')
        .eq('is_active', true)
        .order('sort_order');
      
      if (error) {
        console.error('Error fetching categories:', error);
        return { data: [], error };
      }

      const categories = data || [];

      // Cache the results
      cacheService.set(CACHE_KEYS.CATEGORIES, categories, CACHE_TTL.CATEGORIES);

      return { data: categories, error: null, fromCache: false };
    } catch (error) {
      console.error('Error in getCategories:', error);
      return { data: [], error };
    }
  }

  // Get featured products with caching
  static async getFeaturedProducts() {
    try {
      // Check cache first
      const cachedFeatured = cacheService.get(CACHE_KEYS.FEATURED_PRODUCTS);
      if (cachedFeatured) {
        return { data: cachedFeatured, error: null, fromCache: true };
      }

      // Get all products first (might be cached)
      const productsResult = await this.getPublicProducts();
      if (productsResult.error) {
        return productsResult;
      }

      // Filter featured products
      const featuredProducts = productsResult.data.filter(p => p.is_featured);

      // Cache featured products separately
      cacheService.set(CACHE_KEYS.FEATURED_PRODUCTS, featuredProducts, CACHE_TTL.PRODUCTS);

      return { data: featuredProducts, error: null, fromCache: false };
    } catch (error) {
      console.error('Error in getFeaturedProducts:', error);
      return { data: [], error };
    }
  }

  // Get testimonials with caching
  static async getTestimonials(): Promise<{ data: any[]; error: any; fromCache?: boolean }> {
    try {
      // Check cache first
      const cachedTestimonials = cacheService.get(CACHE_KEYS.TESTIMONIALS);
      if (cachedTestimonials) {
        return { data: cachedTestimonials, error: null, fromCache: true };
      }

      // Fetch from database
      const { data: reviewsData, error } = await supabase.rpc('get_admin_reviews');
      
      if (error) {
        console.error('Error fetching testimonials:', error);
        return { data: [], error };
      }
      
      let testimonials: any[] = [];
      if (reviewsData && reviewsData.length > 0) {
        const approvedReviews = reviewsData
          .filter((r: any) => r.is_approved && r.rating >= 4 && r.comment)
          .slice(0, 3);
          
        testimonials = approvedReviews.map((review: any) => ({
          id: review.id,
          customer_name: review.customer_name || 'Verified Customer',
          customer_location: 'Rwanda',
          customer_avatar_url: null,
          testimonial_text: review.comment,
          rating: review.rating
        }));
      }

      // Cache the results
      cacheService.set(CACHE_KEYS.TESTIMONIALS, testimonials, CACHE_TTL.TESTIMONIALS);

      return { data: testimonials, error: null, fromCache: false };
    } catch (error) {
      console.error('Error fetching testimonials:', error);
      return { data: [], error };
    }
  }

  // Parallel fetch for homepage data
  static async getHomepageData() {
    try {
      // Start all requests in parallel
      const [productsPromise, categoriesPromise, testimonialsPromise] = [
        this.getPublicProducts(),
        this.getCategories(),
        this.getTestimonials()
      ];

      // Wait for all to complete
      const [productsResult, categoriesResult, testimonialsResult] = await Promise.all([
        productsPromise,
        categoriesPromise,
        testimonialsPromise
      ]);

      return {
        products: productsResult,
        categories: categoriesResult,
        testimonials: testimonialsResult
      };
    } catch (error) {
      console.error('Error in getHomepageData:', error);
      return {
        products: { data: [], error },
        categories: { data: [], error },
        testimonials: { data: [], error }
      };
    }
  }

  // Preload critical data (can be called on app initialization)
  static async preloadCriticalData() {
    try {
      // Preload in background without blocking UI
      Promise.all([
        this.getPublicProducts(),
        this.getCategories(),
        this.getFeaturedProducts()
      ]).catch(error => {
        console.warn('Preload failed:', error);
      });
    } catch (error) {
      console.warn('Error in preloadCriticalData:', error);
    }
  }

  // Invalidate cache when data changes
  static invalidateCache(keys?: string[]) {
    if (keys) {
      keys.forEach(key => cacheService.delete(key));
    } else {
      // Clear all product-related cache
      cacheService.delete(CACHE_KEYS.PRODUCTS);
      cacheService.delete(CACHE_KEYS.CATEGORIES);
      cacheService.delete(CACHE_KEYS.FEATURED_PRODUCTS);
      cacheService.delete(CACHE_KEYS.TESTIMONIALS);
    }
  }

  // Get cache statistics
  static getCacheStats() {
    return cacheService.getStats();
  }

  // Optimized search with debouncing
  static async searchProducts(searchTerm: string, options: {
    category?: string;
    priceRange?: [number, number];
    sortBy?: string;
    limit?: number;
  } = {}) {
    try {
      // Get cached products first
      const productsResult = await this.getPublicProducts();
      if (productsResult.error) {
        return productsResult;
      }

      let results = [...productsResult.data];

      // Apply search filter
      if (searchTerm) {
        const query = searchTerm.toLowerCase();
        results = results.filter(p => 
          p.name.toLowerCase().includes(query) ||
          p.description?.toLowerCase().includes(query) ||
          p.category?.name.toLowerCase().includes(query)
        );
      }

      // Apply category filter
      if (options.category) {
        results = results.filter(p => p.category_id === options.category);
      }

      // Apply price range filter
      if (options.priceRange) {
        const [min, max] = options.priceRange;
        results = results.filter(p => p.price >= min && p.price <= max);
      }

      // Apply sorting
      switch (options.sortBy) {
        case 'price-low':
          results.sort((a, b) => a.price - b.price);
          break;
        case 'price-high':
          results.sort((a, b) => b.price - a.price);
          break;
        case 'rating':
          results.sort((a, b) => b.rating - a.rating);
          break;
        case 'newest':
          results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
          break;
        case 'featured':
        default:
          results.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
      }

      // Apply limit
      if (options.limit) {
        results = results.slice(0, options.limit);
      }

      return { data: results, error: null };
    } catch (error) {
      console.error('Error in searchProducts:', error);
      return { data: [], error };
    }
  }

  // Get product by ID with caching
  static async getProductById(productId: string) {
    try {
      // Check if we have this product in the products cache
      const cachedProducts = cacheService.get(CACHE_KEYS.PRODUCTS);
      if (cachedProducts) {
        const product = cachedProducts.find(p => p.id === productId);
        if (product) {
          return { data: product, error: null, fromCache: true };
        }
      }

      // Fetch from database
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          vendor:vendor_profiles(id, business_name, user_id),
          category:categories(id, name),
          product_images(id, image_url, alt_text, is_primary, sort_order)
        `)
        .eq('id', productId)
        .single();

      if (error) {
        console.error('Error fetching product:', error);
        return { data: null, error };
      }

      const transformedProduct = {
        ...data,
        images: data.product_images
          ?.sort((a, b) => a.sort_order - b.sort_order) || []
      };

      return { data: transformedProduct, error: null, fromCache: false };
    } catch (error) {
      console.error('Error in getProductById:', error);
      return { data: null, error };
    }
  }
}