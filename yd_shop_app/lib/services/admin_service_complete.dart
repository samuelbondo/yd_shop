import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/admin_models_complete.dart';

class AdminServiceComplete {
  final SupabaseClient _supabase = Supabase.instance.client;

  // Get comprehensive analytics - mirrors web AdminDashboard.tsx
  Future<AdminStats> getComprehensiveAnalytics() async {
    try {
      // Get all users
      final usersResponse = await _supabase.from('users').select('*');
      final users = usersResponse as List;

      // Get vendors
      final vendorsResponse = await _supabase
          .from('users')
          .select('*')
          .eq('role', 'vendor');
      final vendors = vendorsResponse as List;

      // Get riders
      final ridersResponse = await _supabase
          .from('users')
          .select('*')
          .eq('role', 'rider');
      final riders = ridersResponse as List;

      // Get orders
      final ordersResponse = await _supabase.from('orders').select('*');
      final orders = ordersResponse as List;

      // Get pending payments
      final paymentsResponse = await _supabase
          .from('payments')
          .select('*')
          .inFilter('status', ['uploaded', 'pending']);
      final payments = paymentsResponse as List;

      // Get pending vendor applications
      final vendorAppsResponse = await _supabase
          .from('vendor_applications')
          .select('*')
          .eq('status', 'pending');
      final vendorApps = vendorAppsResponse as List;

      // Get pending rider applications
      final riderAppsResponse = await _supabase
          .from('rider_applications')
          .select('*')
          .eq('status', 'pending');
      final riderApps = riderAppsResponse as List;

      // Get active deliveries
      final deliveriesResponse = await _supabase
          .from('orders')
          .select('*')
          .inFilter('status', ['out_for_delivery', 'ready_for_pickup']);
      final deliveries = deliveriesResponse as List;

      // Get product stats
      final productsResponse = await _supabase.from('products').select('*');
      final products = productsResponse as List;

      // Calculate total revenue
      double totalRevenue = 0;
      for (var order in orders) {
        totalRevenue += (order['total'] ?? 0).toDouble();
      }

      return AdminStats(
        totalUsers: users.length,
        totalVendors: vendors.length,
        totalRiders: riders.length,
        totalOrders: orders.length,
        totalRevenue: totalRevenue,
        pendingPayments: payments.length,
        pendingVendorApps: vendorApps.length,
        pendingRiderApps: riderApps.length,
        totalProducts: products.length,
        activeDeliveries: deliveries.length,
      );
    } catch (e) {
      throw Exception('Failed to fetch analytics: $e');
    }
  }

  // Get security alerts
  Future<List<SecurityAlert>> getSecurityAlerts() async {
    try {
      final response = await _supabase
          .from('security_events')
          .select('*')
          .inFilter('severity', ['high', 'critical'])
          .order('created_at', ascending: false)
          .limit(10);

      return (response as List)
          .map((alert) => SecurityAlert.fromJson(alert))
          .toList();
    } catch (e) {
      return [];
    }
  }

  // Check system health
  Future<SystemHealth> checkSystemHealth() async {
    try {
      String databaseStatus = 'healthy';
      String storageStatus = 'healthy';
      String apiStatus = 'healthy';

      // Test database
      try {
        await _supabase.from('users').select('id').limit(1);
      } catch (e) {
        databaseStatus = 'error';
      }

      // Test storage
      try {
        await _supabase.storage.from('product-images').list(limit: 1);
      } catch (e) {
        storageStatus = 'error';
      }

      return SystemHealth(
        database: databaseStatus,
        storage: storageStatus,
        api: apiStatus,
        lastCheck: DateTime.now(),
      );
    } catch (e) {
      return SystemHealth(
        database: 'error',
        storage: 'error',
        api: 'error',
        lastCheck: DateTime.now(),
      );
    }
  }

  // Get recent notifications
  Future<List<NotificationItem>> getRecentNotifications() async {
    try {
      final user = _supabase.auth.currentUser;
      if (user == null) return [];

      final response = await _supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', ascending: false)
          .limit(10);

      return (response as List)
          .map((notification) => NotificationItem.fromJson(notification))
          .toList();
    } catch (e) {
      return [];
    }
  }

  // Application Management - mirrors AdminApplicationManagement.tsx
  Future<List<Application>> getApplications(String type) async {
    try {
      final tableName = type == 'vendor' ? 'vendor_applications' : 'rider_applications';
      
      final response = await _supabase
          .from(tableName)
          .select('''
            *,
            location:locations(district, sector)
          ''')
          .order('created_at', ascending: false);

      return (response as List)
          .map((app) => Application.fromJson(app))
          .toList();
    } catch (e) {
      throw Exception('Failed to fetch applications: $e');
    }
  }

  // Approve application
  Future<Map<String, dynamic>> approveApplication(String applicationId, String type, String? adminNotes) async {
    try {
      final functionName = type == 'vendor' ? 'approve_vendor_application' : 'approve_rider_application';
      
      final response = await _supabase.rpc(functionName, params: {
        'application_id': applicationId,
        'admin_notes': adminNotes,
      });

      return response as Map<String, dynamic>;
    } catch (e) {
      throw Exception('Failed to approve application: $e');
    }
  }

  // Reject application
  Future<Map<String, dynamic>> rejectApplication(String applicationId, String type, String adminNotes) async {
    try {
      final response = await _supabase.rpc('reject_application', params: {
        'application_id': applicationId,
        'application_type': type,
        'admin_notes': adminNotes,
      });

      return response as Map<String, dynamic>;
    } catch (e) {
      throw Exception('Failed to reject application: $e');
    }
  }

