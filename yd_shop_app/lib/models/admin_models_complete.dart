class AdminStats {
  final int totalUsers;
  final int totalVendors;
  final int totalRiders;
  final int totalOrders;
  final double totalRevenue;
  final int pendingPayments;
  final int pendingVendorApps;
  final int pendingRiderApps;
  final int totalProducts;
  final int activeDeliveries;

  AdminStats({
    required this.totalUsers,
    required this.totalVendors,
    required this.totalRiders,
    required this.totalOrders,
    required this.totalRevenue,
    required this.pendingPayments,
    required this.pendingVendorApps,
    required this.pendingRiderApps,
    required this.totalProducts,
    required this.activeDeliveries,
  });

  factory AdminStats.fromJson(Map<String, dynamic> json) {
    return AdminStats(
      totalUsers: json['totalUsers'] ?? 0,
      totalVendors: json['totalVendors'] ?? 0,
      totalRiders: json['totalRiders'] ?? 0,
      totalOrders: json['totalOrders'] ?? 0,
      totalRevenue: (json['totalRevenue'] ?? 0).toDouble(),
      pendingPayments: json['pendingPayments'] ?? 0,
      pendingVendorApps: json['pendingVendorApps'] ?? 0,
      pendingRiderApps: json['pendingRiderApps'] ?? 0,
      totalProducts: json['totalProducts'] ?? 0,
      activeDeliveries: json['activeDeliveries'] ?? 0,
    );
  }
}

class SecurityAlert {
  final String id;
  final String type;
  final String severity;
  final Map<String, dynamic> details;
  final DateTime createdAt;

  SecurityAlert({
    required this.id,
    required this.type,
    required this.severity,
    required this.details,
    required this.createdAt,
  });

