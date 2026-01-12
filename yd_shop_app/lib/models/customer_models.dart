class CustomerOrder {
  final String id;
  final String orderNumber;
  final String status;
  final double total;
  final double subtotal;
  final double deliveryFee;
  final String vendorName;
  final int itemCount;
  final DateTime createdAt;
  final DateTime updatedAt;
  final String? deliveryAddress;
  final List<OrderItem>? orderItems;
  final RiderInfo? rider;
  final String? deliveryPhotoUrl;

  CustomerOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.total,
    required this.subtotal,
    required this.deliveryFee,
    required this.vendorName,
    required this.itemCount,
    required this.createdAt,
    required this.updatedAt,
    this.deliveryAddress,
    this.orderItems,
    this.rider,
    this.deliveryPhotoUrl,
  });

  factory CustomerOrder.fromJson(Map<String, dynamic> json) {
    final items = json['order_items'] as List? ?? [];
    return CustomerOrder(
      id: json['id'],
      orderNumber: json['order_number'] ?? '',
      status: json['status'] ?? 'pending',
      total: (json['total'] ?? 0.0).toDouble(),
      subtotal: (json['subtotal'] ?? 0.0).toDouble(),
      deliveryFee: (json['delivery_fee'] ?? 0.0).toDouble(),
      vendorName: json['vendor']?['business_name'] ?? 'Unknown Vendor',
      itemCount: items.length,
      createdAt: DateTime.parse(json['created_at']),
      updatedAt: DateTime.parse(json['updated_at']),
      deliveryAddress: json['delivery_address'],
      orderItems: items.map((item) => OrderItem.fromJson(item)).toList(),
      rider: json['rider'] != null ? RiderInfo.fromJson(json['rider']) : null,
    );
  }
}

class OrderItem {
  final String id;
  final String productName;
  final int quantity;
  final double price;
  final String? imageUrl;

  OrderItem({
    required this.id,
    required this.productName,
    required this.quantity,
    required this.price,
    this.imageUrl,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      id: json['id'] ?? '',
      productName: json['products']?['name'] ?? json['product_name'] ?? 'Unknown Product',
      quantity: json['quantity'] ?? 1,
      price: (json['price'] ?? 0.0).toDouble(),
      imageUrl: json['products']?['image_url'],
    );
  }
}

class RiderInfo {
  final String id;
  final UserInfo? user;

  RiderInfo({
    required this.id,
    this.user,
  });

  factory RiderInfo.fromJson(Map<String, dynamic> json) {
    return RiderInfo(
      id: json['id'] ?? '',
      user: json['user'] != null ? UserInfo.fromJson(json['user']) : null,
    );
  }
}

class UserInfo {
  final String id;
  final String? fullName;
  final String? phone;

  UserInfo({
    required this.id,
    this.fullName,
    this.phone,
  });

  factory UserInfo.fromJson(Map<String, dynamic> json) {
    return UserInfo(
      id: json['id'] ?? '',
      fullName: json['full_name'],
      phone: json['phone'],
    );
  }
}

class CustomerStats {
  final int totalOrders;
  final double totalSpent;
  final int completedOrders;
  final int pendingOrders;
  final int totalReviews;

  CustomerStats({
    this.totalOrders = 0,
    this.totalSpent = 0.0,
    this.completedOrders = 0,
    this.pendingOrders = 0,
    this.totalReviews = 0,
  });
}

class CustomerNotification {
  final String id;
  final String title;
  final String message;
  final String type;
  final String? relatedId;
  final bool isRead;
  final DateTime createdAt;

  CustomerNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    this.relatedId,
    required this.isRead,
    required this.createdAt,
  });

  factory CustomerNotification.fromJson(Map<String, dynamic> json) {
    return CustomerNotification(
      id: json['id'],
      title: json['title'] ?? '',
      message: json['message'] ?? '',
      type: json['type'] ?? 'system',
      relatedId: json['related_id'],
      isRead: json['is_read'] ?? false,
      createdAt: DateTime.parse(json['created_at']),
    );
  }

  CustomerNotification copyWith({
    String? id,
    String? title,
    String? message,
    String? type,
    String? relatedId,
    bool? isRead,
    DateTime? createdAt,
  }) {
    return CustomerNotification(
      id: id ?? this.id,
      title: title ?? this.title,
      message: message ?? this.message,
      type: type ?? this.type,
      relatedId: relatedId ?? this.relatedId,
      isRead: isRead ?? this.isRead,
      createdAt: createdAt ?? this.createdAt,
    );
  }
}

class ReviewableProduct {
  final String id;
  final String productId;
  final String productName;
  final String orderNumber;
  final String orderId;

  ReviewableProduct({
    required this.id,
    required this.productId,
    required this.productName,
    required this.orderNumber,
    required this.orderId,
  });

  factory ReviewableProduct.fromJson(Map<String, dynamic> json) {
    return ReviewableProduct(
      id: json['id'] ?? '',
      productId: json['product_id'] ?? '',
      productName: json['products']?['name'] ?? json['product_name'] ?? 'Unknown Product',
      orderNumber: json['orders']?['order_number'] ?? json['order_number'] ?? '',
      orderId: json['order_id'] ?? json['orders']?['id'] ?? '',
    );
  }
}

class CustomerReview {
  final String id;
  final String productName;
  final int rating;
  final String title;
  final String comment;
  final bool isApproved;
  final DateTime createdAt;
  final String vendorName;

  CustomerReview({
    required this.id,
    required this.productName,
    required this.rating,
    required this.title,
    required this.comment,
    required this.isApproved,
    required this.createdAt,
    required this.vendorName,
  });

  factory CustomerReview.fromJson(Map<String, dynamic> json) {
    return CustomerReview(
      id: json['id'] ?? '',
      productName: json['products']?['name'] ?? json['product_name'] ?? 'Unknown Product',
      rating: json['rating'] ?? 5,
      title: json['title'] ?? '',
      comment: json['comment'] ?? '',
      isApproved: json['is_approved'] ?? false,
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
    );
  }
}