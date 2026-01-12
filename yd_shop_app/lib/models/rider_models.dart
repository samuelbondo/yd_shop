class RiderProfile {
  final String id;
  final String userId;
  final String? vehicleType;
  final String? vehiclePlate;
  final String? licenseNumber;
  final String? idCardUrl;
  final String? licenseUrl;
  final String? locationId;
  final String availability;
  final bool isVerified;
  final double rating;
  final int totalDeliveries;
  final double totalEarnings;
  final DateTime createdAt;
  final DateTime updatedAt;

  RiderProfile({
    required this.id,
    required this.userId,
    this.vehicleType,
    this.vehiclePlate,
    this.licenseNumber,
    this.idCardUrl,
    this.licenseUrl,
    this.locationId,
    this.availability = 'offline',
    this.isVerified = false,
    this.rating = 0.0,
    this.totalDeliveries = 0,
    this.totalEarnings = 0.0,
    required this.createdAt,
    required this.updatedAt,
  });

  factory RiderProfile.fromJson(Map<String, dynamic> json) {
    return RiderProfile(
      id: json['id'],
      userId: json['user_id'],
      vehicleType: json['vehicle_type'],
      vehiclePlate: json['vehicle_plate'],
      licenseNumber: json['license_number'],
      idCardUrl: json['id_card_url'],
      licenseUrl: json['license_url'],
      locationId: json['location_id'],
      availability: json['availability'] ?? 'offline',
      isVerified: json['is_verified'] ?? false,
      rating: (json['rating'] ?? 0.0).toDouble(),
      totalDeliveries: json['total_deliveries'] ?? 0,
      totalEarnings: (json['total_earnings'] ?? 0.0).toDouble(),
      createdAt: DateTime.parse(json['created_at']),
      updatedAt: DateTime.parse(json['updated_at']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'user_id': userId,
      'vehicle_type': vehicleType,
      'vehicle_plate': vehiclePlate,
      'license_number': licenseNumber,
      'id_card_url': idCardUrl,
      'license_url': licenseUrl,
      'location_id': locationId,
      'availability': availability,
      'is_verified': isVerified,
      'rating': rating,
      'total_deliveries': totalDeliveries,
      'total_earnings': totalEarnings,
      'created_at': createdAt.toIso8601String(),
      'updated_at': updatedAt.toIso8601String(),
    };
  }
}

class DeliveryOrder {
  final String id;
  final String orderNumber;
  final String status;
  final double total;
  final double subtotal;
  final double deliveryFee;
  final String customerName;
  final String customerPhone;
  final String? customerEmail;
  final String deliveryAddress;
  final String? deliveryNotes;
  final DateTime createdAt;
  final DateTime updatedAt;
  final List<OrderItem> items;
  final VendorInfo? vendor;
  final String? deliveryPhotoUrl;

  DeliveryOrder({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.total,
    required this.subtotal,
    required this.deliveryFee,
    required this.customerName,
    required this.customerPhone,
    this.customerEmail,
    required this.deliveryAddress,
    this.deliveryNotes,
    required this.createdAt,
    required this.updatedAt,
    required this.items,
    this.vendor,
    this.deliveryPhotoUrl,
  });

  factory DeliveryOrder.fromJson(Map<String, dynamic> json) {
    return DeliveryOrder(
      id: json['id'],
      orderNumber: json['order_number'],
      status: json['status'],
      total: (json['total'] ?? 0.0).toDouble(),
      subtotal: (json['subtotal'] ?? 0.0).toDouble(),
      deliveryFee: (json['delivery_fee'] ?? 0.0).toDouble(),
      customerName: json['customer_name'] ?? '',
      customerPhone: json['customer_phone'] ?? '',
      customerEmail: json['customer_email'],
      deliveryAddress: json['delivery_address'] ?? '',
      deliveryNotes: json['delivery_notes'],
      createdAt: DateTime.parse(json['created_at']),
      updatedAt: DateTime.parse(json['updated_at']),
      items: (json['items'] as List?)?.map((item) => OrderItem.fromJson(item)).toList() ?? [],
      vendor: json['vendor'] != null ? VendorInfo.fromJson(json['vendor']) : null,
      deliveryPhotoUrl: json['delivery_photo_url'],
    );
  }
}

class OrderItem {
  final String productName;
  final int quantity;
  final double unitPrice;
  final double totalPrice;
  final String? selectedImageId;
  final ProductImage? selectedImage;

  OrderItem({
    required this.productName,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
    this.selectedImageId,
    this.selectedImage,
  });

  factory OrderItem.fromJson(Map<String, dynamic> json) {
    return OrderItem(
      productName: json['product_name'] ?? '',
      quantity: json['quantity'] ?? 0,
      unitPrice: (json['unit_price'] ?? 0.0).toDouble(),
      totalPrice: (json['total_price'] ?? 0.0).toDouble(),
      selectedImageId: json['selected_image_id'],
      selectedImage: json['selected_image'] != null 
          ? ProductImage.fromJson(json['selected_image']) 
          : null,
    );
  }
}

class ProductImage {
  final String imageUrl;
  final String? altText;
  final String? brand;
  final String? color;
  final String? type;

  ProductImage({
    required this.imageUrl,
    this.altText,
    this.brand,
    this.color,
    this.type,
  });

  factory ProductImage.fromJson(Map<String, dynamic> json) {
    return ProductImage(
      imageUrl: json['image_url'] ?? '',
      altText: json['alt_text'],
      brand: json['brand'],
      color: json['color'],
      type: json['type'],
    );
  }
}

class VendorInfo {
  final String businessName;

  VendorInfo({required this.businessName});

  factory VendorInfo.fromJson(Map<String, dynamic> json) {
    return VendorInfo(
      businessName: json['business_name'] ?? '',
    );
  }
}

class RiderStats {
  final int todayDeliveries;
  final int totalDeliveries;
  final double todayEarnings;
  final double totalEarnings;
  final double rating;

  RiderStats({
    this.todayDeliveries = 0,
    this.totalDeliveries = 0,
    this.todayEarnings = 0.0,
    this.totalEarnings = 0.0,
    this.rating = 0.0,
  });
}

class Location {
  final String id;
  final String district;
  final String sector;
  final double deliveryFee;
  final bool isActive;

  Location({
    required this.id,
    required this.district,
    required this.sector,
    required this.deliveryFee,
    required this.isActive,
  });

  factory Location.fromJson(Map<String, dynamic> json) {
    return Location(
      id: json['id'],
      district: json['district'] ?? '',
      sector: json['sector'] ?? '',
      deliveryFee: (json['delivery_fee'] ?? 0.0).toDouble(),
      isActive: json['is_active'] ?? true,
    );
  }
}