  factory SecurityAlert.fromJson(Map<String, dynamic> json) {
    return SecurityAlert(
      id: json['id'],
      type: json['type'],
      severity: json['severity'],
      details: json['details'] ?? {},
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class SystemHealth {
  final String database;
  final String storage;
  final String api;
  final DateTime lastCheck;

  SystemHealth({
    required this.database,
    required this.storage,
    required this.api,
    required this.lastCheck,
  });

  factory SystemHealth.fromJson(Map<String, dynamic> json) {
    return SystemHealth(
      database: json['database'] ?? 'healthy',
      storage: json['storage'] ?? 'healthy',
      api: json['api'] ?? 'healthy',
      lastCheck: DateTime.parse(json['lastCheck']),
    );
  }
}

class NotificationItem {
  final String id;
  final String title;
  final String message;
  final String type;
  final bool isRead;
  final DateTime createdAt;

  NotificationItem({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    required this.isRead,
    required this.createdAt,
  });

  factory NotificationItem.fromJson(Map<String, dynamic> json) {
    return NotificationItem(
      id: json['id'],
      title: json['title'],
      message: json['message'],
      type: json['type'],
      isRead: json['is_read'] ?? false,
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class Application {
  final String id;
  final String email;
  final String fullName;
  final String phone;
  final String status;
  final DateTime createdAt;
  final String? businessName;
  final String? businessDescription;
  final String? businessType;
  final String? vehicleType;
  final String? vehiclePlate;
  final Location? location;
  final String? adminNotes;

  Application({
    required this.id,
    required this.email,
    required this.fullName,
    required this.phone,
    required this.status,
    required this.createdAt,
    this.businessName,
    this.businessDescription,
    this.businessType,
    this.vehicleType,
    this.vehiclePlate,
    this.location,
    this.adminNotes,
  });

  factory Application.fromJson(Map<String, dynamic> json) {
    return Application(
      id: json['id'],
      email: json['email'],
      fullName: json['full_name'],
      phone: json['phone'],
      status: json['status'],
      createdAt: DateTime.parse(json['created_at']),
      businessName: json['business_name'],
      businessDescription: json['business_description'],
      businessType: json['business_type'],
      vehicleType: json['vehicle_type'],
      vehiclePlate: json['vehicle_plate'],
      location: json['location'] != null ? Location.fromJson(json['location']) : null,
      adminNotes: json['admin_notes'],
    );
  }
}

class Location {
  final String district;
  final String sector;

  Location({
    required this.district,
    required this.sector,
  });

  factory Location.fromJson(Map<String, dynamic> json) {
    return Location(
      district: json['district'],
      sector: json['sector'],
    );
  }
}

class Payment {
  final String id;
  final String orderId;
  final double amount;
  final String paymentMethod;
  final String status;
  final String? proofImageUrl;
  final String? payerName;
  final String? payerPhone;
  final DateTime createdAt;

  Payment({
    required this.id,
    required this.orderId,
    required this.amount,
    required this.paymentMethod,
    required this.status,
    this.proofImageUrl,
    this.payerName,
    this.payerPhone,
    required this.createdAt,
  });

  factory Payment.fromJson(Map<String, dynamic> json) {
    return Payment(
      id: json['id'],
      orderId: json['order_id'],
      amount: (json['amount'] ?? 0).toDouble(),
      paymentMethod: json['payment_method'],
      status: json['status'],
      proofImageUrl: json['proof_image_url'],
      payerName: json['payer_name'],
      payerPhone: json['payer_phone'],
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class Order {
  final String id;
  final String orderNumber;
  final String? vendorId;
  final String customerName;
  final double total;
  final String status;
  final String? paymentStatus;
  final List<Payment> payments;

  Order({
    required this.id,
    required this.orderNumber,
    this.vendorId,
    required this.customerName,
    required this.total,
    required this.status,
    this.paymentStatus,
    required this.payments,
  });

  factory Order.fromJson(Map<String, dynamic> json) {
    return Order(
      id: json['id'],
      orderNumber: json['order_number'],
      vendorId: json['vendor_id'],
      customerName: json['customer_name'],
      total: (json['total'] ?? 0).toDouble(),
      status: json['status'],
      paymentStatus: json['payment_status'],
      payments: (json['payments'] as List?)
          ?.map((p) => Payment.fromJson(p))
          .toList() ?? [],
    );
  }
}

class Testimonial {
  final String id;
  final int rating;
  final String? title;
  final String comment;
  final bool isApproved;
  final bool isFeatured;
  final bool isVerifiedPurchase;
  final DateTime createdAt;
  final User? user;
  final Product? product;

  Testimonial({
    required this.id,
    required this.rating,
    this.title,
    required this.comment,
    required this.isApproved,
    required this.isFeatured,
    required this.isVerifiedPurchase,
    required this.createdAt,
    this.user,
    this.product,
  });

  factory Testimonial.fromJson(Map<String, dynamic> json) {
    return Testimonial(
      id: json['id'],
      rating: json['rating'],
      title: json['title'],
      comment: json['comment'],
      isApproved: json['is_approved'] ?? false,
      isFeatured: json['is_featured'] ?? false,
      isVerifiedPurchase: json['is_verified_purchase'] ?? false,
      createdAt: DateTime.parse(json['created_at']),
      user: json['user'] != null ? User.fromJson(json['user']) : null,
      product: json['product'] != null ? Product.fromJson(json['product']) : null,
    );
  }
}

class User {
  final String id;
  final String fullName;
  final String email;
  final String? avatarUrl;
  final String role;
  final DateTime createdAt;

  User({
    required this.id,
    required this.fullName,
    required this.email,
    this.avatarUrl,
    required this.role,
    required this.createdAt,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: json['id'],
      fullName: json['full_name'],
      email: json['email'],
      avatarUrl: json['avatar_url'],
      role: json['role'],
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class Product {
  final String id;
  final String name;
  final String? description;
  final double price;
  final String status;
  final bool isFeatured;
  final DateTime createdAt;

  Product({
    required this.id,
    required this.name,
    this.description,
    required this.price,
    required this.status,
    required this.isFeatured,
    required this.createdAt,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'],
      name: json['name'],
      description: json['description'],
      price: (json['price'] ?? 0).toDouble(),
      status: json['status'],
      isFeatured: json['is_featured'] ?? false,
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class ReviewStats {
  final int total;
  final int pending;
  final int approved;
  final int featured;
  final int verified;

  ReviewStats({
    required this.total,
    required this.pending,
    required this.approved,
    required this.featured,
    required this.verified,
  });

  factory ReviewStats.fromJson(Map<String, dynamic> json) {
    return ReviewStats(
      total: json['total'] ?? 0,
      pending: json['pending'] ?? 0,
      approved: json['approved'] ?? 0,
      featured: json['featured'] ?? 0,
      verified: json['verified'] ?? 0,
    );
  }
}