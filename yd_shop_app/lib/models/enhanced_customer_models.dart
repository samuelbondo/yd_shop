class CustomerStats {
  final int totalOrders;
  final int pendingOrders;
  final int completedOrders;
  final double totalSpent;
  final int totalReviews;
  final int wishlistItems;

  CustomerStats({
    this.totalOrders = 0,
    this.pendingOrders = 0,
    this.completedOrders = 0,
    this.totalSpent = 0.0,
    this.totalReviews = 0,
    this.wishlistItems = 0,
  });
}

class CustomerOrder {
  final String id;
  final String orderNumber;
  final String status;
  final double total;
  final DateTime createdAt;
  final String? deliveryAddress;
  final String? deliveryPhotoUrl;
  final List<OrderItem> orderItems;
  final String? riderName;
  final String? riderPhone;

  CustomerOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.total,
    required this.createdAt,
    this.deliveryAddress,
    this.deliveryPhotoUrl,
    this.orderItems = const [],
    this.riderName,
    this.riderPhone,
  });
}

class OrderItem {
  final String id;
  final int quantity;
  final double price;
  final String productName;

  OrderItem({
    required this.id,
    required this.quantity,
    required this.price,
    required this.productName,
  });
}

class ReviewableProduct {
  final String productId;
  final String productName;
  final String orderNumber;
  final String orderId;

  ReviewableProduct({
    required this.productId,
    required this.productName,
    required this.orderNumber,
    required this.orderId,
  });
}

class CustomerReview {
  final String id;
  final String productName;
  final String vendorName;
  final int rating;
  final String title;
  final String comment;
  final bool isApproved;
  final DateTime createdAt;

  CustomerReview({
    required this.id,
    required this.productName,
    required this.vendorName,
    required this.rating,
    required this.title,
    required this.comment,
    required this.isApproved,
    required this.createdAt,
  });
}

class CustomerNotification {
  final String id;
  final String title;
  final String message;
  final bool isRead;
  final DateTime createdAt;

  CustomerNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.isRead,
    required this.createdAt,
  });
}