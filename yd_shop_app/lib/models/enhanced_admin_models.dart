class AdminStats {
  final int totalUsers;
  final int totalVendors;
  final int totalRiders;
  final int totalOrders;
  final double totalRevenue;
  final int totalProducts;
  final int pendingPayments;
  final int pendingVendorApps;
  final int pendingRiderApps;
  final int activeDeliveries;

  AdminStats({
    this.totalUsers = 0,
    this.totalVendors = 0,
    this.totalRiders = 0,
    this.totalOrders = 0,
    this.totalRevenue = 0.0,
    this.totalProducts = 0,
    this.pendingPayments = 0,
    this.pendingVendorApps = 0,
    this.pendingRiderApps = 0,
    this.activeDeliveries = 0,
  });
}

class PendingPayment {
  final String id;
  final String orderNumber;
  final String customerName;
  final double amount;
  final List<String> proofImageUrls;
  final DateTime createdAt;

  PendingPayment({
    required this.id,
    required this.orderNumber,
    required this.customerName,
    required this.amount,
    required this.proofImageUrls,
    required this.createdAt,
  });
}

class VendorApplication {
  final String id;
  final String applicantName;
  final String applicantEmail;
  final String businessName;
  final String businessType;
  final String status;
  final DateTime createdAt;

  VendorApplication({
    required this.id,
    required this.applicantName,
    required this.applicantEmail,
    required this.businessName,
    required this.businessType,
    required this.status,
    required this.createdAt,
  });
}

class RiderApplication {
  final String id;
  final String applicantName;
  final String applicantEmail;
  final String vehicleType;
  final String licenseNumber;
  final String status;
  final DateTime createdAt;

  RiderApplication({
    required this.id,
    required this.applicantName,
    required this.applicantEmail,
    required this.vehicleType,
    required this.licenseNumber,
    required this.status,
    required this.createdAt,
  });
}

class SystemAlert {
  final String id;
  final String type;
  final String severity;
  final String message;
  final DateTime createdAt;

  SystemAlert({
    required this.id,
    required this.type,
    required this.severity,
    required this.message,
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