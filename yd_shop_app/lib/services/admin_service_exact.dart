import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/admin_models.dart';
import '../models/product_model.dart';
import '../utils/logger.dart';

class AdminService {
  static final _supabase = Supabase.instance.client;

  // Get comprehensive analytics - EXACT from web analytics.ts
  static Future<PlatformStats?> getPlatformStats() async {
    try {
      // Direct queries like web project analytics.ts
      final usersResponse = await _supabase.from('users').select('*');
      final vendorsResponse = await _supabase.from('vendor_profiles').select('*').eq('is_verified', true);
      final ridersResponse = await _supabase.from('rider_profiles').select('*').eq('is_verified', true);
      final ordersResponse = await _supabase.from('orders').select('*');
      final paymentsResponse = await _supabase.from('payments').select('*').inFilter('status', ['uploaded', 'pending']);
      final vendorAppsResponse = await _supabase.from('vendor_applications').select('*').eq('status', 'pending');
      final riderAppsResponse = await _supabase.from('rider_applications').select('*').eq('status', 'pending');
      final productsResponse = await _supabase.from('products').select('*').eq('status', 'active');
      final deliveriesResponse = await _supabase.from('orders').select('*').inFilter('status', ['out_for_delivery', 'ready_for_pickup']);
      
      final totalRevenue = (ordersResponse as List).where((o) => o['status'] == 'delivered').fold(0.0, (sum, order) => sum + (order['total'] ?? 0));
      
      return PlatformStats(
        totalUsers: (usersResponse as List).length,
        totalVendors: (vendorsResponse as List).length,
        totalRiders: (ridersResponse as List).length,
        totalOrders: (ordersResponse as List).length,
        totalRevenue: totalRevenue,
        pendingPayments: (paymentsResponse as List).length,
        pendingVendorApps: (vendorAppsResponse as List).length,
        pendingRiderApps: (riderAppsResponse as List).length,
        totalProducts: (productsResponse as List).length,
        activeDeliveries: (deliveriesResponse as List).length,
      );
    } catch (e) {
      Logger.error('Failed to get platform stats: $e');
      return null;
    }
  }

  // User Management - EXACT from web UserService.getAllUsers()
  static Future<List<AdminUser>> getAllUsers() async {
    try {
      final response = await _supabase.rpc('get_all_users_admin');
      return (response as List).map((user) => AdminUser.fromJson(user)).toList();
    } catch (e) {
      Logger.error('Failed to get users: $e');
      return [];
    }
  }

  // EXACT from web UserService.changeUserRole()
  static Future<bool> changeUserRole(String userId, String newRole) async {
    try {
      final response = await _supabase.rpc('admin_change_user_role', {
        'user_id': userId,
        'new_role': newRole,
      });
      return response != null;
    } catch (e) {
      Logger.error('Failed to change user role: $e');
      return false;
    }
  }

  // Application Management - EXACT from web AdminApplicationManagement
  static Future<List<Application>> getVendorApplications() async {
    try {
      final response = await _supabase
          .from('vendor_applications')
          .select('*, location:locations(district, sector)')
          .order('created_at', ascending: false);
      return (response as List).map((app) => Application.fromJson(app)).toList();
    } catch (e) {
      Logger.error('Failed to get vendor applications: $e');
      return [];
    }
  }

  static Future<List<Application>> getRiderApplications() async {
    try {
      final response = await _supabase
          .from('rider_applications')
          .select('*, location:locations(district, sector)')
          .order('created_at', ascending: false);
      return (response as List).map((app) => Application.fromJson(app)).toList();
    } catch (e) {
      Logger.error('Failed to get rider applications: $e');
      return [];
    }
  }

  // EXACT from web admin-functions.sql approve_vendor_application
  static Future<Map<String, dynamic>> approveVendorApplication(String applicationId, String adminId) async {
    try {
      await _supabase.rpc('approve_vendor_application', {
        'application_id': applicationId,
        'admin_id': adminId,
      });
      return {'success': true};
    } catch (e) {
      Logger.error('Failed to approve vendor application: $e');
      return {'success': false, 'error': e.toString()};
    }
  }

  // EXACT from web admin-functions.sql approve_rider_application
  static Future<Map<String, dynamic>> approveRiderApplication(String applicationId, String adminId) async {
    try {
      await _supabase.rpc('approve_rider_application', {
        'application_id': applicationId,
        'admin_id': adminId,
      });
      return {'success': true};
    } catch (e) {
      Logger.error('Failed to approve rider application: $e');
      return {'success': false, 'error': e.toString()};
    }
  }

