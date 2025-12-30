import { supabase } from './supabase';
import { Product } from '../types';
import { CacheService } from './cacheService';
import { logger } from './logger';

export class ProductService {
  // Always fetch fresh data from database with proper visibility rules
  static async getAllProducts(userId?: string, userRole?: string) {
    try {
      if (userRole === 'admin') {
        // Admin dashboard: all products
        return await this.getAdminProducts();
      } else if (userRole === 'vendor' && userId) {
        // Vendor dashboard: only their own products
        return await this.getVendorProducts(userId);
      } else {
        // Public shop: approved products only
        return await this.getPublicProducts();
      }
    } catch (error) {
      console.error('Error in getAllProducts:', error);
      return { data: [], error };
    }
  }

  // Admin dashboard: all products with vendor labels
  static async getAdminProducts() {
    try {
      // Use direct query with proper joins for reliability
      const { data: directData, error: directError } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          product_images(id, image_url, alt_text, is_primary, sort_order)
        `)
        .order('created_at', { ascending: false });
      
      if (directError) {
        console.error('Error fetching admin products:', directError);
        return { data: [], error: directError };
      }
      
      const products = directData || [];
      
      // Add vendor labels
      const vendorIds = products.filter(p => p.vendor_id).map(p => p.vendor_id);
      let vendorMap = {};
      
      if (vendorIds.length > 0) {
        // Try to get vendors from users table
        const { data: vendors } = await supabase
          .from('users')
          .select('id, full_name, email')
          .in('id', vendorIds);
        
        vendorMap = (vendors || []).reduce((acc, vendor) => {
          acc[vendor.id] = vendor;
          return acc;
        }, {});
      }

      const transformedProducts = products.map(product => ({
        ...product,
        vendor_label: product.vendor_id ? vendorMap[product.vendor_id]?.full_name || 'Unknown Vendor' : 'Platform',
        images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || [],
        product_images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || []
      }));

      return { data: transformedProducts, error: null };
    } catch (error) {
      console.error('Error in getAdminProducts:', error);
      return { data: [], error };
    }
  }

  // Vendor dashboard: only their own products
  static async getVendorProducts(userId: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          product_images(id, image_url, alt_text, is_primary, sort_order)
        `)
        .eq('vendor_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching vendor products:', error);
        return { data: [], error };
      }

      const transformedProducts = data?.map(product => ({
        ...product,
        images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || [],
        product_images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || []
      })) || [];