  // Payment Verification - mirrors AdminPaymentVerification.tsx
  Future<List<Order>> getOrdersWithPendingPayments() async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            payments(*)
          ''')
          .order('created_at', ascending: false);

      final orders = (response as List)
          .map((order) => Order.fromJson(order))
          .where((order) => order.payments.any((p) => p.status == 'uploaded'))
          .toList();

      return orders;
    } catch (e) {
      throw Exception('Failed to fetch orders with pending payments: $e');
    }
  }

  // Verify payment
  Future<bool> verifyPayment(String paymentId, bool verified, String? reason) async {
    try {
      final response = await _supabase.rpc('verify_payment', params: {
        'payment_id': paymentId,
        'verified': verified,
        'reason': reason,
      });

      return response['success'] ?? false;
    } catch (e) {
      throw Exception('Failed to verify payment: $e');
    }
  }

  // Review Management - mirrors AdminReviewManagement.tsx
  Future<List<Testimonial>> getTestimonials({
    String filter = 'all',
    String searchQuery = '',
  }) async {
    try {
      var query = _supabase
          .from('reviews')
          .select('''
            *,
            user:users (
              full_name,
              email,
              avatar_url
            ),
            product:products (
              name
            )
          ''')
          .order('created_at', ascending: false);

      // Apply filters
      if (filter == 'pending') {
        query = query.eq('is_approved', false);
      } else if (filter == 'approved') {
        query = query.eq('is_approved', true);
      } else if (filter == 'featured') {
        query = query.eq('is_featured', true);
      }

      // Apply search
      if (searchQuery.isNotEmpty) {
        query = query.or('comment.ilike.%$searchQuery%,title.ilike.%$searchQuery%');
      }

      final response = await query;

      return (response as List)
          .map((testimonial) => Testimonial.fromJson(testimonial))
          .toList();
    } catch (e) {
      throw Exception('Failed to fetch testimonials: $e');
    }
  }

  // Get review stats
  Future<ReviewStats> getReviewStats() async {
    try {
      final response = await _supabase
          .from('reviews')
          .select('is_approved, is_featured, is_verified_purchase');

      final reviews = response as List;

      return ReviewStats(
        total: reviews.length,
        pending: reviews.where((r) => !r['is_approved']).length,
        approved: reviews.where((r) => r['is_approved']).length,
        featured: reviews.where((r) => r['is_featured']).length,
        verified: reviews.where((r) => r['is_verified_purchase']).length,
      );
    } catch (e) {
      return ReviewStats(total: 0, pending: 0, approved: 0, featured: 0, verified: 0);
    }
  }

  // Approve testimonial
  Future<void> approveTestimonial(String id) async {
    try {
      await _supabase
          .from('reviews')
          .update({
            'is_approved': true,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', id);
    } catch (e) {
      throw Exception('Failed to approve testimonial: $e');
    }
  }

  // Reject testimonial
  Future<void> rejectTestimonial(String id) async {
    try {
      await _supabase
          .from('reviews')
          .update({
            'is_approved': false,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', id);
    } catch (e) {
      throw Exception('Failed to reject testimonial: $e');
    }
  }

  // Toggle featured status
  Future<void> toggleFeaturedTestimonial(String id, bool currentFeatured) async {
    try {
      await _supabase
          .from('reviews')
          .update({
            'is_featured': !currentFeatured,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', id);
    } catch (e) {
      throw Exception('Failed to toggle featured status: $e');
    }
  }

  // Delete testimonial
  Future<void> deleteTestimonial(String id) async {
    try {
      await _supabase.from('reviews').delete().eq('id', id);
    } catch (e) {
      throw Exception('Failed to delete testimonial: $e');
    }
  }

  // User Management
  Future<List<User>> getAllUsers() async {
    try {
      final response = await _supabase
          .from('users')
          .select('*')
          .order('created_at', ascending: false);

      return (response as List)
          .map((user) => User.fromJson(user))
          .toList();
    } catch (e) {
      throw Exception('Failed to fetch users: $e');
    }
  }

  // Product Management
  Future<List<Product>> getAllProducts() async {
    try {
      final response = await _supabase
          .from('products')
          .select('*')
          .order('created_at', ascending: false);

      return (response as List)
          .map((product) => Product.fromJson(product))
          .toList();
    } catch (e) {
      throw Exception('Failed to fetch products: $e');
    }
  }

  // Order Management
  Future<List<Order>> getAllOrders() async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            payments(*)
          ''')
          .order('created_at', ascending: false);

      return (response as List)
          .map((order) => Order.fromJson(order))
          .toList();
    } catch (e) {
      throw Exception('Failed to fetch orders: $e');
    }
  }

  // Send system notification
  Future<void> sendSystemNotification(String title, String message) async {
    try {
      await _supabase.rpc('send_system_notification', params: {
        'notification_title': title,
        'notification_message': message,
      });
    } catch (e) {
      throw Exception('Failed to send system notification: $e');
    }
  }

  // Export analytics
  Future<Map<String, dynamic>> exportAnalytics() async {
    try {
      final stats = await getComprehensiveAnalytics();
      return {
        'totalUsers': stats.totalUsers,
        'totalVendors': stats.totalVendors,
        'totalRiders': stats.totalRiders,
        'totalOrders': stats.totalOrders,
        'totalRevenue': stats.totalRevenue,
        'pendingPayments': stats.pendingPayments,
        'pendingVendorApps': stats.pendingVendorApps,
        'pendingRiderApps': stats.pendingRiderApps,
        'totalProducts': stats.totalProducts,
        'activeDeliveries': stats.activeDeliveries,
        'exportedAt': DateTime.now().toIso8601String(),
      };
    } catch (e) {
      throw Exception('Failed to export analytics: $e');
    }
  }
}