  // Product Management - EXACT from web AdminProductService
  static Future<List<Product>> getAllProducts() async {
    try {
      final response = await _supabase
          .from('products')
          .select('*, category:categories(id, name), product_images(id, image_url, alt_text, is_primary, sort_order)')
          .order('created_at', ascending: false);
      return (response as List).map((product) => Product.fromJson(product)).toList();
    } catch (e) {
      Logger.error('Failed to get products: $e');
      return [];
    }
  }

  // Payment Verification - EXACT from web AdminPaymentVerification
  static Future<List<PaymentVerification>> getPendingPayments() async {
    try {
      final response = await _supabase
          .from('orders')
          .select('*, payments(*)')
          .order('created_at', ascending: false);
      
      List<PaymentVerification> pendingPayments = [];
      for (var order in response as List) {
        final payments = order['payments'] as List?;
        if (payments != null) {
          for (var payment in payments) {
            if (payment['status'] == 'uploaded') {
              pendingPayments.add(PaymentVerification.fromJson({
                ...payment,
                'order_number': order['order_number'],
                'customer_name': order['customer_name'],
              }));
            }
          }
        }
      }
      return pendingPayments;
    } catch (e) {
      Logger.error('Failed to get pending payments: $e');
      return [];
    }
  }

  // EXACT from web VendorOrderService.verifyPayment()
  static Future<bool> verifyPayment(String paymentId, bool verified, String? reason) async {
    try {
      final updateData = {'status': verified ? 'verified' : 'rejected'};
      if (!verified && reason != null) {
        updateData['rejection_reason'] = reason;
      }
      await _supabase.from('payments').update(updateData).eq('id', paymentId);
      return true;
    } catch (e) {
      Logger.error('Failed to verify payment: $e');
      return false;
    }
  }

  // Review Management - EXACT from web AdminReviewManagement
  static Future<List<ReviewModeration>> getReviews({String filter = 'pending'}) async {
    try {
      var query = _supabase
          .from('reviews')
          .select('*, user:users(full_name, email, avatar_url), product:products(name)')
          .order('created_at', ascending: false);

      if (filter == 'pending') {
        query = query.eq('is_approved', false);
      } else if (filter == 'approved') {
        query = query.eq('is_approved', true);
      } else if (filter == 'featured') {
        query = query.eq('is_featured', true);
      }

      final response = await query;
      return (response as List).map((review) => ReviewModeration.fromJson(review)).toList();
    } catch (e) {
      Logger.error('Failed to get reviews: $e');
      return [];
    }
  }

  static Future<bool> approveReview(String reviewId) async {
    try {
      await _supabase.from('reviews').update({'is_approved': true, 'updated_at': DateTime.now().toIso8601String()}).eq('id', reviewId);
      return true;
    } catch (e) {
      Logger.error('Failed to approve review: $e');
      return false;
    }
  }

  static Future<bool> rejectReview(String reviewId) async {
    try {
      await _supabase.from('reviews').update({'is_approved': false, 'updated_at': DateTime.now().toIso8601String()}).eq('id', reviewId);
      return true;
    } catch (e) {
      Logger.error('Failed to reject review: $e');
      return false;
    }
  }

  static Future<bool> toggleReviewFeatured(String reviewId, bool featured) async {
    try {
      await _supabase.from('reviews').update({'is_featured': featured, 'updated_at': DateTime.now().toIso8601String()}).eq('id', reviewId);
      return true;
    } catch (e) {
      Logger.error('Failed to toggle review featured: $e');
      return false;
    }
  }

  static Future<bool> deleteReview(String reviewId) async {
    try {
      await _supabase.from('reviews').delete().eq('id', reviewId);
      return true;
    } catch (e) {
      Logger.error('Failed to delete review: $e');
      return false;
    }
  }

  // Order Management - EXACT from web VendorOrderService.updateOrderStatus()
  static Future<bool> updateOrderStatus(String orderId, String status, String? notes) async {
    try {
      await _supabase.rpc('update_order_status', {
        'order_id': orderId,
        'new_status': status,
        'notes': notes,
      });
      return true;
    } catch (e) {
      Logger.error('Failed to update order status: $e');
      return false;
    }
  }
}