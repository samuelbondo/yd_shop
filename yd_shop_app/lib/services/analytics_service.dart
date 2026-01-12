import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:fl_chart/fl_chart.dart';

class AnalyticsService {
  static final AnalyticsService _instance = AnalyticsService._internal();
  factory AnalyticsService() => _instance;
  AnalyticsService._internal();

  final _supabase = Supabase.instance.client;

  // Get comprehensive platform analytics
  Future<PlatformAnalytics> getPlatformAnalytics() async {
    try {
      final results = await Future.wait([
        _getUserAnalytics(),
        _getOrderAnalytics(),
        _getRevenueAnalytics(),
        _getProductAnalytics(),
        _getVendorAnalytics(),
        _getRiderAnalytics(),
      ]);

      return PlatformAnalytics(
        userAnalytics: results[0] as UserAnalytics,
        orderAnalytics: results[1] as OrderAnalytics,
        revenueAnalytics: results[2] as RevenueAnalytics,
        productAnalytics: results[3] as ProductAnalytics,
        vendorAnalytics: results[4] as VendorAnalytics,
        riderAnalytics: results[5] as RiderAnalytics,
      );
    } catch (e) {
      return PlatformAnalytics.empty();
    }
  }

  Future<UserAnalytics> _getUserAnalytics() async {
    try {
      final now = DateTime.now();
      final thirtyDaysAgo = now.subtract(const Duration(days: 30));
      
      final results = await Future.wait([
        _supabase.from('users').select('id').count(),
        _supabase.from('users').select('id').eq('role', 'customer').count(),
        _supabase.from('users').select('id').eq('role', 'vendor').count(),
        _supabase.from('users').select('id').eq('role', 'rider').count(),
        _supabase.from('users').select('created_at').gte('created_at', thirtyDaysAgo.toIso8601String()),
      ]);

      final totalUsers = results[0].count;
      final totalCustomers = results[1].count;
      final totalVendors = results[2].count;
      final totalRiders = results[3].count;
      final newUsers = (results[4].data as List).length;

      // Calculate growth rate
      final previousPeriodUsers = await _supabase
          .from('users')
          .select('id')
          .lt('created_at', thirtyDaysAgo.toIso8601String())
          .gte('created_at', thirtyDaysAgo.subtract(const Duration(days: 30)).toIso8601String())
          .count();

      final growthRate = previousPeriodUsers.count > 0 
          ? ((newUsers - previousPeriodUsers.count) / previousPeriodUsers.count) * 100
          : 0.0;

      return UserAnalytics(
        totalUsers: totalUsers,
        totalCustomers: totalCustomers,
        totalVendors: totalVendors,
        totalRiders: totalRiders,
        newUsersThisMonth: newUsers,
        userGrowthRate: growthRate,
      );
    } catch (e) {
      return UserAnalytics.empty();
    }
  }

  Future<OrderAnalytics> _getOrderAnalytics() async {
    try {
      final now = DateTime.now();
      final thirtyDaysAgo = now.subtract(const Duration(days: 30));

      final results = await Future.wait([
        _supabase.from('orders').select('*'),
        _supabase.from('orders').select('*').gte('created_at', thirtyDaysAgo.toIso8601String()),
      ]);

      final allOrders = results[0].data as List;
      final recentOrders = results[1].data as List;

      final totalOrders = allOrders.length;
      final ordersThisMonth = recentOrders.length;
      
      final pendingOrders = allOrders.where((o) => o['status'] == 'pending').length;
      final completedOrders = allOrders.where((o) => o['status'] == 'delivered').length;
      final cancelledOrders = allOrders.where((o) => o['status'] == 'cancelled').length;

      final averageOrderValue = allOrders.isEmpty 
          ? 0.0 
          : allOrders.fold<double>(0.0, (sum, o) => sum + (o['total']?.toDouble() ?? 0.0)) / allOrders.length;

      // Calculate completion rate
      final completionRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0.0;

      return OrderAnalytics(
        totalOrders: totalOrders,
        ordersThisMonth: ordersThisMonth,
        pendingOrders: pendingOrders,
        completedOrders: completedOrders,
        cancelledOrders: cancelledOrders,
        averageOrderValue: averageOrderValue,
        completionRate: completionRate,
      );
    } catch (e) {
      return OrderAnalytics.empty();
    }
  }

