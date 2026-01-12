class Product {
  final String id;
  final String name;
  final String description;
  final double price;
  final double? comparePrice;
  final int stockQuantity;
  final String status;
  final bool isFeatured;
  final String vendorId;
  final String? categoryId;
  final List<ProductImage> images;
  final VendorInfo? vendor;
  final CategoryInfo? category;
  final double rating;
  final int totalReviews;
  final DateTime createdAt;
  final bool isApproved;

  Product({
    required this.id,
    required this.name,
    required this.description,
    required this.price,
    this.comparePrice,
    required this.stockQuantity,
    required this.status,
    this.isFeatured = false,
    required this.vendorId,
    this.categoryId,
    this.images = const [],
    this.vendor,
    this.category,
    this.rating = 0.0,
    this.totalReviews = 0,
    required this.createdAt,
    this.isApproved = false,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] ?? '',
      name: json['name'] ?? '',
      description: json['description'] ?? '',
      price: (json['price'] ?? 0.0).toDouble(),
      comparePrice: json['compare_price']?.toDouble(),
      stockQuantity: json['stock_quantity'] ?? 0,
      status: json['status'] ?? 'draft',
      isFeatured: json['is_featured'] ?? false,
      vendorId: json['vendor_id'] ?? '',
      categoryId: json['category_id'],
      images: (json['images'] as List?)?.map((img) => ProductImage.fromJson(img)).toList() ?? [],
      vendor: json['vendor'] != null ? VendorInfo.fromJson(json['vendor']) : null,
      category: json['category'] != null ? CategoryInfo.fromJson(json['category']) : null,
      rating: (json['rating'] ?? 0.0).toDouble(),
      totalReviews: json['total_reviews'] ?? 0,
      createdAt: DateTime.parse(json['created_at'] ?? DateTime.now().toIso8601String()),
      isApproved: json['is_approved'] ?? false,
    );
  }

  String get primaryImageUrl {
    final primaryImage = images.where((img) => img.isPrimary).firstOrNull;
    return primaryImage?.imageUrl ?? images.firstOrNull?.imageUrl ?? '';
  }
}

class ProductImage {
  final String id;
  final String imageUrl;
  final String? altText;
  final bool isPrimary;
  final int sortOrder;
  final String? brand;
  final String? color;
  final String? type;

  ProductImage({
    required this.id,
    required this.imageUrl,
    this.altText,
    this.isPrimary = false,
    this.sortOrder = 0,
    this.brand,
    this.color,
    this.type,
  });

  factory ProductImage.fromJson(Map<String, dynamic> json) {
    return ProductImage(
      id: json['id'] ?? '',
      imageUrl: json['image_url'] ?? '',
      altText: json['alt_text'],
      isPrimary: json['is_primary'] ?? false,
      sortOrder: json['sort_order'] ?? 0,
      brand: json['brand'],
      color: json['color'],
      type: json['type'],
    );
  }

  // Add [] operator for backward compatibility
  dynamic operator [](String key) {
    switch (key) {
      case 'image_url': return imageUrl;
      case 'alt_text': return altText;
      case 'brand': return brand;
      case 'color': return color;
      case 'type': return type;
      default: return null;
    }
  }
}

class VendorInfo {
  final String businessName;
  final double? rating;
  final int? totalReviews;

  VendorInfo({
    required this.businessName,
    this.rating,
    this.totalReviews,
  });

  factory VendorInfo.fromJson(Map<String, dynamic> json) {
    return VendorInfo(
      businessName: json['business_name'] ?? '',
      rating: json['rating']?.toDouble(),
      totalReviews: json['total_reviews'],
    );
  }
}

class CategoryInfo {
  final String name;

  CategoryInfo({required this.name});

  factory CategoryInfo.fromJson(Map<String, dynamic> json) {
    return CategoryInfo(name: json['name'] ?? '');
  }
}

extension ListExtension<T> on List<T> {
  T? get firstOrNull => isEmpty ? null : first;
}