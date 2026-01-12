import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/vendor_models.dart';

class VendorDashboardService {
  final _supabase = Supabase.instance.client;

  Future<VendorStats> getVendorStats(String userId) async {
    try {
      // Get vendor profile
      final vendorResponse = await _supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();

      final vendorId = vendorResponse['id'];

      // Get products stats
      final productsResponse = await _supabase
          .from('products')
          .select('*')
          .eq('vendor_id', vendorId);

      final products = productsResponse as List<dynamic>;
      final totalProducts = products.length;
      final pendingApproval = products.where((p) => p['status'] == 'pending').length;

      // Get orders stats
      final ordersResponse = await _supabase
          .from('orders')
          .select('*, order_items!inner(*)')
          .eq('order_items.vendor_id', vendorId);

      final orders = ordersResponse as List<dynamic>;
      final totalOrders = orders.length;
      final pendingOrders = orders.where((o) => 
        ['pending', 'confirmed', 'processing'].contains(o['status'])).length;
      
      final totalRevenue = orders.fold<double>(0.0, (sum, order) => 
        sum + (order['total']?.toDouble() ?? 0.0));

      // Calculate monthly growth (mock for now)
      final monthlyGrowth = 15.5;

      // Get average rating
      final reviewsResponse = await _supabase
          .from('reviews')
          .select('rating')
          .eq('vendor_id', vendorId)
          .eq('is_approved', true);

      final reviews = reviewsResponse as List<dynamic>;
      final averageRating = reviews.isEmpty 
        ? 0.0 
        : reviews.fold<double>(0.0, (sum, r) => sum + (r['rating']?.toDouble() ?? 0.0)) / reviews.length;

      return VendorStats(
        totalProducts: totalProducts,
        totalOrders: totalOrders,
        totalRevenue: totalRevenue,
        pendingOrders: pendingOrders,
        pendingApproval: pendingApproval,
        monthlyGrowth: monthlyGrowth,
        averageRating: averageRating,
      );
    } catch (e) {
      return VendorStats();
    }
  }

  Future<List<VendorProduct>> getVendorProducts(String userId) async {
    try {
      // Get vendor profile
      final vendorResponse = await _supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();

      final vendorId = vendorResponse['id'];

      final response = await _supabase
          .from('products')
          .select('''
            *,
            categories(name),
            reviews(rating)
          ''')
          .eq('vendor_id', vendorId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((product) {
        final reviews = product['reviews'] as List<dynamic>? ?? [];
        final rating = reviews.isEmpty 
          ? 0.0 
          : reviews.fold<double>(0.0, (sum, r) => sum + (r['rating']?.toDouble() ?? 0.0)) / reviews.length;

        return VendorProduct(
          id: product['id'],
          name: product['name'] ?? '',
          price: product['price']?.toDouble() ?? 0.0,
          stock: product['stock'] ?? 0,
          stockQuantity: product['stock'] ?? 0,
          status: product['status'] ?? 'pending',
          imageUrl: product['image_url'],
          rating: rating,
          reviewCount: reviews.length,
        );
      }).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<VendorOrder>> getVendorOrders(String userId) async {
    try {
      // Get vendor profile
      final vendorResponse = await _supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();

      final vendorId = vendorResponse['id'];

      final response = await _supabase
          .from('orders')
          .select('''
            *,
            order_items!inner(*)
          ''')
          .eq('order_items.vendor_id', vendorId)
          .order('created_at', ascending: false)
          .limit(50);

      return (response as List<dynamic>).map((order) => VendorOrder(
        id: order['id'],
        orderNumber: order['order_number'] ?? '',
        status: order['status'] ?? 'pending',
        total: order['total']?.toDouble() ?? 0.0,
        createdAt: DateTime.parse(order['created_at']),
        customerName: order['customer_name'] ?? 'Unknown',
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<CommissionData>> getCommissionData(String userId) async {
    try {
      // Get vendor profile
      final vendorResponse = await _supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();

      final vendorId = vendorResponse['id'];

      final response = await _supabase
          .from('vendor_commissions')
          .select('''
            *,
            orders(order_number)
          ''')
          .eq('vendor_id', vendorId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((commission) => CommissionData(
        id: commission['id'],
        orderNumber: commission['orders']?['order_number'] ?? '',
        amount: commission['amount']?.toDouble() ?? 0.0,
        status: commission['status'] ?? 'pending',
        createdAt: DateTime.parse(commission['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<AnalyticsData>> getAnalyticsData(String userId) async {
    try {
      // Get vendor profile
      final vendorResponse = await _supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', userId)
          .single();

      final vendorId = vendorResponse['id'];

      // Get last 7 days of data
      final now = DateTime.now();
      final sevenDaysAgo = now.subtract(const Duration(days: 7));

      final response = await _supabase
          .from('orders')
          .select('''
            created_at,
            total,
            order_items!inner(vendor_id)
          ''')
          .eq('order_items.vendor_id', vendorId)
          .gte('created_at', sevenDaysAgo.toIso8601String())
          .order('created_at', ascending: true);

      // Group by day
      final Map<String, AnalyticsData> dailyData = {};
      
      for (final order in response as List<dynamic>) {
        final date = DateTime.parse(order['created_at']);
        final dayKey = '${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}';
        
        if (!dailyData.containsKey(dayKey)) {
          dailyData[dayKey] = AnalyticsData(
            date: date,
            revenue: 0.0,
            orders: 0,
          );
        }
        
        dailyData[dayKey] = AnalyticsData(
          date: dailyData[dayKey]!.date,
          revenue: dailyData[dayKey]!.revenue + (order['total']?.toDouble() ?? 0.0),
          orders: dailyData[dayKey]!.orders + 1,
        );
      }

      return dailyData.values.toList()..sort((a, b) => a.date.compareTo(b.date));
    } catch (e) {
      return [];
    }
  }

  Future<bool> updateProductStatus(String productId, String status) async {
    try {
      await _supabase
          .from('products')
          .update({'status': status})
          .eq('id', productId);
      return true;
    } catch (e) {
      return false;
    }
  }

  Future<bool> updateOrderStatus(String orderId, String status) async {
    try {
      await _supabase
          .from('orders')
          .update({'status': status})
          .eq('id', orderId);
      return true;
    } catch (e) {
      return false;
    }
  }
}