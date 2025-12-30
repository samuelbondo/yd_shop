import { supabase } from './supabase';
import { Review } from '../types';

export class ReviewService {
  // Create a new review (customers only, for completed orders)
  static async createReview(reviewData: {
    product_id: string;
    vendor_id: string;
    order_id: string;
    rating: number;
    comment?: string;
    title?: string;
  }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Verify user can review this product (order exists and is completed)
      const { data: orderCheck } = await supabase
        .from('orders')
        .select('id, status, order_items!inner(product_id)')
        .eq('id', reviewData.order_id)
        .eq('user_id', user.id)
        .eq('status', 'delivered')
        .eq('order_items.product_id', reviewData.product_id)
        .single();

      if (!orderCheck) {
        throw new Error('You can only review products from completed orders');
      }

      // Check if review already exists
      const { data: existingReview } = await supabase
        .from('reviews')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', reviewData.product_id)
        .eq('order_id', reviewData.order_id)
        .single();

      if (existingReview) {
        throw new Error('You have already reviewed this product');
      }

      const { data, error } = await supabase
        .from('reviews')
        .insert({
          ...reviewData,
          user_id: user.id,
          is_approved: false,
          is_verified_purchase: true
        })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }

  // Get reviews for a product (approved only for customers)
  static async getProductReviews(productId: string) {
    try {
      const { data, error } = await supabase.rpc('get_product_reviews', {
        product_id_param: productId
      });
      
      if (error) throw error;
      
      // Transform to expected format
      const transformedData = (data || []).map((review: any) => ({
        ...review,
        users: { full_name: review.customer_name, avatar_url: review.avatar_url }
      }));
      
      return { data: transformedData, error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  // Get reviews for vendor's products (vendor only)
  static async getVendorReviews(vendorId: string) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          *,
          users!inner(full_name),
          products!inner(name)
        `)
        .eq('vendor_id', vendorId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  // Get all reviews (admin only)
  static async getAllReviews(filters?: {
    is_approved?: boolean;
    vendor_id?: string;
    product_id?: string;
  }) {
    try {
      // Use RPC function for reliable data
      const { data, error } = await supabase.rpc('get_admin_reviews');
      
      if (error) throw error;
      
      // Transform to expected format
      const transformedData = (data || []).map((review: any) => ({
        ...review,
        users: { full_name: review.customer_name, email: review.customer_email },
        products: { name: review.product_name },
        vendor_profiles: review.vendor_name ? { business_name: review.vendor_name } : null
      }));
      
      // Apply filters
      let filteredData = transformedData;
      if (filters?.is_approved !== undefined) {
        filteredData = filteredData.filter(r => r.is_approved === filters.is_approved);
      }
      
      return { data: filteredData, error: null };
    } catch (error: any) {
      console.error('Error in getAllReviews:', error);
      return { data: [], error: error.message };
    }
  }

  // Update review status (admin only)
  static async updateReviewStatus(reviewId: string, isApproved: boolean) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .update({ is_approved: isApproved })
        .eq('id', reviewId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }

  // Delete review (admin only)
  static async deleteReview(reviewId: string) {
    try {
      const { error } = await supabase
        .from('reviews')
        .delete()
        .eq('id', reviewId);

      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error: error.message };
    }
  }

  // Get reviewable products for user (completed orders without reviews)
  static async getReviewableProducts(userId: string) {
    try {
      const { data, error } = await supabase.rpc('get_reviewable_products', {
        customer_user_id: userId
      });

      if (error) throw error;

      // Transform data to match expected format
      const reviewableItems = (data || []).map((item: any) => ({
        product_id: item.product_id,
        product_name: item.product_name,
        orders: {
          id: item.order_id,
          order_number: item.order_number,
          vendor_id: item.vendor_id,
          created_at: item.created_at
        },
        products: {
          name: item.product_name,
          images: item.product_images || []
        }
      }));

      return { data: reviewableItems, error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  // Get product rating summary
  static async getProductRatingSummary(productId: string) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('rating')
        .eq('product_id', productId)
        .eq('is_approved', true);

      if (error) throw error;

      const reviews = data || [];
      const totalReviews = reviews.length;
      
      if (totalReviews === 0) {
        return { 
          data: { 
            averageRating: 0, 
            totalReviews: 0, 
            ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } 
          }, 
          error: null 
        };
      }

      const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews;
      
      const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      reviews.forEach(review => {
        ratingDistribution[review.rating as keyof typeof ratingDistribution]++;
      });

      return { 
        data: { 
          averageRating: Math.round(averageRating * 10) / 10, 
          totalReviews, 
          ratingDistribution 
        }, 
        error: null 
      };
    } catch (error: any) {
      return { 
        data: { 
          averageRating: 0, 
          totalReviews: 0, 
          ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } 
        }, 
        error: error.message 
      };
    }
  }

  // Get testimonials for homepage (approved reviews with high ratings)
  static async getTestimonials(limit: number = 6) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          id,
          rating,
          title,
          comment,
          created_at,
          users (
            id,
            full_name,
            avatar_url
          )
        `)
        .eq('is_approved', true)
        .gte('rating', 4)
        .not('comment', 'is', null)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      const testimonials = (data || []).map(review => ({
        id: review.id,
        customer_name: review.users?.full_name || 'Verified Customer',
        customer_location: 'Rwanda',
        customer_avatar_url: review.users?.avatar_url || null,
        testimonial_text: review.comment,
        rating: review.rating,
        created_at: review.created_at
      }));

      return { data: testimonials, error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  // Get customer's own reviews
  static async getCustomerReviews(userId: string) {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select(`
          id,
          rating,
          title,
          comment,
          is_approved,
          created_at,
          products (
            id,
            name,
            images
          ),
          vendor_profiles (
            business_name
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }
}