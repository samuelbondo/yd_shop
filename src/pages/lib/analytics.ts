// Advanced analytics service for business intelligence
import { supabase } from './supabase';
import { errorHandler } from './errorHandler';

export interface AnalyticsData {
  // User Analytics
  totalUsers: number;
  activeUsers: number;
  newUsersToday: number;
  usersByRole: Record<string, number>;
  userGrowthRate: number;

  // Vendor Analytics
  totalVendors: number;
  activeVendors: number;
  topVendorsByRevenue: Array<{
    id: string;
    business_name: string;
    revenue: number;
    orders: number;
  }>;
  vendorPerformance: Array<{
    vendor_id: string;
    business_name: string;
    rating: number;
    total_sales: number;
    conversion_rate: number;
  }>;

  // Product Analytics
  totalProducts: number;
  activeProducts: number;
  topSellingProducts: Array<{
    id: string;
    name: string;
    sales: number;
    revenue: number;
  }>;
  categoryPerformance: Array<{
    category: string;
    products: number;
    sales: number;
    revenue: number;
  }>;

  // Order Analytics
  totalOrders: number;
  ordersToday: number;
  ordersByStatus: Record<string, number>;
  averageOrderValue: number;
  orderGrowthRate: number;
  conversionRate: number;

  // Revenue Analytics
  totalRevenue: number;
  revenueToday: number;
  revenueGrowthRate: number;
  revenueByLocation: Array<{
    location: string;
    revenue: number;
    orders: number;
  }>;
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
    orders: number;
  }>;

  // Delivery Analytics
  totalDeliveries: number;
  activeDeliveries: number;
  deliveryPerformance: {
    onTime: number;
    delayed: number;
    failed: number;
  };
  averageDeliveryTime: number;

  // Geographic Analytics
  ordersByLocation: Array<{
    location: string;
    orders: number;
    revenue: number;
  }>;
  deliveryFeesByLocation: Array<{
    location: string;
    averageFee: number;
    totalOrders: number;
  }>;
}

export class AnalyticsService {
  private static instance: AnalyticsService;

  static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  async getComprehensiveAnalytics(): Promise<AnalyticsData | null> {
    return errorHandler.withErrorHandling(async () => {
      const [
        userAnalytics,
        vendorAnalytics,
        productAnalytics,
        orderAnalytics,
        revenueAnalytics,
        deliveryAnalytics,
        geoAnalytics
      ] = await Promise.all([
        this.getUserAnalytics(),
        this.getVendorAnalytics(),
        this.getProductAnalytics(),
        this.getOrderAnalytics(),
        this.getRevenueAnalytics(),
        this.getDeliveryAnalytics(),
        this.getGeographicAnalytics()
      ]);

      return {
        ...userAnalytics,
        ...vendorAnalytics,
        ...productAnalytics,
        ...orderAnalytics,
        ...revenueAnalytics,
        ...deliveryAnalytics,
        ...geoAnalytics
      };
    }, { operation: 'getComprehensiveAnalytics' });
  }

