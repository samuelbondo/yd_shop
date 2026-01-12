import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/customer_models.dart';

class CustomerDashboardService {
  final _supabase = Supabase.instance.client;

  Future<CustomerStats> getCustomerStats(String userId) async {
    try {
      // Get orders data
      final ordersResponse = await _supabase
          .from('orders')
          .select('*')
          .eq('user_id', userId);

      final orders = ordersResponse as List<dynamic>;
      
      final totalOrders = orders.length;
      final pendingOrders = orders.where((o) => 
        ['pending', 'processing', 'shipped'].contains(o['status'])).length;
      final completedOrders = orders.where((o) => o['status'] == 'delivered').length;
      final totalSpent = orders.fold<double>(0.0, (sum, order) => 
        sum + (order['total']?.toDouble() ?? 0.0));

      // Get reviews count
      final reviewsResponse = await _supabase
          .from('reviews')
          .select('id')
          .eq('user_id', userId);

      final totalReviews = (reviewsResponse as List<dynamic>).length;

      return CustomerStats(
        totalOrders: totalOrders,
        pendingOrders: pendingOrders,
        completedOrders: completedOrders,
        totalSpent: totalSpent,
        totalReviews: totalReviews,
      );
    } catch (e) {
      return CustomerStats();
    }
  }

  Future<List<CustomerOrder>> getRecentOrders(String userId) async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            order_items(
              id,
              quantity,
              price,
              product_name
            ),
            rider:rider_profiles(
              user:users(full_name, phone)
            )
          ''')
          .eq('user_id', userId)
          .order('created_at', ascending: false)
          .limit(20);

      return (response as List<dynamic>).map((order) => CustomerOrder(
        id: order['id'],
        orderNumber: order['order_number'] ?? '',
        status: order['status'] ?? 'pending',
        total: order['total']?.toDouble() ?? 0.0,
        subtotal: (order['total']?.toDouble() ?? 0.0) - (order['delivery_fee']?.toDouble() ?? 0.0),
        deliveryFee: order['delivery_fee']?.toDouble() ?? 0.0,
        vendorName: 'Vendor', // TODO: Get actual vendor name
        itemCount: (order['order_items'] as List<dynamic>?)?.length ?? 0,
        createdAt: DateTime.parse(order['created_at']),
        updatedAt: DateTime.parse(order['updated_at'] ?? order['created_at']),
        deliveryAddress: order['delivery_address'],
        deliveryPhotoUrl: order['delivery_photo_url'],
        orderItems: (order['order_items'] as List<dynamic>?)?.map((item) => 
          OrderItem(
            id: item['id'],
            quantity: item['quantity'] ?? 1,
            price: item['price']?.toDouble() ?? 0.0,
            productName: item['product_name'] ?? '',
          )).toList(),
        rider: order['rider'] != null ? RiderInfo(
          id: order['rider']['id'] ?? '',
          user: order['rider']['user'] != null ? UserInfo(
            id: order['rider']['user']['id'] ?? '',
            fullName: order['rider']['user']['full_name'],
            phone: order['rider']['user']['phone'],
          ) : null,
        ) : null,
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<ReviewableProduct>> getReviewableProducts(String userId) async {
    try {
      final response = await _supabase.rpc('get_reviewable_products', 
        params: {'user_id_param': userId});

      return (response as List<dynamic>).map((item) => ReviewableProduct(
        id: item['id'] ?? '',
        productId: item['product_id'],
        productName: item['product_name'] ?? '',
        orderNumber: item['order_number'] ?? '',
        orderId: item['order_id'],
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<CustomerReview>> getCustomerReviews(String userId) async {
    try {
      final response = await _supabase
          .from('reviews')
          .select('''
            *,
            products(name),
            vendor_profiles(business_name)
          ''')
          .eq('user_id', userId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((review) => CustomerReview(
        id: review['id'],
        productName: review['products']?['name'] ?? '',
        vendorName: review['vendor_profiles']?['business_name'] ?? '',
        rating: review['rating'] ?? 5,
        title: review['title'] ?? '',
        comment: review['comment'] ?? '',
        isApproved: review['is_approved'] ?? false,
        createdAt: DateTime.parse(review['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<List<CustomerNotification>> getNotifications(String userId) async {
    try {
      final response = await _supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', ascending: false)
          .limit(50);

      return (response as List<dynamic>).map((notification) => CustomerNotification(
        id: notification['id'],
        title: notification['title'] ?? '',
        message: notification['message'] ?? '',
        type: notification['type'] ?? 'system',
        isRead: notification['is_read'] ?? false,
        createdAt: DateTime.parse(notification['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  Future<bool> submitReview({
    required String userId,
    required String productId,
    required String orderId,
    required int rating,
    required String title,
    required String comment,
  }) async {
    try {
      await _supabase.from('reviews').insert({
        'user_id': userId,
        'product_id': productId,
        'order_id': orderId,
        'rating': rating,
        'title': title,
        'comment': comment,
        'is_approved': false,
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  Future<void> markNotificationAsRead(String notificationId) async {
    try {
      await _supabase
          .from('notifications')
          .update({'is_read': true})
          .eq('id', notificationId);
    } catch (e) {
      // Handle error silently
    }
  }

  Future<void> markAllNotificationsAsRead(String userId) async {
    try {
      await _supabase
          .from('notifications')
          .update({'is_read': true})
          .eq('user_id', userId)
          .eq('is_read', false);
    } catch (e) {
      // Handle error silently
    }
  }
}