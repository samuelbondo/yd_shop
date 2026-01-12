import { supabase } from './supabase';

export class OrderService {
  // ORDER CREATION — FINAL PAYLOAD (CRITICAL)
  static async createOrder(orderData: {
    delivery_location_id: string;
    delivery_address?: string;
    subtotal: number;
    total: number;
  }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // CRITICAL: Only send required fields, let server handle the rest
      const { data, error } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,                    // REQUIRED - RLS enforced
          delivery_location_id: orderData.delivery_location_id, // REQUIRED
          delivery_address: orderData.delivery_address,         // OPTIONAL
          subtotal: orderData.subtotal,                        // REQUIRED
          total: orderData.total                               // REQUIRED
          // DO NOT SEND: delivery_fee, status, estimated_delivery (handled server-side)
        })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }

  // "MY ORDERS" PAGE (USER DASHBOARD)
  static async getUserOrders() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // RLS ensures user only sees their own orders
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  // Get single order details
  static async getOrderById(orderId: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // RLS ensures user only sees their own order
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }

  // DELIVERY FEE CALCULATION (BACKEND ONLY)
  static async calculateDeliveryFee(locationId: string, orderTotal: number) {
    try {
      const { data, error } = await supabase.rpc(
        'calculate_delivery_fee',
        {
          p_location_id: locationId,
          p_order_total: orderTotal
        }
      );

      if (error) throw error;
      return { data: data || 0, error: null };
    } catch (error: any) {
      return { data: 0, error: error.message };
    }
  }

  // FETCH DELIVERY LOCATIONS
  static async getActiveLocations() {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, province, district, sector, delivery_fee')
        .eq('is_active', true)
        .order('province');

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }
}