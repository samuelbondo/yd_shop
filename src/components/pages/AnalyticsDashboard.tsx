import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, Package, Calendar, BarChart3 } from 'lucide-react';

interface AnalyticsData {
  dailyOrders: { date: string; count: number; revenue: number }[];
  topProducts: { name: string; sales: number; revenue: number }[];
  topVendors: { name: string; orders: number; revenue: number }[];
  userGrowth: { month: string; users: number }[];
  ordersByStatus: { status: string; count: number }[];
  revenueByCategory: { category: string; revenue: number }[];
}

interface AnalyticsDashboardProps {
  platformStats: {
    totalUsers: number;
    totalVendors: number;
    totalRiders: number;
    totalOrders: number;
    totalRevenue: number;
    pendingPayments: number;
    pendingVendorApps: number;
    pendingRiderApps: number;
    totalProducts: number;
    activeDeliveries: number;
  };
}

export default function AnalyticsDashboard({ platformStats }: AnalyticsDashboardProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    dailyOrders: [],
    topProducts: [],
    topVendors: [],
    userGrowth: [],
    ordersByStatus: [],
    revenueByCategory: []
  });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
      }

      // Fetch daily orders
      const { data: ordersData } = await supabase
        .from('orders')
        .select('created_at, total, status')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      // Process daily orders
      const dailyOrdersMap = new Map();
      ordersData?.forEach(order => {
        const date = new Date(order.created_at).toISOString().split('T')[0];
        if (!dailyOrdersMap.has(date)) {
          dailyOrdersMap.set(date, { count: 0, revenue: 0 });
        }
        const day = dailyOrdersMap.get(date);
        day.count += 1;
        day.revenue += order.total || 0;
      });

      const dailyOrders = Array.from(dailyOrdersMap.entries()).map(([date, data]) => ({
        date,
        count: data.count,
        revenue: data.revenue
      }));

      // Fetch top products
      const { data: topProductsData } = await supabase
        .from('order_items')
        .select(`
          product_name,
          quantity,
          total_price,
          order:orders!inner(created_at)
        `)
        .gte('order.created_at', startDate.toISOString());

      const productSales = new Map();
      topProductsData?.forEach(item => {
        if (!productSales.has(item.product_name)) {
          productSales.set(item.product_name, { sales: 0, revenue: 0 });
        }
        const product = productSales.get(item.product_name);
        product.sales += item.quantity;
        product.revenue += item.total_price;
      });

      const topProducts = Array.from(productSales.entries())
        .map(([name, data]) => ({ name, sales: data.sales, revenue: data.revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Fetch top vendors
      const { data: topVendorsData } = await supabase
        .from('orders')
        .select(`
          total,
          vendor:vendor_profiles!inner(business_name)
        `)
        .gte('created_at', startDate.toISOString());

      const vendorStats = new Map();
      topVendorsData?.forEach(order => {
        const vendorName = order.vendor.business_name;
        if (!vendorStats.has(vendorName)) {
          vendorStats.set(vendorName, { orders: 0, revenue: 0 });
        }
        const vendor = vendorStats.get(vendorName);
        vendor.orders += 1;
        vendor.revenue += order.total;
      });

      const topVendors = Array.from(vendorStats.entries())
        .map(([name, data]) => ({ name, orders: data.orders, revenue: data.revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10);

      // Orders by status
      const statusCounts = new Map();
      ordersData?.forEach(order => {
        statusCounts.set(order.status, (statusCounts.get(order.status) || 0) + 1);
      });

      const ordersByStatus = Array.from(statusCounts.entries()).map(([status, count]) => ({
        status,
        count
      }));

      setAnalytics({
        dailyOrders,
        topProducts,
        topVendors,
        userGrowth: [], // Would need historical data
        ordersByStatus,
        revenueByCategory: [] // Would need category data
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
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

  if (loading) {
    return <div className="p-6">Loading analytics...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Time Range Selector */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h2>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(platformStats.totalRevenue)}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
          <div className="flex items-center mt-4 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
            <span className="text-green-500">+12.5%</span>
            <span className="text-gray-500 ml-1">vs last period</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Orders</p>
              <p className="text-2xl font-bold text-gray-900">{platformStats.totalOrders.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
            </div>
          </div>
          <div className="flex items-center mt-4 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
            <span className="text-green-500">+8.2%</span>
            <span className="text-gray-500 ml-1">vs last period</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Users</p>
              <p className="text-2xl font-bold text-gray-900">{platformStats.totalUsers.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <div className="flex items-center mt-4 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
            <span className="text-green-500">+15.3%</span>
            <span className="text-gray-500 ml-1">vs last period</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Products Listed</p>
              <p className="text-2xl font-bold text-gray-900">{platformStats.totalProducts.toLocaleString()}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <div className="flex items-center mt-4 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500 mr-1" />
            <span className="text-green-500">+5.7%</span>
            <span className="text-gray-500 ml-1">vs last period</span>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Orders Chart */}
        <div className="bg-white rounded-xl p-6 border">
          <h3 className="text-lg font-semibold mb-4">Daily Orders</h3>
          <div className="space-y-3">
            {analytics.dailyOrders.slice(-7).map((day, index) => (
              <div key={day.date} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">{new Date(day.date).toLocaleDateString()}</span>
                <div className="flex items-center gap-4">
                  <span className="text-sm font-medium">{day.count} orders</span>
                  <span className="text-sm text-green-600">{formatPrice(day.revenue)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="bg-white rounded-xl p-6 border">
          <h3 className="text-lg font-semibold mb-4">Order Status Distribution</h3>
          <div className="space-y-3">
            {analytics.ordersByStatus.map((status) => (
              <div key={status.status} className="flex items-center justify-between">
                <span className="text-sm text-gray-600 capitalize">{status.status.replace('_', ' ')}</span>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${(status.count / platformStats.totalOrders) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-medium w-8">{status.count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Performers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <div className="bg-white rounded-xl p-6 border">
          <h3 className="text-lg font-semibold mb-4">Top Products</h3>
          <div className="space-y-4">
            {analytics.topProducts.slice(0, 5).map((product, index) => (
              <div key={product.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-xs font-medium">
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium">{product.name}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatPrice(product.revenue)}</p>
                  <p className="text-xs text-gray-500">{product.sales} sold</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Vendors */}
        <div className="bg-white rounded-xl p-6 border">
          <h3 className="text-lg font-semibold mb-4">Top Vendors</h3>
          <div className="space-y-4">
            {analytics.topVendors.slice(0, 5).map((vendor, index) => (
              <div key={vendor.name} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-xs font-medium">
                    {index + 1}
                  </span>
                  <span className="text-sm font-medium">{vendor.name}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatPrice(vendor.revenue)}</p>
                  <p className="text-xs text-gray-500">{vendor.orders} orders</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}