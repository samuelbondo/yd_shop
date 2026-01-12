import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/admin_models.dart';
import '../models/product_model.dart';

class AdminService {
  static final _supabase = Supabase.instance.client;

  // EXACT from web AdminDashboard.tsx fetchComprehensiveAnalytics()
  static Future<PlatformStats?> getPlatformStats() async {
    try {
      final usersData = await _supabase.from('users').select('*').eq('role', 'vendor');
      final ridersData = await _supabase.from('users').select('*').eq('role', 'rider');
      final ordersData = await _supabase.from('orders').select('*');
      final paymentsData = await _supabase.from('payments').select('*').inFilter('status', ['uploaded', 'pending']);
      final vendorAppsData = await _supabase.from('vendor_applications').select('*').eq('status', 'pending');
      final riderAppsData = await _supabase.from('rider_applications').select('*').eq('status', 'pending');
      final deliveriesData = await _supabase.from('orders').select('*').inFilter('status', ['out_for_delivery', 'ready_for_pickup']);
      
      final allUsersData = await _supabase.rpc('get_all_users_admin');
      final productStats = await getProductStats();
      
      final totalRevenue = (ordersData as List).fold(0.0, (sum, order) => sum + (order['total'] ?? 0));
      
      return PlatformStats(
        totalUsers: (allUsersData as List).length,
        totalVendors: (usersData as List).length,
        totalRiders: (ridersData as List).length,
        totalOrders: (ordersData as List).length,
        totalRevenue: totalRevenue,
        pendingPayments: (paymentsData as List).length,
        pendingVendorApps: (vendorAppsData as List).length,
        pendingRiderApps: (riderAppsData as List).length,
        totalProducts: productStats['total'],
        activeDeliveries: (deliveriesData as List).length,
      );
    } catch (e) {
      return null;
    }
  }

  // EXACT from web UserService.getAllUsers()
  static Future<List<AdminUser>> getAllUsers() async {
    try {
      final response = await _supabase.rpc('get_all_users_admin');
      return (response as List).map((user) => AdminUser.fromJson(user)).toList();
    } catch (e) {
      return [];
    }
  }

  // EXACT from web UserService.changeUserRole()
  static Future<bool> changeUserRole(String userId, String newRole) async {
    try {
      await _supabase.rpc('admin_change_user_role', {
        'user_id': userId,
        'new_role': newRole,
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  // EXACT from web AdminDashboard.tsx vendor_applications query
  static Future<List<Application>> getVendorApplications() async {
    try {
      final response = await _supabase
          .from('vendor_applications')
          .select('*, location:locations(district, sector)')
          .order('created_at', ascending: false);
      return (response as List).map((app) => Application.fromJson(app)).toList();
    } catch (e) {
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
      return [];
    }
  }

  // EXACT from web AdminProductService.getAllProductsForAdmin()
  static Future<List<Product>> getAllProducts() async {
    try {
      final response = await _supabase
          .from('products')
          .select('*, category:categories(id, name), product_images(id, image_url, alt_text, is_primary, sort_order)')
          .order('created_at', ascending: false);
      return (response as List).map((product) => Product.fromJson(product)).toList();
    } catch (e) {
      return [];
    }
  }

  // EXACT from web AdminProductService.getProductStats()
  static Future<Map<String, int>> getProductStats() async {
    try {
      final response = await _supabase.from('products').select('status, is_approved, vendor_id');
      final products = response as List;
      
      return {
        'total': products.length,
        'active': products.where((p) => p['status'] == 'active').length,
        'draft': products.where((p) => p['status'] == 'draft').length,
        'pending_approval': products.where((p) => !p['is_approved']).length,
        'vendor_products': products.where((p) => p['vendor_id'] != null).length,
        'platform_products': products.where((p) => p['vendor_id'] == null).length,
      };
    } catch (e) {
      return {'total': 0, 'active': 0, 'draft': 0, 'pending_approval': 0, 'vendor_products': 0, 'platform_products': 0};
    }
  }

  // EXACT from web AdminPaymentVerification.tsx loadOrders()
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
      return false;
    }
  }

  // EXACT from web AdminReviewManagement.tsx loadTestimonials()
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
      return [];
    }
  }

  static Future<bool> approveReview(String reviewId) async {
    try {
      await _supabase.from('reviews').update({'is_approved': true, 'updated_at': DateTime.now().toIso8601String()}).eq('id', reviewId);
      return true;
    } catch (e) {
      return false;
    }
  }

  static Future<bool> rejectReview(String reviewId) async {
    try {
      await _supabase.from('reviews').update({'is_approved': false, 'updated_at': DateTime.now().toIso8601String()}).eq('id', reviewId);
      return true;
    } catch (e) {
      return false;
    }
  }

  static Future<bool> toggleReviewFeatured(String reviewId, bool featured) async {
    try {
      await _supabase.from('reviews').update({'is_featured': featured, 'updated_at': DateTime.now().toIso8601String()}).eq('id', reviewId);
      return true;
    } catch (e) {
      return false;
    }
  }

  static Future<bool> deleteReview(String reviewId) async {
    try {
      await _supabase.from('reviews').delete().eq('id', reviewId);
      return true;
    } catch (e) {
      return false;
    }
  }
}