  private async getUserAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: users } = await supabase.from('users').select('*');
    const today = new Date().toISOString().split('T')[0];
    
    const totalUsers = users?.length || 0;
    const activeUsers = users?.filter(u => u.is_active).length || 0;
    const newUsersToday = users?.filter(u => u.created_at.startsWith(today)).length || 0;
    
    const usersByRole = users?.reduce((acc, user) => {
      acc[user.role] = (acc[user.role] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    // Calculate growth rate (last 30 days vs previous 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    
    const recentUsers = users?.filter(u => u.created_at >= thirtyDaysAgo).length || 0;
    const previousUsers = users?.filter(u => u.created_at >= sixtyDaysAgo && u.created_at < thirtyDaysAgo).length || 0;
    const userGrowthRate = previousUsers > 0 ? ((recentUsers - previousUsers) / previousUsers) * 100 : 0;

    return {
      totalUsers,
      activeUsers,
      newUsersToday,
      usersByRole,
      userGrowthRate
    };
  }

  private async getVendorAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: vendors } = await supabase
      .from('vendor_profiles')
      .select('*, user:users(*)');

    const totalVendors = vendors?.length || 0;
    const activeVendors = vendors?.filter(v => v.is_verified && v.user?.is_active).length || 0;

    // Top vendors by revenue
    const { data: topVendorsData } = await supabase
      .from('orders')
      .select(`
        vendor_id,
        total,
        vendor_profiles!inner(business_name)
      `)
      .eq('status', 'delivered');

    const vendorRevenue = topVendorsData?.reduce((acc, order) => {
      const vendorId = order.vendor_id;
      if (!acc[vendorId]) {
        acc[vendorId] = {
          id: vendorId,
          business_name: order.vendor_profiles.business_name,
          revenue: 0,
          orders: 0
        };
      }
      acc[vendorId].revenue += order.total;
      acc[vendorId].orders += 1;
      return acc;
    }, {} as Record<string, any>) || {};

    const topVendorsByRevenue = Object.values(vendorRevenue)
      .sort((a: any, b: any) => b.revenue - a.revenue)
      .slice(0, 10);

    // Vendor performance metrics
    const vendorPerformance = vendors?.map(vendor => ({
      vendor_id: vendor.id,
      business_name: vendor.business_name,
      rating: vendor.rating,
      total_sales: vendor.total_sales,
      conversion_rate: vendor.total_sales > 0 ? (vendor.total_sales / (vendor.total_sales + 100)) * 100 : 0 // Mock conversion rate
    })) || [];

    return {
      totalVendors,
      activeVendors,
      topVendorsByRevenue,
      vendorPerformance
    };
  }

  private async getProductAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: products } = await supabase.from('products').select('*');
    const totalProducts = products?.length || 0;
    const activeProducts = products?.filter(p => p.status === 'active').length || 0;

    // Top selling products
    const { data: orderItems } = await supabase
      .from('order_items')
      .select(`
        product_id,
        product_name,
        quantity,
        total_price,
        order:orders!inner(status)
      `)
      .eq('order.status', 'delivered');

    const productSales = orderItems?.reduce((acc, item) => {
      if (!acc[item.product_id]) {
        acc[item.product_id] = {
          id: item.product_id,
          name: item.product_name,
          sales: 0,
          revenue: 0
        };
      }
      acc[item.product_id].sales += item.quantity;
      acc[item.product_id].revenue += item.total_price;
      return acc;
    }, {} as Record<string, any>) || {};

    const topSellingProducts = Object.values(productSales)
      .sort((a: any, b: any) => b.sales - a.sales)
      .slice(0, 10);

    // Category performance
    const { data: categoryData } = await supabase
      .from('products')
      .select(`
        category_id,
        categories!inner(name),
        order_items!inner(quantity, total_price, order:orders!inner(status))
      `)
      .eq('order_items.order.status', 'delivered');

    const categoryPerformance = categoryData?.reduce((acc, product) => {
      const categoryName = product.categories.name;
      if (!acc[categoryName]) {
        acc[categoryName] = {
          category: categoryName,
          products: 0,
          sales: 0,
          revenue: 0
        };
      }
      acc[categoryName].products += 1;
      product.order_items.forEach((item: any) => {
        acc[categoryName].sales += item.quantity;
        acc[categoryName].revenue += item.total_price;
      });
      return acc;
    }, {} as Record<string, any>) || {};

    return {
      totalProducts,
      activeProducts,
      topSellingProducts,
      categoryPerformance: Object.values(categoryPerformance)
    };
  }

  private async getOrderAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: orders } = await supabase.from('orders').select('*');
    const today = new Date().toISOString().split('T')[0];

    const totalOrders = orders?.length || 0;
    const ordersToday = orders?.filter(o => o.created_at.startsWith(today)).length || 0;

    const ordersByStatus = orders?.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>) || {};

    const totalRevenue = orders?.reduce((sum, order) => sum + order.total, 0) || 0;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    // Calculate order growth rate
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    
    const recentOrders = orders?.filter(o => o.created_at >= thirtyDaysAgo).length || 0;
    const previousOrders = orders?.filter(o => o.created_at >= sixtyDaysAgo && o.created_at < thirtyDaysAgo).length || 0;
    const orderGrowthRate = previousOrders > 0 ? ((recentOrders - previousOrders) / previousOrders) * 100 : 0;

    // Mock conversion rate calculation
    const conversionRate = 15.5; // This would be calculated from actual visitor data

    return {
      totalOrders,
      ordersToday,
      ordersByStatus,
      averageOrderValue,
      orderGrowthRate,
      conversionRate
    };
  }

  private async getRevenueAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: orders } = await supabase
      .from('orders')
      .select('total, created_at, delivery_location_id, locations(district)')
      .eq('status', 'delivered');

    const today = new Date().toISOString().split('T')[0];
    const totalRevenue = orders?.reduce((sum, order) => sum + order.total, 0) || 0;
    const revenueToday = orders?.filter(o => o.created_at.startsWith(today))
      .reduce((sum, order) => sum + order.total, 0) || 0;

    // Calculate revenue growth rate
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000).toISOString();
    
    const recentRevenue = orders?.filter(o => o.created_at >= thirtyDaysAgo)
      .reduce((sum, order) => sum + order.total, 0) || 0;
    const previousRevenue = orders?.filter(o => o.created_at >= sixtyDaysAgo && o.created_at < thirtyDaysAgo)
      .reduce((sum, order) => sum + order.total, 0) || 0;
    const revenueGrowthRate = previousRevenue > 0 ? ((recentRevenue - previousRevenue) / previousRevenue) * 100 : 0;

    // Revenue by location
    const revenueByLocation = orders?.reduce((acc, order) => {
      const location = order.locations?.district || 'Unknown';
      if (!acc[location]) {
        acc[location] = { location, revenue: 0, orders: 0 };
      }
      acc[location].revenue += order.total;
      acc[location].orders += 1;
      return acc;
    }, {} as Record<string, any>) || {};

    // Monthly revenue (last 12 months)
    const monthlyRevenue = [];
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString();
      
      const monthOrders = orders?.filter(o => o.created_at >= monthStart && o.created_at <= monthEnd) || [];
      const monthRevenue = monthOrders.reduce((sum, order) => sum + order.total, 0);
      
      monthlyRevenue.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        revenue: monthRevenue,
        orders: monthOrders.length
      });
    }

    return {
      totalRevenue,
      revenueToday,
      revenueGrowthRate,
      revenueByLocation: Object.values(revenueByLocation),
      monthlyRevenue
    };
  }

  private async getDeliveryAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: deliveries } = await supabase
      .from('delivery_tracking')
      .select('*');

    const totalDeliveries = deliveries?.length || 0;
    const activeDeliveries = deliveries?.filter(d => ['assigned', 'picked_up', 'in_transit'].includes(d.status)).length || 0;

    const deliveryPerformance = {
      onTime: deliveries?.filter(d => d.status === 'delivered').length || 0,
      delayed: deliveries?.filter(d => d.status === 'failed').length || 0,
      failed: deliveries?.filter(d => d.status === 'failed').length || 0
    };

    // Calculate average delivery time (mock calculation)
    const averageDeliveryTime = 45; // minutes - would be calculated from actual delivery data

    return {
      totalDeliveries,
      activeDeliveries,
      deliveryPerformance,
      averageDeliveryTime
    };
  }

  private async getGeographicAnalytics(): Promise<Partial<AnalyticsData>> {
    const { data: orders } = await supabase
      .from('orders')
      .select(`
        total,
        delivery_fee,
        delivery_location_id,
        locations(district, province)
      `)
      .eq('status', 'delivered');

    // Orders by location
    const ordersByLocation = orders?.reduce((acc, order) => {
      const location = order.locations ? `${order.locations.district}, ${order.locations.province}` : 'Unknown';
      if (!acc[location]) {
        acc[location] = { location, orders: 0, revenue: 0 };
      }
      acc[location].orders += 1;
      acc[location].revenue += order.total;
      return acc;
    }, {} as Record<string, any>) || {};

    // Delivery fees by location
    const deliveryFeesByLocation = orders?.reduce((acc, order) => {
      const location = order.locations ? `${order.locations.district}, ${order.locations.province}` : 'Unknown';
      if (!acc[location]) {
        acc[location] = { location, totalFees: 0, totalOrders: 0, averageFee: 0 };
      }
      acc[location].totalFees += order.delivery_fee;
      acc[location].totalOrders += 1;
      acc[location].averageFee = acc[location].totalFees / acc[location].totalOrders;
      return acc;
    }, {} as Record<string, any>) || {};

    return {
      ordersByLocation: Object.values(ordersByLocation),
      deliveryFeesByLocation: Object.values(deliveryFeesByLocation)
    };
  }

  // Real-time analytics updates
  async subscribeToAnalyticsUpdates(callback: (data: Partial<AnalyticsData>) => void): Promise<void> {
    // Subscribe to orders table changes
    supabase
      .channel('analytics-orders')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'orders'
      }, async () => {
        const orderAnalytics = await this.getOrderAnalytics();
        const revenueAnalytics = await this.getRevenueAnalytics();
        callback({ ...orderAnalytics, ...revenueAnalytics });
      })
      .subscribe();

    // Subscribe to users table changes
    supabase
      .channel('analytics-users')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'users'
      }, async () => {
        const userAnalytics = await this.getUserAnalytics();
        callback(userAnalytics);
      })
      .subscribe();
  }

  // Export analytics data
  async exportAnalyticsData(format: 'json' | 'csv' = 'json'): Promise<string> {
    const data = await this.getComprehensiveAnalytics();
    
    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    } else {
      // Convert to CSV format
      const csvData = this.convertToCSV(data);
      return csvData;
    }
  }

  private convertToCSV(data: any): string {
    // Simple CSV conversion - would be more sophisticated in production
    const headers = Object.keys(data).join(',');
    const values = Object.values(data).map(v => 
      typeof v === 'object' ? JSON.stringify(v) : v
    ).join(',');
    return `${headers}\n${values}`;
  }
}

export const analyticsService = AnalyticsService.getInstance();