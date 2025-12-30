import { supabase } from './supabase';
import { Product, ProductVariant } from '../types';

export interface CartItemData {
  id: string;
  product: Product;
  variant?: ProductVariant;
  quantity: number;
  selectedImage?: any;
}

export class CartService {
  static async getOrCreateCart(userId?: string) {
    if (!userId) return null;
    
    try {
      // Try to get existing cart
      const { data: cart } = await supabase
        .from('carts')
        .select('id')
        .eq('user_id', userId)
        .limit(1)
        .maybeSingle();

      if (cart) {
        return cart.id;
      }

      // No cart exists, create one
      const { data: newCart, error: createError } = await supabase
        .from('carts')
        .insert({ user_id: userId })
        .select('id')
        .single();
      
      if (createError) throw createError;
      return newCart?.id;
    } catch (error) {
      console.error('Cart service error:', error);
      return null;
    }
  }

  static async getCartItems(userId?: string): Promise<CartItemData[]> {
    if (!userId) return [];

    try {
      const cartId = await this.getOrCreateCart(userId);
      if (!cartId) return [];

      console.log('Getting cart items for user:', userId, 'cart:', cartId);

      const { data, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('cart_id', cartId);

      console.log('Cart items query result:', { data, error });

      if (error) {
        console.error('Cart items query error:', error);
        return [];
      }
      if (!data || data.length === 0) return [];

      const productIds = data.map(item => item.product_id);
      const imageIds = data.map(item => item.selected_image_id).filter(Boolean);
      
      const [productsResult, imagesResult] = await Promise.all([
        supabase
          .from('products')
          .select(`
            *,
            vendor:vendor_profiles(id, business_name, user_id),
            category:categories(id, name),
            product_images!product_images_product_id_fkey(id, image_url, alt_text, brand, color, type, is_primary, sort_order)
          `)
          .in('id', productIds),
        imageIds.length > 0 ? supabase
          .from('product_images')
          .select('*')
          .in('id', imageIds) : Promise.resolve({ data: [] })
      ]);

      console.log('Products query result:', { data: productsResult.data, error: productsResult.error });

      if (productsResult.error) {
        console.error('Products query error:', productsResult.error);
      }

      return data.map(item => {
        const product = productsResult.data?.find(p => p.id === item.product_id);
        const selectedImage = imagesResult.data?.find(img => img.id === item.selected_image_id);
        if (!product) {
          console.error('Product not found for cart item:', item.product_id);
        }
        return {
          id: item.id,
          product: product || { 
            id: item.product_id, 
            name: 'Unavailable Product', 
            price: 0,
            vendor: null,
            category: null,
            product_images: [],
            status: 'inactive'
          },
          variant: null,
          quantity: item.quantity,
          selectedImage: selectedImage || null
        };
      });
    } catch (error) {
      console.error('Failed to get cart items:', error);
      return [];
    }
  }

  static async addToCart(userId: string, productId: string, quantity: number = 1, variantId?: string, selectedImageId?: string) {
    try {
      console.log('Adding to cart for user:', userId, 'product:', productId);
      
      const cartId = await this.getOrCreateCart(userId);
      if (!cartId) {
        console.error('Failed to get or create cart for user:', userId);
        return { success: false, error: 'Failed to create cart' };
      }

      console.log('Using cart ID:', cartId);

      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('cart_id', cartId)
        .eq('product_id', productId)
        .is('variant_id', null)
        .maybeSingle();

      console.log('Existing cart item:', existing);

      if (existing) {
        const { data, error } = await supabase
          .from('cart_items')
          .update({ 
            quantity: existing.quantity + quantity,
            selected_image_id: selectedImageId || null
          })
          .eq('id', existing.id)
          .select('*')
          .single();
        
        if (error) {
          console.error('Update cart item error:', error);
          return { success: false, error: error.message };
        }
        console.log('Updated existing cart item');
        return { success: true, item: data };
      } else {
        const { data, error } = await supabase
          .from('cart_items')
          .insert({
            cart_id: cartId,
            product_id: productId,
            variant_id: variantId || null,
            quantity,
            selected_image_id: selectedImageId || null
          })
          .select('*')
          .single();
        
        if (error) {
          console.error('Insert cart item error:', error);
          return { success: false, error: error.message };
        }
        console.log('Inserted new cart item:', data);
        return { success: true, item: data };
      }
    } catch (error) {
      console.error('Failed to add to cart:', error);
      return { success: false, error: error.message };
    }
  }

  static async updateQuantity(itemId: string, quantity: number) {
    try {
      if (quantity <= 0) {
        return this.removeItem(itemId);
      }

      const { error } = await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('id', itemId);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Failed to update quantity:', error);
      return { success: false, error: error.message };
    }
  }

  static async removeItem(itemId: string) {
    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Failed to remove item:', error);
      return { success: false, error: error.message };
    }
  }