      return { data: transformedProducts, error: null };
    } catch (error) {
      console.error('Error in getVendorProducts:', error);
      return { data: [], error };
    }
  }

  // Public shop: approved products only (platform and vendor)
  static async getPublicProducts() {
    try {
      // Check cache first
      const cacheKey = 'public_products';
      const cached = CacheService.get(cacheKey);
      if (cached) {
        return { data: cached, error: null };
      }

      // Try optimized RPC function first
      try {
        const { data: fastProducts, error: rpcError } = await supabase.rpc('get_public_products_fast');
        if (!rpcError && fastProducts) {
          CacheService.set(cacheKey, fastProducts, 3);
          return { data: fastProducts, error: null };
        }
      } catch (rpcError) {
        logger.log('RPC not available, using fallback query');
      }

      // Fallback to regular query - use left join to include products without images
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
        images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || [],
        product_images: product.product_images?.sort((a, b) => a.sort_order - b.sort_order) || []
      })) || [];

      // Cache for 3 minutes
      CacheService.set(cacheKey, transformedProducts, 3);

      return { data: transformedProducts, error: null };
    } catch (error) {
      console.error('Error in getPublicProducts:', error);
      return { data: [], error };
    }
  }

  // Fallback method using regular queries
  static async getAllProductsFallback(userId?: string, userRole?: string) {
    try {
      let query = supabase
        .from('products')
        .select(`
          *,
          vendor_profiles!products_vendor_id_fkey(id, business_name, user_id),
          categories!products_category_id_fkey(id, name),
          product_images!product_images_product_id_fkey(id, image_url, alt_text, is_primary, sort_order)
        `);

      if (userRole === 'admin') {
        query = query.order('created_at', { ascending: false });
      } else if (userId) {
        const { data: vendorProfile } = await supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();

        if (!vendorProfile) {
          return { data: [], error: null };
        }

        query = query
          .eq('vendor_id', vendorProfile.id)
          .order('created_at', { ascending: false });
      }

      const { data, error } = await query;
      
      if (error) {
        console.error('Error fetching products:', error);
        return { data: [], error };
      }

      const transformedProducts = data?.map(product => ({
        ...product,
        vendor: product.vendor_profiles,
        category: product.categories,
        product_images: product.product_images || []
      })) || [];
      
      return { data: transformedProducts, error: null };
    } catch (error) {
      console.error('Error in getAllProductsFallback:', error);
      return { data: [], error };
    }
  }

  static async getProductById(productId: string) {
    try {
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

      // Transform data
      const transformedProduct = {
        ...data,
        images: data.product_images
          ?.sort((a, b) => a.sort_order - b.sort_order) || [],
        product_images: data.product_images
          ?.sort((a, b) => a.sort_order - b.sort_order) || []
      };

      return { data: transformedProduct, error: null };
    } catch (error) {
      console.error('Error in getProductById:', error);
      return { data: null, error };
    }
  }

  static async createProduct(productData: any, images: { url: string; description: string; brand?: string; color?: string; type?: string }[] = []) {
    try {
      // Input validation
      if (!productData.name?.trim()) {
        throw new Error('Product name is required');
      }
      if (!productData.price || productData.price <= 0) {
        throw new Error('Valid price is required');
      }
      if (productData.stock_quantity < 0) {
        throw new Error('Stock quantity cannot be negative');
      }
      
      // Sanitize inputs
      const sanitizedData = {
        ...productData,
        name: productData.name.trim(),
        description: productData.description?.trim() || null,
        price: Math.max(0, Number(productData.price)),
        stock_quantity: Math.max(0, Number(productData.stock_quantity)),
        vendor_id: productData.vendor_id || null // null = platform product
      };
      
      const isAdmin = sanitizedData.user_role === 'admin';
      
      // Set approval status based on product type (backward compatible)
      const productWithApproval = {
        ...sanitizedData,
        is_approved: sanitizedData.vendor_id === null ? true : false, // Platform auto-approved, vendor pending
        approved_by: sanitizedData.vendor_id === null ? null : undefined,
        approved_at: sanitizedData.vendor_id === null ? new Date().toISOString() : null,
        status: 'active',
        slug: sanitizedData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        updated_at: new Date().toISOString()
      };
      
      delete productWithApproval.user_role;

      const { data: newProduct, error } = await supabase
        .from('products')
        .insert(productWithApproval)
        .select()
        .single();
      
      if (error) {
        logger.error('Error creating product:', error);
        return { data: null, error };
      }

      // Handle product images
      if (images.length > 0 && newProduct) {
        const validImages = images.filter(img => img.url?.trim());
        if (validImages.length > 0) {
          const imageData = validImages.map((img, index) => ({
            product_id: newProduct.id,
            image_url: img.url.trim(),
            alt_text: img.description?.trim() || '',
            is_primary: index === 0,
            sort_order: index
          }));
          
          const { error: imageError } = await supabase
            .from('product_images')
            .insert(imageData);

          if (imageError) {
            logger.error('Error creating product images:', imageError);
          }
        }
      }

      return { data: newProduct, error: null };
    } catch (error) {
      logger.error('Error in createProduct:', error);
      return { data: null, error };
    }
  }

  static async updateProduct(productId: string, productData: any, images: { url: string; description: string; brand?: string; color?: string; type?: string }[] = []) {
    try {
      // Input validation
      if (!productId?.trim()) {
        throw new Error('Product ID is required');
      }
      if (!productData.name?.trim()) {
        throw new Error('Product name is required');
      }
      if (!productData.price || productData.price <= 0) {
        throw new Error('Valid price is required');
      }
      if (productData.stock_quantity < 0) {
        throw new Error('Stock quantity cannot be negative');
      }
      
      // Sanitize inputs
      const sanitizedData = {
        ...productData,
        name: productData.name.trim(),
        description: productData.description?.trim() || null,
        price: Math.max(0, Number(productData.price)),
        stock_quantity: Math.max(0, Number(productData.stock_quantity))
      };
      
      const { data, error } = await supabase
        .from('products')
        .update({
          ...sanitizedData,
          slug: sanitizedData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
          updated_at: new Date().toISOString()
        })
        .eq('id', productId)
        .select()
        .single();
      
      if (error) {
        logger.error('Error updating product:', error);
        return { data: null, error };
      }

      // Handle product images with validation
      if (images.length > 0) {
        // Delete existing images
        await supabase
          .from('product_images')
          .delete()
          .eq('product_id', productId);
        
        // Insert new images with validation
        const validImages = images.filter(img => img.url?.trim());
        if (validImages.length > 0) {
          const imageData = validImages.map((img, index) => ({
            product_id: productId,
            image_url: img.url.trim(),
            alt_text: img.description?.trim() || '',
            is_primary: index === 0,
            sort_order: index
          }));
          
          const { error: imageError } = await supabase
            .from('product_images')
            .insert(imageData);

          if (imageError) {
            logger.error('Error updating product images:', imageError);
            // Don't fail the whole product update if images fail
          }
        }
      }

      return { data, error: null };
    } catch (error) {
      logger.error('Error in updateProduct:', error);
      return { data: null, error };
    }
  }

  static async deleteProduct(productId: string, userRole?: string) {
    try {
      if (userRole === 'admin') {
        // Use admin RPC function for better access control
        const { data, error } = await supabase.rpc('admin_delete_product', {
          product_id: productId
        });
        
        if (error) {
          logger.error('Error deleting product via admin function:', error);
          // Fallback to regular delete
          return await this.deleteProductFallback(productId);
        }

        return { error: null };
      } else {
        return await this.deleteProductFallback(productId);
      }
    } catch (error) {
      logger.error('Error in deleteProduct:', error);
      return { error };
    }
  }

  static async deleteProductFallback(productId: string) {
    try {
      // Delete product images first
      await supabase
        .from('product_images')
        .delete()
        .eq('product_id', productId);
      
      // Delete the product
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);
      
      if (error) {
        logger.error('Error deleting product:', error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      logger.error('Error in deleteProductFallback:', error);
      return { error };
    }
  }

  static async updateProductStatus(productId: string, status: string, userRole?: string) {
    try {
      if (userRole === 'admin') {
        // Use admin RPC function for better access control
        const { data, error } = await supabase.rpc('admin_update_product_status', {
          product_id: productId,
          new_status: status
        });
        
        if (error) {
          console.error('Error updating product status via admin function:', error);
          // Fallback to regular update
          return await this.updateProductStatusFallback(productId, status);
        }

        return { data, error: null };
      } else {
        return await this.updateProductStatusFallback(productId, status);
      }
    } catch (error) {
      console.error('Error in updateProductStatus:', error);
      return { data: null, error };
    }
  }

  static async updateProductStatusFallback(productId: string, status: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .update({ 
          status, 
          updated_at: new Date().toISOString() 
        })
        .eq('id', productId)
        .select()
        .single();
      
      if (error) {
        console.error('Error updating product status:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in updateProductStatusFallback:', error);
      return { data: null, error };
    }
  }

  static async updateProductStock(productId: string, stockQuantity: number) {
    try {
      const { data, error } = await supabase
        .from('products')
        .update({ 
          stock_quantity: stockQuantity,
          status: stockQuantity === 0 ? 'out_of_stock' : 'active',
          updated_at: new Date().toISOString() 
        })
        .eq('id', productId)
        .select()
        .single();
      
      if (error) {
        console.error('Error updating product stock:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in updateProductStock:', error);
      return { data: null, error };
    }
  }

  static async getProductsByCategory(categoryId: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          vendor:vendor_profiles(id, business_name),
          category:categories(id, name),
          product_images(id, image_url, alt_text, is_primary, sort_order)
        `)
        .eq('category_id', categoryId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching products by category:', error);
        return { data: [], error };
      }

      // Transform data
      const transformedProducts = data?.map(product => ({
        ...product,
        images: product.product_images
          ?.sort((a, b) => a.sort_order - b.sort_order) || []
      })) || [];

      return { data: transformedProducts, error: null };
    } catch (error) {
      console.error('Error in getProductsByCategory:', error);
      return { data: [], error };
    }
  }

  static async searchProducts(searchTerm: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          vendor:vendor_profiles(id, business_name),
          category:categories(id, name),
          product_images(id, image_url, alt_text, is_primary, sort_order)
        `)
        .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error searching products:', error);
        return { data: [], error };
      }

      // Transform data
      const transformedProducts = data?.map(product => ({
        ...product,
        images: product.product_images
          ?.sort((a, b) => a.sort_order - b.sort_order) || []
      })) || [];

      return { data: transformedProducts, error: null };
    } catch (error) {
      console.error('Error in searchProducts:', error);
      return { data: [], error };
    }
  }

  static async getCategories() {
    try {
      // Check cache first
      const cacheKey = 'categories';
      const cached = CacheService.get(cacheKey);
      if (cached) {
        return { data: cached, error: null };
      }

      // Try optimized RPC function first
      try {
        const { data: fastCategories, error: rpcError } = await supabase.rpc('get_categories_fast');
        if (!rpcError && fastCategories) {
          CacheService.set(cacheKey, fastCategories, 10);
          return { data: fastCategories, error: null };
        }
      } catch (rpcError) {
        logger.log('Categories RPC not available, using fallback query');
      }

      // Fallback to regular query
      const { data, error } = await supabase
        .from('categories')
        .select('id, name, slug, description, icon')
        .eq('is_active', true)
        .order('sort_order');
      
      if (error) {
        console.error('Error fetching categories:', error);
        return { data: [], error };
      }

      // Cache for 10 minutes
      CacheService.set(cacheKey, data || [], 10);

      return { data: data || [], error: null };
    } catch (error) {
      console.error('Error in getCategories:', error);
      return { data: [], error };
    }
  }

  static async getProductStats(userRole?: string) {
    try {
      if (userRole === 'admin') {
        // Use admin RPC function for comprehensive stats
        const { data, error } = await supabase.rpc('admin_get_product_stats');
        
        if (error) {
          console.error('Error fetching product stats via admin function:', error);
          return { data: null, error };
        }

        return { data, error: null };
      } else {
        // Basic stats for non-admin users
        const { data, error } = await supabase
          .from('products')
          .select('status, stock_quantity, low_stock_threshold')
          .eq('vendor_id', 'current_vendor_id'); // This would need to be passed in

        if (error) {
          console.error('Error fetching basic product stats:', error);
          return { data: null, error };
        }

        // Calculate basic stats
        const stats = {
          total_products: data.length,
          active_products: data.filter(p => p.status === 'active').length,
          draft_products: data.filter(p => p.status === 'draft').length,
          out_of_stock_products: data.filter(p => p.status === 'out_of_stock').length,
          low_stock_products: data.filter(p => p.stock_quantity <= p.low_stock_threshold).length
        };

        return { data: stats, error: null };
      }
    } catch (error) {
      console.error('Error in getProductStats:', error);
      return { data: null, error };
    }
  }

  static async bulkUpdateProductStatus(productIds: string[], status: string, userRole?: string) {
    try {
      if (userRole === 'admin') {
        // Use admin RPC function for bulk operations
        const { data, error } = await supabase.rpc('admin_bulk_update_product_status', {
          product_ids: productIds,
          new_status: status
        });
        
        if (error) {
          console.error('Error bulk updating product status via admin function:', error);
          return { data: null, error };
        }

        return { data, error: null };
      } else {
        // Regular bulk update for non-admin users
        const { data, error } = await supabase
          .from('products')
          .update({ 
            status, 
            updated_at: new Date().toISOString() 
          })
          .in('id', productIds)
          .select();
        
        if (error) {
          console.error('Error bulk updating product status:', error);
          return { data: null, error };
        }

        return { data, error: null };
      }
    } catch (error) {
      console.error('Error in bulkUpdateProductStatus:', error);
      return { data: null, error };
    }
  }

  static async approveProduct(productId: string, adminId: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .update({
          is_approved: true,
          approved_by: adminId,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', productId)
        .select()
        .single();
      
      if (error) {
        console.error('Error approving product:', error);
        return { success: false, error };
      }

      return { success: true, data, error: null };
    } catch (error) {
      console.error('Error in approveProduct:', error);
      return { success: false, error };
    }
  }

  static async rejectProduct(productId: string, adminId: string, reason: string) {
    try {
      const { data, error } = await supabase
        .from('products')
        .update({
          is_approved: false,
          approved_by: adminId,
          approved_at: new Date().toISOString(),
          rejection_reason: reason,
          updated_at: new Date().toISOString()
        })
        .eq('id', productId)
        .select()
        .single();
      
      if (error) {
        console.error('Error rejecting product:', error);
        return { success: false, error };
      }

      return { success: true, data, error: null };
    } catch (error) {
      console.error('Error in rejectProduct:', error);
      return { success: false, error };
    }
  }
}