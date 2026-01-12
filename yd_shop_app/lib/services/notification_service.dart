import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'dart:async';

class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  final _supabase = Supabase.instance.client;
  final Map<String, StreamSubscription> _subscriptions = {};
  final List<AppNotification> _notifications = [];
  final StreamController<AppNotification> _notificationController = 
      StreamController<AppNotification>.broadcast();

  Stream<AppNotification> get notificationStream => _notificationController.stream;
  List<AppNotification> get notifications => List.unmodifiable(_notifications);
  int get unreadCount => _notifications.where((n) => !n.isRead).length;

  // Subscribe to user notifications
  void subscribeToUserNotifications(String userId) {
    final subscriptionKey = 'user_notifications_$userId';
    
    // Cancel existing subscription
    _subscriptions[subscriptionKey]?.cancel();
    
    // Subscribe to new notifications
    final channel = _supabase
        .channel('user-notifications-$userId')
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
            final notification = AppNotification.fromMap(payload.newRecord);
            _addNotification(notification);
            _showInAppNotification(notification);
          },
        )
        .subscribe();

    // Load existing notifications
    _loadUserNotifications(userId);
  }

  // Load existing notifications for user
  Future<void> _loadUserNotifications(String userId) async {
    try {
      final response = await _supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', ascending: false)
          .limit(50);

      _notifications.clear();
      for (final data in response as List<dynamic>) {
        _notifications.add(AppNotification.fromMap(data));
      }
    } catch (e) {
      print('Error loading notifications: $e');
    }
  }

  // Add notification to local list
  void _addNotification(AppNotification notification) {
    _notifications.insert(0, notification);
    if (_notifications.length > 100) {
      _notifications.removeRange(100, _notifications.length);
    }
    _notificationController.add(notification);
  }

  // Show in-app notification
  void _showInAppNotification(AppNotification notification) {
    // This will be handled by the UI layer
    // The notification stream will be listened to by the app
  }

  // Mark notification as read
  Future<void> markAsRead(String notificationId) async {
    try {
      await _supabase
          .from('notifications')
          .update({'is_read': true})
          .eq('id', notificationId);

      // Update local notification
      final index = _notifications.indexWhere((n) => n.id == notificationId);
      if (index != -1) {
        _notifications[index] = _notifications[index].copyWith(isRead: true);
      }
    } catch (e) {
      print('Error marking notification as read: $e');
    }
  }

  // Mark all notifications as read
  Future<void> markAllAsRead(String userId) async {
    try {
      await _supabase
          .from('notifications')
          .update({'is_read': true})
          .eq('user_id', userId)
          .eq('is_read', false);

      // Update local notifications
      for (int i = 0; i < _notifications.length; i++) {
        if (!_notifications[i].isRead) {
          _notifications[i] = _notifications[i].copyWith(isRead: true);
        }
      }
    } catch (e) {
      print('Error marking all notifications as read: $e');
    }
  }

  // Send notification to user
  Future<void> sendNotification({
    required String userId,
    required String title,
    required String message,
    String type = 'info',
    Map<String, dynamic>? data,
  }) async {
    try {
      await _supabase.from('notifications').insert({
        'user_id': userId,
        'title': title,
        'message': message,
        'type': type,
        'data': data,
        'is_read': false,
      });
    } catch (e) {
      print('Error sending notification: $e');
    }
  }

  // Send order update notification
  Future<void> sendOrderUpdateNotification({
    required String userId,
    required String orderId,
    required String orderNumber,
    required String status,
  }) async {
    final statusMessages = {
      'confirmed': 'Your order has been confirmed and is being processed!',
      'processing': 'Your order is currently being prepared.',
      'out_for_delivery': 'Your order is out for delivery!',
      'delivered': 'Your order has been delivered successfully!',
      'cancelled': 'Your order has been cancelled.',
    };

    final message = statusMessages[status] ?? 'Your order status has been updated.';

    await sendNotification(
      userId: userId,
      title: 'Order Update - #$orderNumber',
      message: message,
      type: 'order_update',
      data: {
        'order_id': orderId,
        'order_number': orderNumber,
        'status': status,
      },
    );
  }

  // Send payment verification notification
  Future<void> sendPaymentVerificationNotification({
    required String userId,
    required String orderNumber,
    required bool isApproved,
  }) async {
    final title = isApproved 
        ? 'Payment Verified' 
        : 'Payment Rejected';
    
    final message = isApproved
        ? 'Your payment for order #$orderNumber has been verified!'
        : 'Your payment for order #$orderNumber was rejected. Please contact support.';

    await sendNotification(
      userId: userId,
      title: title,
      message: message,
      type: 'payment_update',
      data: {
        'order_number': orderNumber,
        'is_approved': isApproved,
      },
    );
  }

  // Send vendor application notification
  Future<void> sendVendorApplicationNotification({
    required String userId,
    required bool isApproved,
  }) async {
    final title = isApproved 
        ? 'Vendor Application Approved!' 
        : 'Vendor Application Update';
    
    final message = isApproved
        ? 'Congratulations! Your vendor application has been approved. You can now start selling on YD Shop.'
        : 'Your vendor application requires additional information. Please check your email for details.';

    await sendNotification(
      userId: userId,
      title: title,
      message: message,
      type: 'application_update',
      data: {
        'application_type': 'vendor',
        'is_approved': isApproved,
      },
    );
  }

  // Send rider application notification
  Future<void> sendRiderApplicationNotification({
    required String userId,
    required bool isApproved,
  }) async {
    final title = isApproved 
        ? 'Rider Application Approved!' 
        : 'Rider Application Update';
    
    final message = isApproved
        ? 'Congratulations! Your rider application has been approved. You can now start delivering orders.'
        : 'Your rider application requires additional information. Please check your email for details.';

    await sendNotification(
      userId: userId,
      title: title,
      message: message,
      type: 'application_update',
      data: {
        'application_type': 'rider',
        'is_approved': isApproved,
      },
    );
  }

  // Send system notification to all users
  Future<void> sendSystemNotification({
    required String title,
    required String message,
  }) async {
    try {
      // Get all user IDs
      final users = await _supabase.from('users').select('id');
      
      final notifications = (users as List<dynamic>).map((user) => {
        'user_id': user['id'],
        'title': title,
        'message': message,
        'type': 'system',
        'is_read': false,
      }).toList();

      await _supabase.from('notifications').insert(notifications);
    } catch (e) {
      print('Error sending system notification: $e');
    }
  }

  // Unsubscribe from notifications
  void unsubscribe(String userId) {
    final subscriptionKey = 'user_notifications_$userId';
    _subscriptions[subscriptionKey]?.cancel();
    _subscriptions.remove(subscriptionKey);
  }

  // Clean up all subscriptions
  void dispose() {
    for (final subscription in _subscriptions.values) {
      subscription.cancel();
    }
    _subscriptions.clear();
    _notificationController.close();
  }
}

