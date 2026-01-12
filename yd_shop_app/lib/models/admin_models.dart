class AdminStats {
  final int totalUsers;
  final int totalOrders;
  final double totalRevenue;
  final int pendingPayments;
  final int totalVendors;
  final int totalRiders;
  final int totalProducts;
  final int pendingVendorApps;
  final int pendingRiderApps;
  final int activeDeliveries;

  AdminStats({
    this.totalUsers = 0,
    this.totalOrders = 0,
    this.totalRevenue = 0.0,
    this.pendingPayments = 0,
    this.totalVendors = 0,
    this.totalRiders = 0,
    this.totalProducts = 0,
    this.pendingVendorApps = 0,
    this.pendingRiderApps = 0,
    this.activeDeliveries = 0,
  });
}

class PendingPayment {
  final String id;
  final String orderNumber;
  final double amount;
  final String customerName;
  final List<String> proofImageUrls;
  final DateTime createdAt;

  PendingPayment({
    required this.id,
    required this.orderNumber,
    required this.amount,
    required this.customerName,
    required this.proofImageUrls,
    required this.createdAt,
  });
}

class VendorApplication {
  final String id;
  final String businessName;
  final String ownerName;
  final String status;
  final String applicantName;
  final String applicantEmail;
  final String businessType;
  final DateTime createdAt;

  VendorApplication({
    required this.id,
    required this.businessName,
    required this.ownerName,
    required this.status,
    required this.applicantName,
    required this.applicantEmail,
    required this.businessType,
    required this.createdAt,
  });
}

class RiderApplication {
  final String id;
  final String fullName;
  final String phone;
  final String status;
  final String applicantName;
  final String applicantEmail;
  final String vehicleType;
  final String licenseNumber;
  final DateTime createdAt;

  RiderApplication({
    required this.id,
    required this.fullName,
    required this.phone,
    required this.status,
    required this.applicantName,
    required this.applicantEmail,
    required this.vehicleType,
    required this.licenseNumber,
    required this.createdAt,
  });
}

class SystemAlert {
  final String id;
  final String type;
  final String message;
  final String severity;
  final DateTime createdAt;

  SystemAlert({
    required this.id,
    required this.type,
    required this.message,
    required this.severity,
    required this.createdAt,
  });
}

class AdminUser {
  final String id;
  final String fullName;
  final String email;
  final String role;
  final bool isActive;
  final DateTime createdAt;

  AdminUser({
    required this.id,
    required this.fullName,
    required this.email,
    required this.role,
    required this.isActive,
    required this.createdAt,
  });
}