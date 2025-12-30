import { supabase } from './supabase';

export interface PaymentDistribution {
  order_id: string;
  vendor_id: string | null;
  total_amount: number;
  platform_commission: number;
  vendor_amount: number;
  status: 'pending' | 'processed' | 'failed';
}

export class PaymentDistributionService {
  static async calculateDistribution(orderId: string): Promise<PaymentDistribution | null> {
    try {
      const { data: order } = await supabase
        .from('orders')
        .select(`
          id, vendor_id, total, subtotal,
          vendor:vendor_profiles(commission_rate)
        `)
        .eq('id', orderId)
        .single();

      if (!order) return null;

      // Get platform commission rate
      const { data: settings } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'platform_commission')
        .single();

      const platformCommissionRate = settings?.value?.percentage || 5; // Default 5%
      const vendorCommissionRate = order.vendor?.commission_rate || platformCommissionRate;
      
      const commissionAmount = (order.subtotal * vendorCommissionRate) / 100;
      const vendorAmount = order.vendor_id ? order.subtotal - commissionAmount : 0;

      return {
        order_id: orderId,
        vendor_id: order.vendor_id,
        total_amount: order.total,
        platform_commission: order.vendor_id ? commissionAmount : order.total,
        vendor_amount: vendorAmount,
        status: 'pending'
      };
    } catch (error) {
      console.error('Error calculating distribution:', error);
      return null;
    }
  }

  static async createDistributionRecord(distribution: PaymentDistribution) {
    try {
      const { error } = await supabase
        .from('payment_distributions')
        .insert(distribution);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error creating distribution record:', error);
      return { success: false, error };
    }
  }

  static async processVendorPayout(distributionId: string) {
    try {
      // Mark as processed (in real implementation, integrate with payment gateway)
      const { error } = await supabase
        .from('payment_distributions')
        .update({ 
          status: 'processed',
          processed_at: new Date().toISOString()
        })
        .eq('id', distributionId);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      console.error('Error processing payout:', error);
      return { success: false, error };
    }
  }
}