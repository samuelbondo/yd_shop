import { supabase } from './supabase';

export class VendorStatsService {
  static async getVendorStats(userId: string) {
    try {
      // Get vendor profile
      const { data: vendorProfile } = await supabase
        .from('vendor_profiles')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (!vendorProfile) {
        return {
          totalProducts: 0,
          totalOrders: 0,
          totalRevenue: 0,
          pendingOrders: 0,
          pendingApproval: 0,
          monthlyGrowth: 0
        };
      }

      // Get products count
      const { count: totalProducts } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('vendor_id', vendorProfile.id);

      // Get pending approval products count
      const { count: pendingApproval } = await supabase
        .from('products')
        .select('*', { count: 'exact', head: true })
        .eq('vendor_id', vendorProfile.id)
        .eq('is_approved', false);

      // Get orders count
      const { count: totalOrders } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('vendor_id', vendorProfile.id);

      // Get pending orders count
      const { count: pendingOrders } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('vendor_id', vendorProfile.id)
        .in('status', ['pending', 'confirmed']);

      // Get total revenue
      const { data: revenueData } = await supabase
        .from('orders')
        .select('total')
        .eq('vendor_id', vendorProfile.id)
        .eq('status', 'delivered');

      const totalRevenue = revenueData?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;

      return {
        totalProducts: totalProducts || 0,
        totalOrders: totalOrders || 0,
        totalRevenue,
        pendingOrders: pendingOrders || 0,
        pendingApproval: pendingApproval || 0,
        monthlyGrowth: 0 // Calculate based on historical data if needed
      };
    } catch (error) {
      console.error('Error fetching vendor stats:', error);
      return {
        totalProducts: 0,
        totalOrders: 0,
        totalRevenue: 0,
        pendingOrders: 0,
        pendingApproval: 0,
        monthlyGrowth: 0
      };
    }
  }
}