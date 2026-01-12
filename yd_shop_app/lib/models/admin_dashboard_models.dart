class AdminAnalytics {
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

  AdminAnalytics({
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
}

class AdminUser {
  final String id;
  final String email;
  final String? fullName;
  final String role;
  final bool isActive;
  final DateTime createdAt;

  AdminUser({
    required this.id,
    required this.email,
    this.fullName,
    required this.role,
    required this.isActive,
    required this.createdAt,
  });

  factory AdminUser.fromJson(Map<String, dynamic> json) {
    return AdminUser(
      id: json['id'],
      email: json['email'],
      fullName: json['full_name'],
      role: json['role'],
      isActive: json['is_active'] ?? true,
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class VendorApplication {
  final String id;
  final String email;
  final String fullName;
  final String phone;
  final String status;
  final DateTime createdAt;
  final String? businessName;
  final String? businessDescription;
  final String? businessType;
  final Map<String, dynamic>? location;
  final String? adminNotes;

  VendorApplication({
    required this.id,
    required this.email,
    required this.fullName,
    required this.phone,
    required this.status,
    required this.createdAt,
    this.businessName,
    this.businessDescription,
    this.businessType,
    this.location,
    this.adminNotes,
  });

  factory VendorApplication.fromJson(Map<String, dynamic> json) {
    return VendorApplication(
      id: json['id'],
      email: json['email'],
      fullName: json['full_name'],
      phone: json['phone'],
      status: json['status'],
      createdAt: DateTime.parse(json['created_at']),
      businessName: json['business_name'],
      businessDescription: json['business_description'],
      businessType: json['business_type'],
      location: json['location'],
      adminNotes: json['admin_notes'],
    );
  }
}

class RiderApplication {
  final String id;
  final String email;
  final String fullName;
  final String phone;
  final String status;
  final DateTime createdAt;
  final String? vehicleType;
  final String? vehiclePlate;
  final Map<String, dynamic>? location;
  final String? adminNotes;

  RiderApplication({
    required this.id,
    required this.email,
    required this.fullName,
    required this.phone,
    required this.status,
    required this.createdAt,
    this.vehicleType,
    this.vehiclePlate,
    this.location,
    this.adminNotes,
  });

  factory RiderApplication.fromJson(Map<String, dynamic> json) {
    return RiderApplication(
      id: json['id'],
      email: json['email'],
      fullName: json['full_name'],
      phone: json['phone'],
      status: json['status'],
      createdAt: DateTime.parse(json['created_at']),
      vehicleType: json['vehicle_type'],
      vehiclePlate: json['vehicle_plate'],
      location: json['location'],
      adminNotes: json['admin_notes'],
    );
  }
}

class AdminOrder {
  final String id;
  final String orderNumber;
  final String? vendorId;
  final String customerName;
  final double total;
  final String status;
  final List<AdminPayment> payments;

  AdminOrder({
    required this.id,
    required this.orderNumber,
    this.vendorId,
    required this.customerName,
    required this.total,
    required this.status,
    required this.payments,
  });

  factory AdminOrder.fromJson(Map<String, dynamic> json) {
    return AdminOrder(
      id: json['id'],
      orderNumber: json['order_number'],
      vendorId: json['vendor_id'],
      customerName: json['customer_name'],
      total: (json['total'] ?? 0).toDouble(),
      status: json['status'],
      payments: (json['payments'] as List?)
          ?.map((p) => AdminPayment.fromJson(p))
          .toList() ?? [],
    );
  }
}

class AdminPayment {
  final String id;
  final String orderId;
  final double amount;
  final String paymentMethod;
  final String status;
  final String? proofImageUrl;
  final String? payerName;
  final String? payerPhone;
  final DateTime createdAt;

  AdminPayment({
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

  factory AdminPayment.fromJson(Map<String, dynamic> json) {
    return AdminPayment(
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

class AdminProduct {
  final String id;
  final String? vendorId;
  final String name;
  final String? description;
  final double price;
  final String status;
  final bool isApproved;
  final String? rejectionReason;
  final Map<String, dynamic>? category;
  final List<ProductImage> images;
  final DateTime createdAt;

  AdminProduct({
    required this.id,
    this.vendorId,
    required this.name,
    this.description,
    required this.price,
    required this.status,
    required this.isApproved,
    this.rejectionReason,
    this.category,
    required this.images,
    required this.createdAt,
  });

  factory AdminProduct.fromJson(Map<String, dynamic> json) {
    return AdminProduct(
      id: json['id'],
      vendorId: json['vendor_id'],
      name: json['name'],
      description: json['description'],
      price: (json['price'] ?? 0).toDouble(),
      status: json['status'],
      isApproved: json['is_approved'] ?? false,
      rejectionReason: json['rejection_reason'],
      category: json['category'],
      images: (json['product_images'] as List?)
          ?.map((img) => ProductImage.fromJson(img))
          .toList() ?? [],
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class ProductImage {
  final String id;
  final String imageUrl;
  final String? altText;
  final bool isPrimary;
  final int sortOrder;

  ProductImage({
    required this.id,
    required this.imageUrl,
    this.altText,
    required this.isPrimary,
    required this.sortOrder,
  });

  factory ProductImage.fromJson(Map<String, dynamic> json) {
    return ProductImage(
      id: json['id'],
      imageUrl: json['image_url'],
      altText: json['alt_text'],
      isPrimary: json['is_primary'] ?? false,
      sortOrder: json['sort_order'] ?? 0,
    );
  }
}

class AdminReview {
  final String id;
  final String userId;
  final String productId;
  final int rating;
  final String? title;
  final String? comment;
  final bool isApproved;
  final Map<String, dynamic>? user;
  final Map<String, dynamic>? product;
  final DateTime createdAt;

  AdminReview({
    required this.id,
    required this.userId,
    required this.productId,
    required this.rating,
    this.title,
    this.comment,
    required this.isApproved,
    this.user,
    this.product,
    required this.createdAt,
  });

  factory AdminReview.fromJson(Map<String, dynamic> json) {
    return AdminReview(
      id: json['id'],
      userId: json['user_id'],
      productId: json['product_id'],
      rating: json['rating'],
      title: json['title'],
      comment: json['comment'],
      isApproved: json['is_approved'] ?? true,
      user: json['user'],
      product: json['product'],
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}