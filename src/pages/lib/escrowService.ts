import { supabase } from './supabase';
import { PaymentDistributionService } from './paymentDistribution';

export interface EscrowTransaction {
  id: string;
  order_id: string;
  amount: number;
  status: 'held' | 'released' | 'refunded';
  held_at: string;
  released_at?: string;
  release_trigger: 'delivery_confirmed' | 'manual_release' | 'dispute_resolved';
}

export class EscrowService {
  static async holdPayment(orderId: string, amount: number): Promise<{ success: boolean; escrowId?: string }> {
    try {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .insert({
          order_id: orderId,
          amount: amount,
          status: 'held',
          held_at: new Date().toISOString()
        })
        .select('id')
        .single();

      if (error) throw error;
      
      return { success: true, escrowId: data.id };
    } catch (error) {
      console.error('Error holding payment:', error);
      return { success: false };
    }
  }

  static async releasePayment(orderId: string, trigger: 'delivery_confirmed' | 'manual_release' = 'delivery_confirmed') {
    try {
      // Update escrow status
      const { error: escrowError } = await supabase
        .from('escrow_transactions')
        .update({
          status: 'released',
          released_at: new Date().toISOString(),
          release_trigger: trigger
        })
        .eq('order_id', orderId)
        .eq('status', 'held');

      if (escrowError) throw escrowError;

      // Process vendor payout
      const { data: distribution } = await supabase
        .from('payment_distributions')
        .select('*')
        .eq('order_id', orderId)
        .eq('status', 'pending')
        .single();

      if (distribution) {
        await PaymentDistributionService.processVendorPayout(distribution.id);
      }

      return { success: true };
    } catch (error) {
      console.error('Error releasing payment:', error);
      return { success: false, error };
    }
  }

  static async getEscrowStatus(orderId: string) {
    try {
      const { data } = await supabase
        .from('escrow_transactions')
        .select('*')
        .eq('order_id', orderId)
        .single();

      return data;
    } catch (error) {
      console.error('Error getting escrow status:', error);
      return null;
    }
  }
}