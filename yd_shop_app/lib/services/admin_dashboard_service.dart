import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/admin_models.dart';

class AdminDashboardService {
  final _supabase = Supabase.instance.client;

  Future<AdminStats> getAdminStats() async {
    try {
      // Get counts separately to avoid Future.wait type issues
      final totalUsersResponse = await _supabase.from('users').select('id', const FetchOptions(count: CountOption.exact));
      final totalVendorsResponse = await _supabase.from('users').select('id', const FetchOptions(count: CountOption.exact)).eq('role', 'vendor');
      final totalRidersResponse = await _supabase.from('users').select('id', const FetchOptions(count: CountOption.exact)).eq('role', 'rider');
      final ordersResponse = await _supabase.from('orders').select('*');
      final totalProductsResponse = await _supabase.from('products').select('id', const FetchOptions(count: CountOption.exact));

      final totalUsers = totalUsersResponse.count ?? 0;
      final totalVendors = totalVendorsResponse.count ?? 0;
      final totalRiders = totalRidersResponse.count ?? 0;
      final orders = ordersResponse as List<dynamic>;
      final totalProducts = totalProductsResponse.count ?? 0;

      final totalOrders = orders.length;
      final totalRevenue = orders.fold<double>(0.0, (sum, order) => 
        sum + (order['total']?.toDouble() ?? 0.0));

      return AdminStats(
        totalUsers: totalUsers,
        totalVendors: totalVendors,
        totalRiders: totalRiders,
        totalOrders: totalOrders,
        totalRevenue: totalRevenue,
        totalProducts: totalProducts,
        pendingPayments: 0, // Will be set separately
        pendingVendorApps: 0, // Will be set separately
        pendingRiderApps: 0, // Will be set separately
        activeDeliveries: 0, // Will be set separately
      );
    } catch (e) {
      return AdminStats();
    }
  }

  Future<List<PendingPayment>> getPendingPayments() async {
    try {
      final response = await _supabase
          .from('payments')
          .select('''
            *,
            orders(order_number),
            users(full_name)
          ''')
          .eq('status', 'uploaded')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((payment) => PendingPayment(
        id: payment['id'],
        orderNumber: payment['orders']?['order_number'] ?? '',
        customerName: payment['users']?['full_name'] ?? 'Unknown',
        amount: payment['amount']?.toDouble() ?? 0.0,
        proofImageUrls: payment['proof_image_url']?.split(',') ?? [],
        createdAt: DateTime.parse(payment['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<VendorApplication>> getVendorApplications() async {
    try {
      final response = await _supabase
          .from('vendor_applications')
          .select('''
            *,
            users(full_name, email)
          ''')
          .eq('status', 'pending')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((app) => VendorApplication(
        id: app['id'],
        applicantName: app['users']?['full_name'] ?? 'Unknown',
        applicantEmail: app['users']?['email'] ?? '',
        businessName: app['business_name'] ?? '',
        businessType: app['business_type'] ?? '',
        status: app['status'] ?? 'pending',
        createdAt: DateTime.parse(app['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<RiderApplication>> getRiderApplications() async {
    try {
      final response = await _supabase
          .from('rider_applications')
          .select('''
            *,
            users(full_name, email)
          ''')
          .eq('status', 'pending')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((app) => RiderApplication(
        id: app['id'],
        applicantName: app['users']?['full_name'] ?? 'Unknown',
        applicantEmail: app['users']?['email'] ?? '',
        vehicleType: app['vehicle_type'] ?? '',
        licenseNumber: app['license_number'] ?? '',
        status: app['status'] ?? 'pending',
        createdAt: DateTime.parse(app['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<SystemAlert>> getSystemAlerts() async {
    try {
      final response = await _supabase
          .from('security_events')
          .select('*')
          .inFilter('severity', ['high', 'critical'])
          .order('created_at', ascending: false)
          .limit(10);

      return (response as List<dynamic>).map((alert) => SystemAlert(
        id: alert['id'],
        type: alert['type'] ?? 'unknown',
        severity: alert['severity'] ?? 'low',
        message: alert['details']?.toString() ?? 'No details available',
        createdAt: DateTime.parse(alert['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<bool> verifyPayment(String paymentId, bool approve) async {
    try {
      await _supabase
          .from('payments')
          .update({
            'status': approve ? 'verified' : 'rejected',
            'verified_at': DateTime.now().toIso8601String(),
          })
          .eq('id', paymentId);

      if (approve) {
        // Update order status to confirmed
        final payment = await _supabase
            .from('payments')
            .select('order_id')
            .eq('id', paymentId)
            .single();

        if (payment['order_id'] != null) {
          await _supabase
              .from('orders')
              .update({'status': 'confirmed'})
              .eq('id', payment['order_id']);
        }
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  Future<bool> approveVendorApplication(String applicationId, bool approve) async {
    try {
      final application = await _supabase
          .from('vendor_applications')
          .select('user_id')
          .eq('id', applicationId)
          .single();

      if (approve) {
        // Update application status
        await _supabase
            .from('vendor_applications')
            .update({'status': 'approved'})
            .eq('id', applicationId);

        // Update user role
        await _supabase
            .from('users')
            .update({'role': 'vendor'})
            .eq('id', application['user_id']);

        // Create vendor profile
        await _supabase
            .from('vendor_profiles')
            .insert({
              'user_id': application['user_id'],
              'business_name': 'New Vendor',
              'is_approved': true,
            });
      } else {
        await _supabase
            .from('vendor_applications')
            .update({'status': 'rejected'})
            .eq('id', applicationId);
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  Future<bool> approveRiderApplication(String applicationId, bool approve) async {
    try {
      final application = await _supabase
          .from('rider_applications')
          .select('user_id')
          .eq('id', applicationId)
          .single();

      if (approve) {
        // Update application status
        await _supabase
            .from('rider_applications')
            .update({'status': 'approved'})
            .eq('id', applicationId);

        // Update user role
        await _supabase
            .from('users')
            .update({'role': 'rider'})
            .eq('id', application['user_id']);

        // Create rider profile
        await _supabase
            .from('rider_profiles')
            .insert({
              'user_id': application['user_id'],
              'is_available': true,
            });
      } else {
        await _supabase
            .from('rider_applications')
            .update({'status': 'rejected'})
            .eq('id', applicationId);
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  Future<List<AdminUser>> getAllUsers() async {
    try {
      final response = await _supabase
          .from('users')
          .select('*')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((user) => AdminUser(
        id: user['id'],
        fullName: user['full_name'] ?? 'Unknown',
        email: user['email'] ?? '',
        role: user['role'] ?? 'customer',
        isActive: user['is_active'] ?? true,
        createdAt: DateTime.parse(user['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<bool> updateUserStatus(String userId, bool isActive) async {
    try {
      await _supabase
          .from('users')
          .update({'is_active': isActive})
          .eq('id', userId);
      return true;
    } catch (e) {
      return false;
    }
  }

  Future<bool> updateUserRole(String userId, String role) async {
    try {
      await _supabase
          .from('users')
          .update({'role': role})
          .eq('id', userId);
      return true;
    } catch (e) {
      return false;
    }
  }
}