  static async clearCart(userId: string) {
    try {
      const cartId = await this.getOrCreateCart(userId);
      if (!cartId) return { success: true };

      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('cart_id', cartId);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Failed to clear cart:', error);
      return { success: false, error: error.message };
    }
  }

  static async getGuestCartItems(sessionId: string): Promise<CartItemData[]> {
    try {
      // Simple direct query without complex joins
      const { data: carts } = await supabase
        .from('carts')
        .select('id')
        .eq('session_id', sessionId);

      if (!carts || carts.length === 0) return [];
      
      const cartId = carts[0].id;
      const { data: items } = await supabase
        .from('cart_items')
        .select('*')
        .eq('cart_id', cartId);

      if (!items) return [];

      const productIds = items.map(item => item.product_id);
      const imageIds = items.map(item => item.selected_image_id).filter(Boolean);
      
      if (productIds.length === 0) return [];
      
      const [productsResult, imagesResult] = await Promise.all([
        supabase
          .from('products')
          .select(`
            *,
            vendor:vendor_profiles(id, business_name, user_id),
            category:categories(id, name),
            product_images!product_images_product_id_fkey(id, image_url, alt_text, brand, color, type, is_primary, sort_order)
          `)
          .in('id', productIds),
        imageIds.length > 0 ? supabase
          .from('product_images')
          .select('*')
          .in('id', imageIds) : Promise.resolve({ data: [] })
      ]);

      return items.map(item => {
        const product = productsResult.data?.find(p => p.id === item.product_id);
        const selectedImage = imagesResult.data?.find(img => img.id === item.selected_image_id);
        if (!product) {
          console.error('Product not found for guest cart item:', item.product_id);
        }
        return {
          id: item.id,
          product: product || { 
            id: item.product_id, 
            name: 'Product Not Found', 
            price: 0,
            product_images: []
          },
          variant: null,
          quantity: item.quantity,
          selectedImage: selectedImage || null
        };
      });
    } catch (error) {
      console.error('Failed to get guest cart:', error);
      return [];
    }
  }

  static async addToGuestCart(sessionId: string, productId: string, quantity: number = 1, variantId?: string, selectedImageId?: string) {
    try {
      // First try to find existing cart
      const { data: existingCarts } = await supabase
        .from('carts')
        .select('id')
        .eq('session_id', sessionId);

      let cartId;
      if (existingCarts && existingCarts.length > 0) {
        cartId = existingCarts[0].id;
      } else {
        // Create new cart
        const { data: newCart, error } = await supabase
          .from('carts')
          .insert({ session_id: sessionId })
          .select('id')
          .single();
        
        if (error || !newCart) {
          console.error('Cart creation error:', error);
          throw new Error('Failed to create cart');
        }
        cartId = newCart.id;
      }

      // Check for existing item
      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('cart_id', cartId)
        .eq('product_id', productId)
        .is('variant_id', null)
        .maybeSingle();

      if (existing) {
        const { data, error } = await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + quantity })
          .eq('id', existing.id)
          .select('*')
          .single();
        
        if (error) {
          console.error('Update guest cart item error:', error);
          return { success: false, error: error.message };
        }
        return { success: true, item: data };
      } else {
        const { data, error } = await supabase
          .from('cart_items')
          .insert({
            cart_id: cartId,
            product_id: productId,
            variant_id: variantId || null,
            quantity,
            selected_image_id: selectedImageId || null
          })
          .select('*')
          .single();

        if (error) {
          console.error('Item insert error:', error);
          return { success: false, error: error.message };
        }
        return { success: true, item: data };
      }
    } catch (error) {
      console.error('Failed to add to guest cart:', error);
      return { success: false, error: error.message };
    }
  }

  static async clearGuestCart(sessionId: string) {
    try {
      const { data: carts } = await supabase
        .from('carts')
        .select('id')
        .eq('session_id', sessionId);

      if (carts && carts.length > 0) {
        await supabase
          .from('cart_items')
          .delete()
          .eq('cart_id', carts[0].id);
      }
      return { success: true };
    } catch (error) {
      console.error('Failed to clear guest cart:', error);
      return { success: false, error: error.message };
    }
  }

  static async migrateGuestToUser(sessionId: string, userId: string) {
    try {
      const guestItems = await this.getGuestCartItems(sessionId);
      for (const item of guestItems) {
        await this.addToCart(userId, item.product.id, item.quantity, item.variant?.id, item.selectedImage?.id);
      }
      await this.clearGuestCart(sessionId);
      return { success: true };
    } catch (error) {
      console.error('Failed to migrate cart:', error);
      return { success: false, error: error.message };
    }
  }
}