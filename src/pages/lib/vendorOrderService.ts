import { supabase } from './supabase';

export class VendorOrderService {
  static async getVendorOrders(vendorId: string) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*),
          payments(*)
        `)
        .eq('vendor_id', vendorId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  static async getAdminOrders() {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*),
          payments(*)
        `)
        .is('vendor_id', null)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  static async updateOrderStatus(orderId: string, status: string, notes?: string) {
    try {
      const { error } = await supabase.rpc('update_order_status', {
        order_id: orderId,
        new_status: status,
        notes: notes || null
      });

      if (error) throw error;
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  static async verifyPayment(paymentId: string, verified: boolean, reason?: string) {
    try {
      const updateData: any = {
        status: verified ? 'verified' : 'rejected'
      };

      if (!verified && reason) {
        updateData.rejection_reason = reason;
      }

      const { error } = await supabase
        .from('payments')
        .update(updateData)
        .eq('id', paymentId);

      if (error) throw error;
      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  static async getVendorSummary(vendorId?: string) {
    try {
      const { data, error } = await supabase.rpc('get_vendor_orders_summary', {
        vendor_uuid: vendorId || null
      });

      if (error) throw error;
      return { data: data?.[0] || null, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }
}