  Future<RevenueAnalytics> _getRevenueAnalytics() async {
    try {
      final now = DateTime.now();
      final thirtyDaysAgo = now.subtract(const Duration(days: 30));

      final results = await Future.wait([
        _supabase.from('orders').select('total, created_at').eq('status', 'delivered'),
        _supabase.from('orders').select('total').eq('status', 'delivered').gte('created_at', thirtyDaysAgo.toIso8601String()),
      ]);

      final allOrders = results[0].data as List;
      final recentOrders = results[1].data as List;

      final totalRevenue = allOrders.fold<double>(0.0, (sum, o) => sum + (o['total']?.toDouble() ?? 0.0));
      final revenueThisMonth = recentOrders.fold<double>(0.0, (sum, o) => sum + (o['total']?.toDouble() ?? 0.0));

      // Calculate daily revenue for the last 30 days
      final dailyRevenue = <DateTime, double>{};
      for (int i = 0; i < 30; i++) {
        final date = now.subtract(Duration(days: i));
        final dayStart = DateTime(date.year, date.month, date.day);
        final dayEnd = dayStart.add(const Duration(days: 1));
        
        final dayOrders = allOrders.where((o) {
          final orderDate = DateTime.parse(o['created_at']);
          return orderDate.isAfter(dayStart) && orderDate.isBefore(dayEnd);
        });
        
        dailyRevenue[dayStart] = dayOrders.fold<double>(0.0, (sum, o) => sum + (o['total']?.toDouble() ?? 0.0));
      }

      return RevenueAnalytics(
        totalRevenue: totalRevenue,
        revenueThisMonth: revenueThisMonth,
        dailyRevenue: dailyRevenue,
      );
    } catch (e) {
      return RevenueAnalytics.empty();
    }
  }

  Future<ProductAnalytics> _getProductAnalytics() async {
    try {
      final results = await Future.wait([
        _supabase.from('products').select('*'),
        _supabase.from('order_items').select('product_id, quantity').order('quantity', ascending: false).limit(10),
      ]);

      final allProducts = results[0].data as List;
      final topSellingItems = results[1].data as List;

      final totalProducts = allProducts.length;
      final activeProducts = allProducts.where((p) => p['status'] == 'active').length;
      final pendingProducts = allProducts.where((p) => p['status'] == 'pending').length;
      final outOfStockProducts = allProducts.where((p) => (p['stock'] ?? 0) == 0).length;

      // Get top selling products
      final topProducts = <TopSellingProduct>[];
      for (final item in topSellingItems) {
        final product = allProducts.firstWhere(
          (p) => p['id'] == item['product_id'],
          orElse: () => null,
        );
        if (product != null) {
          topProducts.add(TopSellingProduct(
            id: product['id'],
            name: product['name'],
            quantitySold: item['quantity'] ?? 0,
            revenue: (item['quantity'] ?? 0) * (product['price']?.toDouble() ?? 0.0),
          ));
        }
      }

      return ProductAnalytics(
        totalProducts: totalProducts,
        activeProducts: activeProducts,
        pendingProducts: pendingProducts,
        outOfStockProducts: outOfStockProducts,
        topSellingProducts: topProducts,
      );
    } catch (e) {
      return ProductAnalytics.empty();
    }
  }

  Future<VendorAnalytics> _getVendorAnalytics() async {
    try {
      final results = await Future.wait([
        _supabase.from('vendor_profiles').select('*'),
        _supabase.from('vendor_applications').select('*').eq('status', 'pending'),
      ]);

      final vendors = results[0].data as List;
      final pendingApplications = results[1].data as List;

      final totalVendors = vendors.length;
      final activeVendors = vendors.where((v) => v['is_approved'] == true).length;
      final pendingVendorApplications = pendingApplications.length;

      return VendorAnalytics(
        totalVendors: totalVendors,
        activeVendors: activeVendors,
        pendingApplications: pendingVendorApplications,
      );
    } catch (e) {
      return VendorAnalytics.empty();
    }
  }

  Future<RiderAnalytics> _getRiderAnalytics() async {
    try {
      final results = await Future.wait([
        _supabase.from('rider_profiles').select('*'),
        _supabase.from('rider_applications').select('*').eq('status', 'pending'),
        _supabase.from('orders').select('*').eq('status', 'out_for_delivery'),
      ]);

      final riders = results[0].data as List;
      final pendingApplications = results[1].data as List;
      final activeDeliveries = results[2].data as List;

      final totalRiders = riders.length;
      final availableRiders = riders.where((r) => r['is_available'] == true).length;
      final pendingRiderApplications = pendingApplications.length;
      final totalActiveDeliveries = activeDeliveries.length;

      return RiderAnalytics(
        totalRiders: totalRiders,
        availableRiders: availableRiders,
        pendingApplications: pendingRiderApplications,
        activeDeliveries: totalActiveDeliveries,
      );
    } catch (e) {
      return RiderAnalytics.empty();
    }
  }

