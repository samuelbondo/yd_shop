import 'package:supabase_flutter/supabase_flutter.dart';
import 'dart:async';

class RealtimeService {
  static final RealtimeService _instance = RealtimeService._internal();
  factory RealtimeService() => _instance;
  RealtimeService._internal();

  final _supabase = Supabase.instance.client;
  final Map<String, RealtimeChannel> _channels = {};
  final Map<String, StreamController> _controllers = {};

  // Order updates stream
  Stream<Map<String, dynamic>> get orderUpdates {
    if (!_controllers.containsKey('orders')) {
      _controllers['orders'] = StreamController<Map<String, dynamic>>.broadcast();
      _subscribeToOrders();
    }
    return _controllers['orders']!.stream as Stream<Map<String, dynamic>>;
  }

  // Payment updates stream
  Stream<Map<String, dynamic>> get paymentUpdates {
    if (!_controllers.containsKey('payments')) {
      _controllers['payments'] = StreamController<Map<String, dynamic>>.broadcast();
      _subscribeToPayments();
    }
    return _controllers['payments']!.stream as Stream<Map<String, dynamic>>;
  }

  // Notification updates stream
  Stream<Map<String, dynamic>> get notificationUpdates {
    if (!_controllers.containsKey('notifications')) {
      _controllers['notifications'] = StreamController<Map<String, dynamic>>.broadcast();
      _subscribeToNotifications();
    }
    return _controllers['notifications']!.stream as Stream<Map<String, dynamic>>;
  }

  // Product updates stream
  Stream<Map<String, dynamic>> get productUpdates {
    if (!_controllers.containsKey('products')) {
      _controllers['products'] = StreamController<Map<String, dynamic>>.broadcast();
      _subscribeToProducts();
    }
    return _controllers['products']!.stream as Stream<Map<String, dynamic>>;
  }

  void _subscribeToOrders() {
    final channel = _supabase
        .channel('orders-channel')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'orders',
          callback: (payload) {
            _controllers['orders']?.add({
              'event': payload.eventType.name,
              'data': payload.newRecord,
              'old_data': payload.oldRecord,
            });
          },
        )
        .subscribe();

