import 'package:supabase_flutter/supabase_flutter.dart';
import 'commission_service.dart';
import 'notification_service.dart';

class OrderManagementService {
  static final OrderManagementService _instance = OrderManagementService._internal();
  factory OrderManagementService() => _instance;
  OrderManagementService._internal();

  final _supabase = Supabase.instance.client;
  final _commissionService = CommissionService();
  final _notificationService = NotificationService();

  // Create new order
  Future<OrderResult> createOrder({
    required String userId,
    required List<OrderItem> items,
    required String deliveryAddress,
    required String paymentMethod,
    String? notes,
  }) async {
    try {
      // Calculate order total
      double orderTotal = 0.0;
      for (final item in items) {
        orderTotal += item.price * item.quantity;
      }

      // Add delivery fee (10% of order total, minimum 1000 RWF)
      final deliveryFee = (orderTotal * 0.10).clamp(1000.0, double.infinity);
      final finalTotal = orderTotal + deliveryFee;

      // Generate order number
      final orderNumber = 'YD${DateTime.now().millisecondsSinceEpoch}';

      // Create order
      final orderResponse = await _supabase
          .from('orders')
          .insert({
            'user_id': userId,
            'order_number': orderNumber,
            'total': finalTotal,
            'subtotal': orderTotal,
            'delivery_fee': deliveryFee,
            'delivery_address': deliveryAddress,
            'payment_method': paymentMethod,
            'notes': notes,
            'status': 'pending',
            'payment_status': 'pending',
            'created_at': DateTime.now().toIso8601String(),
          })
          .select()
          .single();

      final orderId = orderResponse['id'];

      // Create order items
      final orderItemsData = items.map((item) => {
        'order_id': orderId,
        'product_id': item.productId,
        'vendor_id': item.vendorId,
        'product_name': item.productName,
        'quantity': item.quantity,
        'price': item.price,
        'total': item.price * item.quantity,
      }).toList();

      await _supabase.from('order_items').insert(orderItemsData);

      // Update product stock
      for (final item in items) {
        await _supabase.rpc('update_product_stock', params: {
          'product_id': item.productId,
          'quantity_sold': item.quantity,
        });
      }

      // Send notifications to vendors
      final vendorIds = items.map((item) => item.vendorId).toSet();
      for (final vendorId in vendorIds) {
        await _notificationService.sendNotification(
          userId: vendorId,
          title: 'New Order Received!',
          message: 'You have received a new order #$orderNumber. Check your dashboard for details.',
          type: 'order_update',
          data: {
            'order_id': orderId,
            'order_number': orderNumber,
          },
        );
      }

      return OrderResult(
        success: true,
        orderId: orderId,
        orderNumber: orderNumber,
        message: 'Order created successfully',
      );
    } catch (e) {
      return OrderResult(
        success: false,
        message: 'Failed to create order: ${e.toString()}',
      );
    }
  }

  // Update order status
  Future<bool> updateOrderStatus({
    required String orderId,
    required String status,
    String? riderId,
    String? deliveryPhoto,
    String? notes,
  }) async {
    try {
      final updateData = <String, dynamic>{
        'status': status,
        'updated_at': DateTime.now().toIso8601String(),
      };

      if (riderId != null) {
        updateData['rider_id'] = riderId;
      }

      if (deliveryPhoto != null) {
        updateData['delivery_photo_url'] = deliveryPhoto;
      }

      if (notes != null) {
        updateData['admin_notes'] = notes;
      }

      // Special handling for delivered status
      if (status == 'delivered') {
        updateData['delivered_at'] = DateTime.now().toIso8601String();
        
        // Process commissions for vendors
        await _processOrderCommissions(orderId);
      }

      await _supabase
          .from('orders')
          .update(updateData)
          .eq('id', orderId);

      // Send notification to customer
      final order = await _supabase
          .from('orders')
          .select('user_id, order_number')
          .eq('id', orderId)
          .single();

      await _notificationService.sendOrderUpdateNotification(
        userId: order['user_id'],
        orderId: orderId,
        orderNumber: order['order_number'],
        status: status,
      );

      return true;
    } catch (e) {
      return false;
    }
  }

  // Process commissions when order is delivered
  Future<void> _processOrderCommissions(String orderId) async {
    try {
      final orderItems = await _supabase
          .from('order_items')
          .select('*, orders(total)')
          .eq('order_id', orderId);

      // Group items by vendor
      final vendorTotals = <String, double>{};
      for (final item in orderItems as List<dynamic>) {
        final vendorId = item['vendor_id'];
        final itemTotal = (item['quantity'] * item['price']).toDouble();
        vendorTotals[vendorId] = (vendorTotals[vendorId] ?? 0.0) + itemTotal;
      }

      // Calculate and record commission for each vendor
      for (final entry in vendorTotals.entries) {
        final vendorId = entry.key;
        final vendorTotal = entry.value;

        final commission = await _commissionService.calculateCommission(
          orderId: orderId,
          vendorId: vendorId,
          orderTotal: vendorTotal,
        );

        await _commissionService.recordCommission(commission);
      }
    } catch (e) {
      print('Error processing commissions: $e');
    }
  }

