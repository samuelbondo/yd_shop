import { supabase } from './supabase';

export class AdminProductService {
  /**
   * Get all products for admin dashboard with proper image handling
   */
  static async getAllProductsForAdmin() {
    try {
      // Direct query with proper joins - this will work regardless of RPC functions
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          product_images(
            id, 
            image_url, 
            alt_text, 
            is_primary, 
            sort_order
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching admin products:', error);
        return { data: [], error, count: 0 };
      }

      // Transform and sort images
      const transformedProducts = (data || []).map(product => ({
        ...product,
        images: this.sortAndProcessImages(product.product_images || []),
        product_images: this.sortAndProcessImages(product.product_images || []),
        vendor_label: product.vendor_id ? 'Vendor Product' : 'Platform Product'
      }));

      return { 
        data: transformedProducts, 
        error: null, 
        count: transformedProducts.length 
      };
    } catch (error) {
      console.error('Error in getAllProductsForAdmin:', error);
      return { data: [], error, count: 0 };
    }
  }

  /**
   * Sort and process product images
   */
  private static sortAndProcessImages(images: any[]) {
    if (!Array.isArray(images)) return [];
    
    return images
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
      .map(img => ({
        ...img,
        // Ensure we have a valid image URL
        image_url: img.image_url || '/placeholder.svg'
      }));
  }

  /**
   * Get product statistics for admin dashboard
   */
  static async getProductStats() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('status, is_approved, vendor_id');

      if (error) {
        console.error('Error fetching product stats:', error);
        return {
          total: 0,
          active: 0,
          draft: 0,
          pending_approval: 0,
          vendor_products: 0,
          platform_products: 0
        };
      }

      const products = data || [];
      
      return {
        total: products.length,
        active: products.filter(p => p.status === 'active').length,
        draft: products.filter(p => p.status === 'draft').length,
        pending_approval: products.filter(p => !p.is_approved).length,
        vendor_products: products.filter(p => p.vendor_id).length,
        platform_products: products.filter(p => !p.vendor_id).length
      };
    } catch (error) {
      console.error('Error in getProductStats:', error);
      return {
        total: 0,
        active: 0,
        draft: 0,
        pending_approval: 0,
        vendor_products: 0,
        platform_products: 0
      };
    }
  }
}