  // Get vendor-specific analytics
  Future<VendorPerformance> getVendorPerformance(String vendorId) async {
    try {
      final results = await Future.wait([
        _supabase.from('products').select('*').eq('vendor_id', vendorId),
        _supabase.from('order_items').select('*, orders(*)').eq('vendor_id', vendorId),
        _supabase.from('reviews').select('rating').eq('vendor_id', vendorId),
      ]);

      final products = results[0].data as List;
      final orderItems = results[1].data as List;
      final reviews = results[2].data as List;

      final totalProducts = products.length;
      final totalOrders = orderItems.length;
      final totalRevenue = orderItems.fold<double>(0.0, (sum, item) => 
          sum + ((item['quantity'] ?? 0) * (item['price']?.toDouble() ?? 0.0)));

      final averageRating = reviews.isEmpty 
          ? 0.0 
          : reviews.fold<double>(0.0, (sum, r) => sum + (r['rating']?.toDouble() ?? 0.0)) / reviews.length;

      // Calculate monthly performance
      final now = DateTime.now();
      final monthlyData = <DateTime, double>{};
      for (int i = 0; i < 12; i++) {
        final month = DateTime(now.year, now.month - i, 1);
        final monthEnd = DateTime(now.year, now.month - i + 1, 1);
        
        final monthOrders = orderItems.where((item) {
          final orderDate = DateTime.parse(item['orders']['created_at']);
          return orderDate.isAfter(month) && orderDate.isBefore(monthEnd);
        });
        
        monthlyData[month] = monthOrders.fold<double>(0.0, (sum, item) => 
            sum + ((item['quantity'] ?? 0) * (item['price']?.toDouble() ?? 0.0)));
      }

      return VendorPerformance(
        vendorId: vendorId,
        totalProducts: totalProducts,
        totalOrders: totalOrders,
        totalRevenue: totalRevenue,
        averageRating: averageRating,
        monthlyRevenue: monthlyData,
      );
    } catch (e) {
      return VendorPerformance.empty(vendorId);
    }
  }

  // Generate chart data for revenue trends
  List<FlSpot> generateRevenueChartData(Map<DateTime, double> dailyRevenue) {
    final sortedEntries = dailyRevenue.entries.toList()
      ..sort((a, b) => a.key.compareTo(b.key));

    return sortedEntries.asMap().entries.map((entry) {
      return FlSpot(entry.key.toDouble(), entry.value.value);
    }).toList();
  }

  // Generate chart data for order trends
  List<BarChartGroupData> generateOrderChartData(List<int> monthlyOrders) {
    return monthlyOrders.asMap().entries.map((entry) {
      return BarChartGroupData(
        x: entry.key,
        barRods: [
          BarChartRodData(
            toY: entry.value.toDouble(),
            color: const Color(0xFF3B82F6),
            width: 20,
            borderRadius: const BorderRadius.vertical(top: Radius.circular(4)),
          ),
        ],
      );
    }).toList();
  }
}

// Analytics data models
class PlatformAnalytics {
  final UserAnalytics userAnalytics;
  final OrderAnalytics orderAnalytics;
  final RevenueAnalytics revenueAnalytics;
  final ProductAnalytics productAnalytics;
  final VendorAnalytics vendorAnalytics;
  final RiderAnalytics riderAnalytics;

  PlatformAnalytics({
    required this.userAnalytics,
    required this.orderAnalytics,
    required this.revenueAnalytics,
    required this.productAnalytics,
    required this.vendorAnalytics,
    required this.riderAnalytics,
  });

  static PlatformAnalytics empty() {
    return PlatformAnalytics(
      userAnalytics: UserAnalytics.empty(),
      orderAnalytics: OrderAnalytics.empty(),
      revenueAnalytics: RevenueAnalytics.empty(),
      productAnalytics: ProductAnalytics.empty(),
      vendorAnalytics: VendorAnalytics.empty(),
      riderAnalytics: RiderAnalytics.empty(),
    );
  }
}

