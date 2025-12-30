import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Store, DollarSign, Package, TrendingUp, Users, BarChart3 } from 'lucide-react';

interface VendorStats {
  vendor_id: string;
  vendor_name: string;
  total_orders: number;
  total_revenue: number;
  total_products: number;
  avg_order_value: number;
  commission_earned: number;
}

export default function VendorAnalytics() {
  const { user } = useAuth();
  const [vendorStats, setVendorStats] = useState<VendorStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPlatformRevenue, setTotalPlatformRevenue] = useState(0);
  const [totalCommission, setTotalCommission] = useState(0);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchVendorAnalytics();
    }
  }, [user]);

  const fetchVendorAnalytics = async () => {
    try {
      // Get vendor orders with revenue data
      const { data: orders } = await supabase
        .from('orders')
        .select(`
          id, vendor_id, total, status,
          vendor:users!vendor_id(full_name, business_name)
        `)
        .not('vendor_id', 'is', null)
        .eq('status', 'delivered');

      // Get admin orders (platform orders)
      const { data: adminOrders } = await supabase
        .from('orders')
        .select('id, total, status')
        .is('vendor_id', null)
        .eq('status', 'delivered');

      // Get vendor products count
      const { data: products } = await supabase
        .from('products')
        .select('vendor_id')
        .not('vendor_id', 'is', null);

      // Process vendor statistics
      const vendorMap = new Map<string, VendorStats>();
      
      orders?.forEach(order => {
        const vendorId = order.vendor_id;
        const vendorName = order.vendor?.business_name || order.vendor?.full_name || 'Unknown Vendor';
        
        if (!vendorMap.has(vendorId)) {
          vendorMap.set(vendorId, {
            vendor_id: vendorId,
            vendor_name: vendorName,
            total_orders: 0,
            total_revenue: 0,
            total_products: 0,
            avg_order_value: 0,
            commission_earned: 0
          });
        }
        
        const stats = vendorMap.get(vendorId)!;
        stats.total_orders += 1;
        stats.total_revenue += order.total || 0;
        stats.commission_earned += (order.total || 0) * 0.05; // 5% commission
      });

      // Add product counts
      products?.forEach(product => {
        if (vendorMap.has(product.vendor_id)) {
          vendorMap.get(product.vendor_id)!.total_products += 1;
        }
      });

      // Calculate averages
      vendorMap.forEach(stats => {
        stats.avg_order_value = stats.total_orders > 0 ? stats.total_revenue / stats.total_orders : 0;
      });

      const vendorStatsArray = Array.from(vendorMap.values())
        .sort((a, b) => b.total_revenue - a.total_revenue);

      setVendorStats(vendorStatsArray);
      
      // Calculate totals
      const platformRevenue = (adminOrders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0);
      const vendorRevenue = vendorStatsArray.reduce((sum, stats) => sum + stats.total_revenue, 0);
      const commission = vendorStatsArray.reduce((sum, stats) => sum + stats.commission_earned, 0);
      
      setTotalPlatformRevenue(platformRevenue + vendorRevenue);
      setTotalCommission(commission);
      
    } catch (error) {
      console.error('Error fetching vendor analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (user?.role !== 'admin') {
    return <div className="p-6">Access denied. Admin only.</div>;
  }

  if (loading) {
    return <div className="p-6">Loading vendor analytics...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Vendor Analytics</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Platform Revenue</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(totalPlatformRevenue)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Commission Earned</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(totalCommission)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Store className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Active Vendors</p>
              <p className="text-2xl font-bold text-gray-900">{vendorStats.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor Performance Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h2 className="text-lg font-semibold">Vendor Performance</h2>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vendor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Orders
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Products
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Revenue
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Commission
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {vendorStats.map((vendor) => (
                <tr key={vendor.vendor_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="p-2 bg-gray-100 rounded-lg mr-3">
                        <Store className="w-5 h-5 text-gray-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {vendor.vendor_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          ID: {vendor.vendor_id.slice(-8)}
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{vendor.total_orders}</div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{vendor.total_products}</div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {formatPrice(vendor.total_revenue)}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {formatPrice(vendor.avg_order_value)}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600">
                      {formatPrice(vendor.commission_earned)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {vendorStats.length === 0 && (
          <div className="text-center py-12">
            <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No vendor data available</p>
          </div>
        )}
      </div>
    </div>
  );
}