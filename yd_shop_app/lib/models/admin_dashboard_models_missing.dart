class AdminAnalytics {
  final int totalUsers;
  final int totalOrders;
  final int totalProducts;
  final double totalRevenue;

  AdminAnalytics({
    required this.totalUsers,
    required this.totalOrders,
    required this.totalProducts,
    required this.totalRevenue,
  });
}

class VendorApplication {
  final String id;
  final String businessName;
  final String status;

  VendorApplication({
    required this.id,
    required this.businessName,
    required this.status,
  });

  factory VendorApplication.fromJson(Map<String, dynamic> json) {
    return VendorApplication(
      id: json['id'],
      businessName: json['business_name'],
      status: json['status'],
    );
  }
}

class RiderApplication {
  final String id;
  final String fullName;
  final String status;

  RiderApplication({
    required this.id,
    required this.fullName,
    required this.status,
  });

  factory RiderApplication.fromJson(Map<String, dynamic> json) {
    return RiderApplication(
      id: json['id'],
      fullName: json['full_name'],
      status: json['status'],
    );
  }
}

class AdminOrder {
  final String id;
  final String orderNumber;
  final String status;

  AdminOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
  });

  factory AdminOrder.fromJson(Map<String, dynamic> json) {
    return AdminOrder(
      id: json['id'],
      orderNumber: json['order_number'],
      status: json['status'],
    );
  }
}

class AdminProduct {
  final String id;
  final String name;
  final String status;

  AdminProduct({
    required this.id,
    required this.name,
    required this.status,
  });

  factory AdminProduct.fromJson(Map<String, dynamic> json) {
    return AdminProduct(
      id: json['id'],
      name: json['name'],
      status: json['status'],
    );
  }
}

class AdminReview {
  final String id;
  final String title;
  final int rating;

  AdminReview({
    required this.id,
    required this.title,
    required this.rating,
  });

  factory AdminReview.fromJson(Map<String, dynamic> json) {
    return AdminReview(
      id: json['id'],
      title: json['title'],
      rating: json['rating'],
    );
  }
}