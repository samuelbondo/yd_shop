import { supabase } from './supabase';
export class OrderCommissionService {
  /**
   * Calculate and record commission for a completed order
   */
  static async calculateOrderCommission(orderId: string) {
    try {
      // Get order details
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select('id, vendor_id, total, status')
        .eq('id', orderId)
        .single();
      if (orderError || !order) {
        throw new Error('Order not found');
      }
      // Only calculate commission for delivered orders with vendors
      if (order.status !== 'delivered' || !order.vendor_id) {
        return { success: false, message: 'No commission calculation needed' };
      }
      // Get vendor commission rate
      const { data: vendorCommission } = await supabase
        .from('vendor_commissions')
        .select('commission_rate')
        .eq('vendor_id', order.vendor_id)
        .single();
      // Get default rate if no vendor-specific rate
      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('default_commission_rate')
        .single();
      const commissionRate = vendorCommission?.commission_rate || platformSettings?.default_commission_rate || 5;
      const commissionAmount = order.total * (commissionRate / 100);
      // Update or create vendor commission record
      const { error: upsertError } = await supabase
        .from('vendor_commissions')
        .upsert({
          vendor_id: order.vendor_id,
          commission_rate: commissionRate,
          updated_at: new Date().toISOString()
        });
      if (upsertError) {
        const sanitizedError = upsertError instanceof Error 
          ? `${upsertError.name}: ${upsertError.message}`
          : String(upsertError).replace(/[\r\n\t]/g, ' ').substring(0, 200);
        console.error('Error updating vendor commission:', sanitizedError);
      }
      return {
        success: true,
        commission_amount: commissionAmount,
        commission_rate: commissionRate,
        vendor_earnings: order.total - commissionAmount
      };
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error calculating order commission:', sanitizedError);
      return { success: false, error };
    }
  }
  /**
   * Get commission summary for a vendor
   */
  static async getVendorCommissionSummary(vendorId: string) {
    try {
      // Get all delivered orders for this vendor
      const { data: orders } = await supabase
        .from('orders')
        .select('total, created_at')
        .eq('vendor_id', vendorId)
        .eq('status', 'delivered');
      // Get commission settings
      const { data: vendorCommission } = await supabase
        .from('vendor_commissions')
        .select('*')
        .eq('vendor_id', vendorId)
        .single();
      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('default_commission_rate')
        .single();
      const commissionRate = vendorCommission?.commission_rate || platformSettings?.default_commission_rate || 5;
      const totalSales = orders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;
      const commissionEarned = totalSales * (commissionRate / 100);
      const vendorEarnings = totalSales - commissionEarned;
      return {
        success: true,
        data: {
          total_sales: totalSales,
          commission_rate: commissionRate,
          commission_earned: commissionEarned,
          vendor_earnings: vendorEarnings,
          total_orders: orders?.length || 0
        }
      };
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error getting vendor commission summary:', sanitizedError);
      return { success: false, error };
    }
  }
  /**
   * Process automatic commission calculation when order status changes to delivered
   */
  static async processOrderDelivery(orderId: string) {
    try {
      const result = await this.calculateOrderCommission(orderId);
      if (result.success) {
        // You could add notification logic here
        // await this.notifyVendorCommission(vendorId, result);
      }
      return result;
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error processing order delivery commission:', sanitizedError);
      return { success: false, error };
    }
  }
  /**
   * Get platform commission analytics
   */
  static async getPlatformCommissionAnalytics() {
    try {
      // Get all delivered orders with vendors
      const { data: orders } = await supabase
        .from('orders')
        .select('vendor_id, total, created_at')
        .eq('status', 'delivered')
        .not('vendor_id', 'is', null);
      // Get all vendor commission rates
      const { data: vendorCommissions } = await supabase
        .from('vendor_commissions')
        .select('vendor_id, commission_rate');
      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('default_commission_rate')
        .single();
      const defaultRate = platformSettings?.default_commission_rate || 5;
      // Create commission rate map
      const commissionMap = new Map();
      vendorCommissions?.forEach(vc => {
        commissionMap.set(vc.vendor_id, vc.commission_rate);
      });
      // Calculate totals
      let totalSales = 0;
      let totalCommission = 0;
      const vendorBreakdown = new Map();
      orders?.forEach(order => {
        const commissionRate = commissionMap.get(order.vendor_id) || defaultRate;
        const commission = order.total * (commissionRate / 100);
        totalSales += order.total;
        totalCommission += commission;
        if (!vendorBreakdown.has(order.vendor_id)) {
          vendorBreakdown.set(order.vendor_id, {
            sales: 0,
            commission: 0,
            orders: 0
          });
        }
        const vendor = vendorBreakdown.get(order.vendor_id);
        vendor.sales += order.total;
        vendor.commission += commission;
        vendor.orders += 1;
      });
      return {
        success: true,
        data: {
          total_sales: totalSales,
          total_commission: totalCommission,
          vendor_earnings: totalSales - totalCommission,
          vendor_breakdown: Object.fromEntries(vendorBreakdown),
          total_orders: orders?.length || 0
        }
      };
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error getting platform commission analytics:', sanitizedError);
      return { success: false, error };
    }
  }
}