class UserAnalytics {
  final int totalUsers;
  final int totalCustomers;
  final int totalVendors;
  final int totalRiders;
  final int newUsersThisMonth;
  final double userGrowthRate;

  UserAnalytics({
    required this.totalUsers,
    required this.totalCustomers,
    required this.totalVendors,
    required this.totalRiders,
    required this.newUsersThisMonth,
    required this.userGrowthRate,
  });

  static UserAnalytics empty() {
    return UserAnalytics(
      totalUsers: 0,
      totalCustomers: 0,
      totalVendors: 0,
      totalRiders: 0,
      newUsersThisMonth: 0,
      userGrowthRate: 0.0,
    );
  }
}

class OrderAnalytics {
  final int totalOrders;
  final int ordersThisMonth;
  final int pendingOrders;
  final int completedOrders;
  final int cancelledOrders;
  final double averageOrderValue;
  final double completionRate;

  OrderAnalytics({
    required this.totalOrders,
    required this.ordersThisMonth,
    required this.pendingOrders,
    required this.completedOrders,
    required this.cancelledOrders,
    required this.averageOrderValue,
    required this.completionRate,
  });

  static OrderAnalytics empty() {
    return OrderAnalytics(
      totalOrders: 0,
      ordersThisMonth: 0,
      pendingOrders: 0,
      completedOrders: 0,
      cancelledOrders: 0,
      averageOrderValue: 0.0,
      completionRate: 0.0,
    );
  }
}

class RevenueAnalytics {
  final double totalRevenue;
  final double revenueThisMonth;
  final Map<DateTime, double> dailyRevenue;

  RevenueAnalytics({
    required this.totalRevenue,
    required this.revenueThisMonth,
    required this.dailyRevenue,
  });

  static RevenueAnalytics empty() {
    return RevenueAnalytics(
      totalRevenue: 0.0,
      revenueThisMonth: 0.0,
      dailyRevenue: {},
    );
  }
}

class ProductAnalytics {
  final int totalProducts;
  final int activeProducts;
  final int pendingProducts;
  final int outOfStockProducts;
  final List<TopSellingProduct> topSellingProducts;

  ProductAnalytics({
    required this.totalProducts,
    required this.activeProducts,
    required this.pendingProducts,
    required this.outOfStockProducts,
    required this.topSellingProducts,
  });

  static ProductAnalytics empty() {
    return ProductAnalytics(
      totalProducts: 0,
      activeProducts: 0,
      pendingProducts: 0,
      outOfStockProducts: 0,
      topSellingProducts: [],
    );
  }
}

class VendorAnalytics {
  final int totalVendors;
  final int activeVendors;
  final int pendingApplications;

  VendorAnalytics({
    required this.totalVendors,
    required this.activeVendors,
    required this.pendingApplications,
  });

  static VendorAnalytics empty() {
    return VendorAnalytics(
      totalVendors: 0,
      activeVendors: 0,
      pendingApplications: 0,
    );
  }
}

class RiderAnalytics {
  final int totalRiders;
  final int availableRiders;
  final int pendingApplications;
  final int activeDeliveries;

  RiderAnalytics({
    required this.totalRiders,
    required this.availableRiders,
    required this.pendingApplications,
    required this.activeDeliveries,
  });

  static RiderAnalytics empty() {
    return RiderAnalytics(
      totalRiders: 0,
      availableRiders: 0,
      pendingApplications: 0,
      activeDeliveries: 0,
    );
  }
}

class TopSellingProduct {
  final String id;
  final String name;
  final int quantitySold;
  final double revenue;

  TopSellingProduct({
    required this.id,
    required this.name,
    required this.quantitySold,
    required this.revenue,
  });
}

class VendorPerformance {
  final String vendorId;
  final int totalProducts;
  final int totalOrders;
  final double totalRevenue;
  final double averageRating;
  final Map<DateTime, double> monthlyRevenue;

  VendorPerformance({
    required this.vendorId,
    required this.totalProducts,
    required this.totalOrders,
    required this.totalRevenue,
    required this.averageRating,
    required this.monthlyRevenue,
  });

  static VendorPerformance empty(String vendorId) {
    return VendorPerformance(
      vendorId: vendorId,
      totalProducts: 0,
      totalOrders: 0,
      totalRevenue: 0.0,
      averageRating: 0.0,
      monthlyRevenue: {},
    );
  }
}