class AppNotification {
  final String id;
  final String userId;
  final String title;
  final String message;
  final String type;
  final bool isRead;
  final DateTime createdAt;
  final Map<String, dynamic>? data;

  AppNotification({
    required this.id,
    required this.userId,
    required this.title,
    required this.message,
    required this.type,
    required this.isRead,
    required this.createdAt,
    this.data,
  });

  factory AppNotification.fromMap(Map<String, dynamic> map) {
    return AppNotification(
      id: map['id'],
      userId: map['user_id'],
      title: map['title'] ?? '',
      message: map['message'] ?? '',
      type: map['type'] ?? 'info',
      isRead: map['is_read'] ?? false,
      createdAt: DateTime.parse(map['created_at']),
      data: map['data'],
    );
  }

  AppNotification copyWith({
    String? id,
    String? userId,
    String? title,
    String? message,
    String? type,
    bool? isRead,
    DateTime? createdAt,
    Map<String, dynamic>? data,
  }) {
    return AppNotification(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      title: title ?? this.title,
      message: message ?? this.message,
      type: type ?? this.type,
      isRead: isRead ?? this.isRead,
      createdAt: createdAt ?? this.createdAt,
      data: data ?? this.data,
    );
  }

  IconData get icon {
    switch (type) {
      case 'order_update':
        return Icons.shopping_bag;
      case 'payment_update':
        return Icons.payment;
      case 'application_update':
        return Icons.business;
      case 'system':
        return Icons.info;
      default:
        return Icons.notifications;
    }
  }

  Color get color {
    switch (type) {
      case 'order_update':
        return const Color(0xFF10B981);
      case 'payment_update':
        return const Color(0xFF3B82F6);
      case 'application_update':
        return const Color(0xFF8B5CF6);
      case 'system':
        return const Color(0xFFF59E0B);
      default:
        return const Color(0xFF6B7280);
    }
  }
}

// In-app notification widget
class InAppNotificationWidget extends StatefulWidget {
  final AppNotification notification;
  final VoidCallback? onTap;
  final VoidCallback? onDismiss;

  const InAppNotificationWidget({
    super.key,
    required this.notification,
    this.onTap,
    this.onDismiss,
  });

  @override
  State<InAppNotificationWidget> createState() => _InAppNotificationWidgetState();
}

class _InAppNotificationWidgetState extends State<InAppNotificationWidget>
    with SingleTickerProviderStateMixin {
  late AnimationController _animationController;
  late Animation<Offset> _slideAnimation;
  late Animation<double> _fadeAnimation;

  @override
  void initState() {
    super.initState();
    _animationController = AnimationController(
      duration: const Duration(milliseconds: 300),
      vsync: this,
    );

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, -1),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeOut,
    ));

    _fadeAnimation = Tween<double>(
      begin: 0,
      end: 1,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeOut,
    ));

    _animationController.forward();

    // Auto dismiss after 5 seconds
    Timer(const Duration(seconds: 5), () {
      if (mounted) {
        _dismiss();
      }
    });
  }

  void _dismiss() {
    _animationController.reverse().then((_) {
      widget.onDismiss?.call();
    });
  }

  @override
  void dispose() {
    _animationController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _animationController,
      builder: (context, child) {
        return SlideTransition(
          position: _slideAnimation,
          child: FadeTransition(
            opacity: _fadeAnimation,
            child: Container(
              margin: const EdgeInsets.all(16),
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.1),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: widget.notification.color.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Icon(
                      widget.notification.icon,
                      color: widget.notification.color,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          widget.notification.title,
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF111827),
                            fontSize: 14,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 2),
                        Text(
                          widget.notification.message,
                          style: const TextStyle(
                            color: Color(0xFF6B7280),
                            fontSize: 12,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: _dismiss,
                    icon: const Icon(Icons.close, size: 16),
                    color: const Color(0xFF9CA3AF),
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(minWidth: 24, minHeight: 24),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}