    _channels['orders'] = channel;
  }

  void _subscribeToPayments() {
    final channel = _supabase
        .channel('payments-channel')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'payments',
          callback: (payload) {
            _controllers['payments']?.add({
              'event': payload.eventType.name,
              'data': payload.newRecord,
              'old_data': payload.oldRecord,
            });
          },
        )
        .subscribe();

    _channels['payments'] = channel;
  }

  void _subscribeToNotifications() {
    final channel = _supabase
        .channel('notifications-channel')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'notifications',
          callback: (payload) {
            _controllers['notifications']?.add({
              'event': payload.eventType.name,
              'data': payload.newRecord,
              'old_data': payload.oldRecord,
            });
          },
        )
        .subscribe();

    _channels['notifications'] = channel;
  }

  void _subscribeToProducts() {
    final channel = _supabase
        .channel('products-channel')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'products',
          callback: (payload) {
            _controllers['products']?.add({
              'event': payload.eventType.name,
              'data': payload.newRecord,
              'old_data': payload.oldRecord,
            });
          },
        )
        .subscribe();

    _channels['products'] = channel;
  }

  // Subscribe to user-specific notifications
  void subscribeToUserNotifications(String userId, Function(Map<String, dynamic>) callback) {
    final channelName = 'user-notifications-$userId';
    
    if (_channels.containsKey(channelName)) {
      _channels[channelName]?.unsubscribe();
    }

    final channel = _supabase
        .channel(channelName)
        .onPostgresChanges(
          event: PostgresChangeEvent.insert,
          schema: 'public',
          table: 'notifications',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'user_id',
            value: userId,
          ),
          callback: (payload) {
            callback({
              'event': 'new_notification',
              'data': payload.newRecord,
            });
          },
        )
        .subscribe();

    _channels[channelName] = channel;
  }

  // Subscribe to vendor-specific order updates
  void subscribeToVendorOrders(String vendorId, Function(Map<String, dynamic>) callback) {
    final channelName = 'vendor-orders-$vendorId';
    
    if (_channels.containsKey(channelName)) {
      _channels[channelName]?.unsubscribe();
    }

    final channel = _supabase
        .channel(channelName)
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'order_items',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'vendor_id',
            value: vendorId,
          ),
          callback: (payload) {
            callback({
              'event': payload.eventType.name,
              'data': payload.newRecord,
              'old_data': payload.oldRecord,
            });
          },
        )
        .subscribe();

    _channels[channelName] = channel;
  }

  // Subscribe to customer-specific order updates
  void subscribeToCustomerOrders(String userId, Function(Map<String, dynamic>) callback) {
    final channelName = 'customer-orders-$userId';
    
    if (_channels.containsKey(channelName)) {
      _channels[channelName]?.unsubscribe();
    }

    final channel = _supabase
        .channel(channelName)
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'orders',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'user_id',
            value: userId,
          ),
          callback: (payload) {
            callback({
              'event': payload.eventType.name,
              'data': payload.newRecord,
              'old_data': payload.oldRecord,
            });
          },
        )
        .subscribe();

    _channels[channelName] = channel;
  }

  // Unsubscribe from specific channel
  void unsubscribe(String channelName) {
    _channels[channelName]?.unsubscribe();
    _channels.remove(channelName);
  }

  // Unsubscribe from user-specific channels
  void unsubscribeFromUser(String userId) {
    final userChannels = _channels.keys.where((key) => key.contains(userId)).toList();
    for (final channelName in userChannels) {
      _channels[channelName]?.unsubscribe();
      _channels.remove(channelName);
    }
  }

  // Clean up all subscriptions
  void dispose() {
    for (final channel in _channels.values) {
      channel.unsubscribe();
    }
    _channels.clear();
    
    for (final controller in _controllers.values) {
      controller.close();
    }
    _controllers.clear();
  }

  // Send real-time notification
  Future<void> sendNotification({
    required String userId,
    required String title,
    required String message,
    String type = 'info',
  }) async {
    try {
      await _supabase.from('notifications').insert({
        'user_id': userId,
        'title': title,
        'message': message,
        'type': type,
        'is_read': false,
      });
    } catch (e) {
      print('Error sending notification: $e');
    }
  }

  // Broadcast system notification to all users
  Future<void> broadcastSystemNotification({
    required String title,
    required String message,
    String type = 'system',
  }) async {
    try {
      // Get all user IDs
      final users = await _supabase.from('users').select('id');
      
      final notifications = (users as List<dynamic>).map((user) => {
        'user_id': user['id'],
        'title': title,
        'message': message,
        'type': type,
        'is_read': false,
      }).toList();

      await _supabase.from('notifications').insert(notifications);
    } catch (e) {
      print('Error broadcasting notification: $e');
    }
  }

  // Update order status with real-time notification
  Future<void> updateOrderStatus({
    required String orderId,
    required String status,
    required String userId,
  }) async {
    try {
      await _supabase
          .from('orders')
          .update({'status': status})
          .eq('id', orderId);

      // Send notification to customer
      final statusMessages = {
        'confirmed': 'Your order has been confirmed!',
        'processing': 'Your order is being processed.',
        'out_for_delivery': 'Your order is out for delivery!',
        'delivered': 'Your order has been delivered successfully!',
        'cancelled': 'Your order has been cancelled.',
      };

      if (statusMessages.containsKey(status)) {
        await sendNotification(
          userId: userId,
          title: 'Order Update',
          message: statusMessages[status]!,
          type: 'order_update',
        );
      }
    } catch (e) {
      print('Error updating order status: $e');
    }
  }
}