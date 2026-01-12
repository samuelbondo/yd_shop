class VendorStats {
  final int totalProducts;
  final int totalOrders;
  final double totalRevenue;
  final int pendingOrders;
  final int pendingApproval;
  final double monthlyGrowth;
  final double averageRating;

  VendorStats({
    this.totalProducts = 0,
    this.totalOrders = 0,
    this.totalRevenue = 0.0,
    this.pendingOrders = 0,
    this.pendingApproval = 0,
    this.monthlyGrowth = 0.0,
    this.averageRating = 0.0,
  });
}

class VendorProduct {
  final String id;
  final String name;
  final double price;
  final int stock;
  final String status;
  final String? imageUrl;
  final double rating;
  final int reviewCount;
  final DateTime createdAt;

  VendorProduct({
    required this.id,
    required this.name,
    required this.price,
    required this.stock,
    required this.status,
    this.imageUrl,
    required this.rating,
    required this.reviewCount,
    required this.createdAt,
  });
}

class VendorOrder {
  final String id;
  final String orderNumber;
  final String status;
  final double total;
  final DateTime createdAt;
  final String customerName;

  VendorOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.total,
    required this.createdAt,
    required this.customerName,
  });
}

class CommissionData {
  final String id;
  final String orderNumber;
  final double amount;
  final String status;
  final DateTime createdAt;

  CommissionData({
    required this.id,
    required this.orderNumber,
    required this.amount,
    required this.status,
    required this.createdAt,
  });
}

class AnalyticsData {
  final DateTime date;
  final double revenue;
  final int orders;

  AnalyticsData({
    required this.date,
    required this.revenue,
    required this.orders,
  });
}