  // Assign rider to order
  Future<bool> assignRider({
    required String orderId,
    required String riderId,
  }) async {
    try {
      await _supabase
          .from('orders')
          .update({
            'rider_id': riderId,
            'status': 'out_for_delivery',
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', orderId);

      // Send notification to customer
      final order = await _supabase
          .from('orders')
          .select('user_id, order_number')
          .eq('id', orderId)
          .single();

      await _notificationService.sendOrderUpdateNotification(
        userId: order['user_id'],
        orderId: orderId,
        orderNumber: order['order_number'],
        status: 'out_for_delivery',
      );

      // Send notification to rider
      await _notificationService.sendNotification(
        userId: riderId,
        title: 'New Delivery Assignment',
        message: 'You have been assigned to deliver order #${order['order_number']}.',
        type: 'delivery_assignment',
        data: {
          'order_id': orderId,
          'order_number': order['order_number'],
        },
      );

      return true;
    } catch (e) {
      return false;
    }
  }

  // Get orders for customer
  Future<List<CustomerOrder>> getCustomerOrders(String userId) async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            order_items(
              id,
              product_name,
              quantity,
              price,
              total
            ),
            rider_profiles(
              users(full_name, phone)
            )
          ''')
          .eq('user_id', userId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => CustomerOrder(
        id: data['id'],
        orderNumber: data['order_number'],
        status: data['status'],
        paymentStatus: data['payment_status'],
        total: data['total']?.toDouble() ?? 0.0,
        subtotal: data['subtotal']?.toDouble() ?? 0.0,
        deliveryFee: data['delivery_fee']?.toDouble() ?? 0.0,
        deliveryAddress: data['delivery_address'],
        notes: data['notes'],
        createdAt: DateTime.parse(data['created_at']),
        deliveredAt: data['delivered_at'] != null 
            ? DateTime.parse(data['delivered_at']) 
            : null,
        items: (data['order_items'] as List<dynamic>).map((item) => 
          OrderItemDetail(
            id: item['id'],
            productName: item['product_name'],
            quantity: item['quantity'],
            price: item['price']?.toDouble() ?? 0.0,
            total: item['total']?.toDouble() ?? 0.0,
          )).toList(),
        riderName: data['rider_profiles']?['users']?['full_name'],
        riderPhone: data['rider_profiles']?['users']?['phone'],
        deliveryPhotoUrl: data['delivery_photo_url'],
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Get orders for vendor
  Future<List<VendorOrder>> getVendorOrders(String vendorId) async {
    try {
      final response = await _supabase
          .from('order_items')
          .select('''
            *,
            orders(
              id,
              order_number,
              status,
              total,
              delivery_address,
              created_at,
              users(full_name, phone)
            )
          ''')
          .eq('vendor_id', vendorId)
          .order('created_at', ascending: false);

      // Group by order
      final orderMap = <String, VendorOrder>{};
      for (final item in response as List<dynamic>) {
        final order = item['orders'];
        final orderId = order['id'];
        
        if (!orderMap.containsKey(orderId)) {
          orderMap[orderId] = VendorOrder(
            id: orderId,
            orderNumber: order['order_number'],
            status: order['status'],
            customerName: order['users']?['full_name'] ?? 'Unknown',
            customerPhone: order['users']?['phone'],
            deliveryAddress: order['delivery_address'],
            createdAt: DateTime.parse(order['created_at']),
            items: [],
            total: 0.0,
          );
        }

        orderMap[orderId]!.items.add(OrderItemDetail(
          id: item['id'],
          productName: item['product_name'],
          quantity: item['quantity'],
          price: item['price']?.toDouble() ?? 0.0,
          total: item['total']?.toDouble() ?? 0.0,
        ));

        orderMap[orderId]!.total += item['total']?.toDouble() ?? 0.0;
      }

      return orderMap.values.toList();
    } catch (e) {
      return [];
    }
  }

  // Get orders for rider
  Future<List<RiderOrder>> getRiderOrders(String riderId) async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            users(full_name, phone),
            order_items(
              product_name,
              quantity,
              price
            )
          ''')
          .eq('rider_id', riderId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => RiderOrder(
        id: data['id'],
        orderNumber: data['order_number'],
        status: data['status'],
        customerName: data['users']?['full_name'] ?? 'Unknown',
        customerPhone: data['users']?['phone'],
        deliveryAddress: data['delivery_address'],
        total: data['total']?.toDouble() ?? 0.0,
        deliveryFee: data['delivery_fee']?.toDouble() ?? 0.0,
        createdAt: DateTime.parse(data['created_at']),
        items: (data['order_items'] as List<dynamic>).map((item) => 
          OrderItemDetail(
            id: item['id'] ?? '',
            productName: item['product_name'],
            quantity: item['quantity'],
            price: item['price']?.toDouble() ?? 0.0,
            total: (item['quantity'] * (item['price']?.toDouble() ?? 0.0)),
          )).toList(),
        deliveryPhotoUrl: data['delivery_photo_url'],
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Get all orders for admin
  Future<List<AdminOrder>> getAllOrders() async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            users(full_name, email),
            rider_profiles(
              users(full_name, phone)
            ),
            order_items(
              product_name,
              quantity,
              price,
              vendor_profiles(business_name)
            )
          ''')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => AdminOrder(
        id: data['id'],
        orderNumber: data['order_number'],
        status: data['status'],
        paymentStatus: data['payment_status'],
        customerName: data['users']?['full_name'] ?? 'Unknown',
        customerEmail: data['users']?['email'],
        total: data['total']?.toDouble() ?? 0.0,
        deliveryAddress: data['delivery_address'],
        createdAt: DateTime.parse(data['created_at']),
        riderName: data['rider_profiles']?['users']?['full_name'],
        items: (data['order_items'] as List<dynamic>).map((item) => 
          AdminOrderItem(
            productName: item['product_name'],
            quantity: item['quantity'],
            price: item['price']?.toDouble() ?? 0.0,
            vendorName: item['vendor_profiles']?['business_name'] ?? 'Unknown',
          )).toList(),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Cancel order
  Future<bool> cancelOrder(String orderId, String reason) async {
    try {
      await _supabase
          .from('orders')
          .update({
            'status': 'cancelled',
            'admin_notes': reason,
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', orderId);

      // Restore product stock
      final orderItems = await _supabase
          .from('order_items')
          .select('product_id, quantity')
          .eq('order_id', orderId);

      for (final item in orderItems as List<dynamic>) {
        await _supabase.rpc('restore_product_stock', params: {
          'product_id': item['product_id'],
          'quantity_to_restore': item['quantity'],
        });
      }

      // Send notification to customer
      final order = await _supabase
          .from('orders')
          .select('user_id, order_number')
          .eq('id', orderId)
          .single();

      await _notificationService.sendNotification(
        userId: order['user_id'],
        title: 'Order Cancelled',
        message: 'Your order #${order['order_number']} has been cancelled. Reason: $reason',
        type: 'order_update',
      );

      return true;
    } catch (e) {
      return false;
    }
  }
}

// Order data models
class OrderResult {
  final bool success;
  final String? orderId;
  final String? orderNumber;
  final String message;

  OrderResult({
    required this.success,
    this.orderId,
    this.orderNumber,
    required this.message,
  });
}

class OrderItem {
  final String productId;
  final String vendorId;
  final String productName;
  final int quantity;
  final double price;

  OrderItem({
    required this.productId,
    required this.vendorId,
    required this.productName,
    required this.quantity,
    required this.price,
  });
}

class OrderItemDetail {
  final String id;
  final String productName;
  final int quantity;
  final double price;
  final double total;

  OrderItemDetail({
    required this.id,
    required this.productName,
    required this.quantity,
    required this.price,
    required this.total,
  });
}

class CustomerOrder {
  final String id;
  final String orderNumber;
  final String status;
  final String paymentStatus;
  final double total;
  final double subtotal;
  final double deliveryFee;
  final String deliveryAddress;
  final String? notes;
  final DateTime createdAt;
  final DateTime? deliveredAt;
  final List<OrderItemDetail> items;
  final String? riderName;
  final String? riderPhone;
  final String? deliveryPhotoUrl;

  CustomerOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.paymentStatus,
    required this.total,
    required this.subtotal,
    required this.deliveryFee,
    required this.deliveryAddress,
    this.notes,
    required this.createdAt,
    this.deliveredAt,
    required this.items,
    this.riderName,
    this.riderPhone,
    this.deliveryPhotoUrl,
  });
}

class VendorOrder {
  final String id;
  final String orderNumber;
  final String status;
  final String customerName;
  final String? customerPhone;
  final String deliveryAddress;
  final DateTime createdAt;
  final List<OrderItemDetail> items;
  double total;

  VendorOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.customerName,
    this.customerPhone,
    required this.deliveryAddress,
    required this.createdAt,
    required this.items,
    required this.total,
  });
}

class RiderOrder {
  final String id;
  final String orderNumber;
  final String status;
  final String customerName;
  final String? customerPhone;
  final String deliveryAddress;
  final double total;
  final double deliveryFee;
  final DateTime createdAt;
  final List<OrderItemDetail> items;
  final String? deliveryPhotoUrl;

  RiderOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.customerName,
    this.customerPhone,
    required this.deliveryAddress,
    required this.total,
    required this.deliveryFee,
    required this.createdAt,
    required this.items,
    this.deliveryPhotoUrl,
  });
}

class AdminOrder {
  final String id;
  final String orderNumber;
  final String status;
  final String paymentStatus;
  final String customerName;
  final String? customerEmail;
  final double total;
  final String deliveryAddress;
  final DateTime createdAt;
  final String? riderName;
  final List<AdminOrderItem> items;

  AdminOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.paymentStatus,
    required this.customerName,
    this.customerEmail,
    required this.total,
    required this.deliveryAddress,
    required this.createdAt,
    this.riderName,
    required this.items,
  });
}

class AdminOrderItem {
  final String productName;
  final int quantity;
  final double price;
  final String vendorName;

  AdminOrderItem({
    required this.productName,
    required this.quantity,
    required this.price,
    required this.vendorName,
  });
}