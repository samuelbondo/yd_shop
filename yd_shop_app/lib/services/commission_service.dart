import 'package:supabase_flutter/supabase_flutter.dart';

class CommissionService {
  static final CommissionService _instance = CommissionService._internal();
  factory CommissionService() => _instance;
  CommissionService._internal();

  final _supabase = Supabase.instance.client;
  
  // Platform commission rate (15%)
  static const double platformCommissionRate = 0.15;
  static const double deliveryFeeRate = 0.10; // 10% of order total

  // Calculate vendor commission for an order
  Future<CommissionBreakdown> calculateCommission({
    required String orderId,
    required String vendorId,
    required double orderTotal,
  }) async {
    try {
      // Get vendor commission rate (if custom rate exists)
      final vendorProfile = await _supabase
          .from('vendor_profiles')
          .select('commission_rate')
          .eq('id', vendorId)
          .single();

      final vendorCommissionRate = vendorProfile['commission_rate']?.toDouble() ?? platformCommissionRate;
      
      // Calculate breakdown
      final platformFee = orderTotal * vendorCommissionRate;
      final deliveryFee = orderTotal * deliveryFeeRate;
      final vendorEarnings = orderTotal - platformFee - deliveryFee;

      return CommissionBreakdown(
        orderId: orderId,
        vendorId: vendorId,
        orderTotal: orderTotal,
        platformFee: platformFee,
        deliveryFee: deliveryFee,
        vendorEarnings: vendorEarnings,
        commissionRate: vendorCommissionRate,
      );
    } catch (e) {
      // Return default calculation if vendor profile not found
      final platformFee = orderTotal * platformCommissionRate;
      final deliveryFee = orderTotal * deliveryFeeRate;
      final vendorEarnings = orderTotal - platformFee - deliveryFee;

      return CommissionBreakdown(
        orderId: orderId,
        vendorId: vendorId,
        orderTotal: orderTotal,
        platformFee: platformFee,
        deliveryFee: deliveryFee,
        vendorEarnings: vendorEarnings,
        commissionRate: platformCommissionRate,
      );
    }
  }

  // Record commission when order is completed
  Future<bool> recordCommission(CommissionBreakdown breakdown) async {
    try {
      await _supabase.from('vendor_commissions').insert({
        'order_id': breakdown.orderId,
        'vendor_id': breakdown.vendorId,
        'order_total': breakdown.orderTotal,
        'platform_fee': breakdown.platformFee,
        'delivery_fee': breakdown.deliveryFee,
        'vendor_earnings': breakdown.vendorEarnings,
        'commission_rate': breakdown.commissionRate,
        'status': 'pending',
        'created_at': DateTime.now().toIso8601String(),
      });

      return true;
    } catch (e) {
      return false;
    }
  }

  // Get vendor commission history
  Future<List<VendorCommission>> getVendorCommissions(String vendorId) async {
    try {
      final response = await _supabase
          .from('vendor_commissions')
          .select('''
            *,
            orders(order_number, created_at, status)
          ''')
          .eq('vendor_id', vendorId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => VendorCommission(
        id: data['id'],
        orderId: data['order_id'],
        orderNumber: data['orders']?['order_number'] ?? '',
        orderTotal: data['order_total']?.toDouble() ?? 0.0,
        platformFee: data['platform_fee']?.toDouble() ?? 0.0,
        deliveryFee: data['delivery_fee']?.toDouble() ?? 0.0,
        vendorEarnings: data['vendor_earnings']?.toDouble() ?? 0.0,
        status: data['status'] ?? 'pending',
        createdAt: DateTime.parse(data['created_at']),
        paidAt: data['paid_at'] != null ? DateTime.parse(data['paid_at']) : null,
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Get vendor earnings summary
  Future<VendorEarningsSummary> getVendorEarningsSummary(String vendorId) async {
    try {
      final commissions = await getVendorCommissions(vendorId);
      
      final totalEarnings = commissions.fold<double>(0.0, (sum, c) => sum + c.vendorEarnings);
      final paidEarnings = commissions
          .where((c) => c.status == 'paid')
          .fold<double>(0.0, (sum, c) => sum + c.vendorEarnings);
      final pendingEarnings = commissions
          .where((c) => c.status == 'pending')
          .fold<double>(0.0, (sum, c) => sum + c.vendorEarnings);

      final thisMonthEarnings = commissions
          .where((c) => c.createdAt.month == DateTime.now().month)
          .fold<double>(0.0, (sum, c) => sum + c.vendorEarnings);

      final totalOrders = commissions.length;
      final averageOrderValue = totalOrders > 0 
          ? commissions.fold<double>(0.0, (sum, c) => sum + c.orderTotal) / totalOrders
          : 0.0;

      return VendorEarningsSummary(
        vendorId: vendorId,
        totalEarnings: totalEarnings,
        paidEarnings: paidEarnings,
        pendingEarnings: pendingEarnings,
        thisMonthEarnings: thisMonthEarnings,
        totalOrders: totalOrders,
        averageOrderValue: averageOrderValue,
      );
    } catch (e) {
      return VendorEarningsSummary.empty(vendorId);
    }
  }

  // Process vendor payout
  Future<bool> processVendorPayout({
    required String vendorId,
    required List<String> commissionIds,
    required double amount,
    required String paymentMethod,
    required String accountDetails,
  }) async {
    try {
      // Create payout record
      final payoutResponse = await _supabase
          .from('vendor_payouts')
          .insert({
            'vendor_id': vendorId,
            'amount': amount,
            'payment_method': paymentMethod,
            'account_details': accountDetails,
            'status': 'processing',
            'created_at': DateTime.now().toIso8601String(),
          })
          .select()
          .single();

      final payoutId = payoutResponse['id'];

      // Update commission records
      await _supabase
          .from('vendor_commissions')
          .update({
            'status': 'paid',
            'payout_id': payoutId,
            'paid_at': DateTime.now().toIso8601String(),
          })
          .in_('id', commissionIds);

      // Send notification to vendor
      await _supabase.from('notifications').insert({
        'user_id': vendorId,
        'title': 'Payout Processed',
        'message': 'Your payout of ${amount.toStringAsFixed(0)} RWF has been processed.',
        'type': 'payout_update',
      });

      return true;
    } catch (e) {
      return false;
    }
  }

  // Get platform commission summary (admin)
  Future<PlatformCommissionSummary> getPlatformCommissionSummary() async {
    try {
      final response = await _supabase
          .from('vendor_commissions')
          .select('*');

      final commissions = response as List<dynamic>;
      
      final totalPlatformFees = commissions.fold<double>(0.0, (sum, c) => 
          sum + (c['platform_fee']?.toDouble() ?? 0.0));
      
      final totalDeliveryFees = commissions.fold<double>(0.0, (sum, c) => 
          sum + (c['delivery_fee']?.toDouble() ?? 0.0));
      
      final totalVendorEarnings = commissions.fold<double>(0.0, (sum, c) => 
          sum + (c['vendor_earnings']?.toDouble() ?? 0.0));

      final thisMonthCommissions = commissions.where((c) {
        final createdAt = DateTime.parse(c['created_at']);
        final now = DateTime.now();
        return createdAt.month == now.month && createdAt.year == now.year;
      }).toList();

      final thisMonthPlatformFees = thisMonthCommissions.fold<double>(0.0, (sum, c) => 
          sum + (c['platform_fee']?.toDouble() ?? 0.0));

      return PlatformCommissionSummary(
        totalPlatformFees: totalPlatformFees,
        totalDeliveryFees: totalDeliveryFees,
        totalVendorEarnings: totalVendorEarnings,
        thisMonthPlatformFees: thisMonthPlatformFees,
        totalTransactions: commissions.length,
      );
    } catch (e) {
      return PlatformCommissionSummary.empty();
    }
  }

  // Get pending payouts (admin)
  Future<List<PendingPayout>> getPendingPayouts() async {
    try {
      final response = await _supabase
          .from('vendor_payouts')
          .select('''
            *,
            vendor_profiles(business_name),
            users(full_name, email)
          ''')
          .eq('status', 'processing')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => PendingPayout(
        id: data['id'],
        vendorId: data['vendor_id'],
        vendorName: data['vendor_profiles']?['business_name'] ?? data['users']?['full_name'] ?? 'Unknown',
        vendorEmail: data['users']?['email'] ?? '',
        amount: data['amount']?.toDouble() ?? 0.0,
        paymentMethod: data['payment_method'] ?? '',
        accountDetails: data['account_details'] ?? '',
        status: data['status'] ?? 'processing',
        createdAt: DateTime.parse(data['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Approve payout (admin)
  Future<bool> approvePayout(String payoutId, bool approve) async {
    try {
      await _supabase
          .from('vendor_payouts')
          .update({
            'status': approve ? 'completed' : 'rejected',
            'processed_at': DateTime.now().toIso8601String(),
          })
          .eq('id', payoutId);

      if (!approve) {
        // If rejected, revert commission status
        await _supabase
            .from('vendor_commissions')
            .update({
              'status': 'pending',
              'payout_id': null,
              'paid_at': null,
            })
            .eq('payout_id', payoutId);
      }

      return true;
    } catch (e) {
      return false;
    }
  }
}

// Commission data models
class CommissionBreakdown {
  final String orderId;
  final String vendorId;
  final double orderTotal;
  final double platformFee;
  final double deliveryFee;
  final double vendorEarnings;
  final double commissionRate;

  CommissionBreakdown({
    required this.orderId,
    required this.vendorId,
    required this.orderTotal,
    required this.platformFee,
    required this.deliveryFee,
    required this.vendorEarnings,
    required this.commissionRate,
  });
}

class VendorCommission {
  final String id;
  final String orderId;
  final String orderNumber;
  final double orderTotal;
  final double platformFee;
  final double deliveryFee;
  final double vendorEarnings;
  final String status;
  final DateTime createdAt;
  final DateTime? paidAt;

  VendorCommission({
    required this.id,
    required this.orderId,
    required this.orderNumber,
    required this.orderTotal,
    required this.platformFee,
    required this.deliveryFee,
    required this.vendorEarnings,
    required this.status,
    required this.createdAt,
    this.paidAt,
  });
}

class VendorEarningsSummary {
  final String vendorId;
  final double totalEarnings;
  final double paidEarnings;
  final double pendingEarnings;
  final double thisMonthEarnings;
  final int totalOrders;
  final double averageOrderValue;

  VendorEarningsSummary({
    required this.vendorId,
    required this.totalEarnings,
    required this.paidEarnings,
    required this.pendingEarnings,
    required this.thisMonthEarnings,
    required this.totalOrders,
    required this.averageOrderValue,
  });

  static VendorEarningsSummary empty(String vendorId) {
    return VendorEarningsSummary(
      vendorId: vendorId,
      totalEarnings: 0.0,
      paidEarnings: 0.0,
      pendingEarnings: 0.0,
      thisMonthEarnings: 0.0,
      totalOrders: 0,
      averageOrderValue: 0.0,
    );
  }
}

class PlatformCommissionSummary {
  final double totalPlatformFees;
  final double totalDeliveryFees;
  final double totalVendorEarnings;
  final double thisMonthPlatformFees;
  final int totalTransactions;

  PlatformCommissionSummary({
    required this.totalPlatformFees,
    required this.totalDeliveryFees,
    required this.totalVendorEarnings,
    required this.thisMonthPlatformFees,
    required this.totalTransactions,
  });

  static PlatformCommissionSummary empty() {
    return PlatformCommissionSummary(
      totalPlatformFees: 0.0,
      totalDeliveryFees: 0.0,
      totalVendorEarnings: 0.0,
      thisMonthPlatformFees: 0.0,
      totalTransactions: 0,
    );
  }
}

class PendingPayout {
  final String id;
  final String vendorId;
  final String vendorName;
  final String vendorEmail;
  final double amount;
  final String paymentMethod;
  final String accountDetails;
  final String status;
  final DateTime createdAt;

  PendingPayout({
    required this.id,
    required this.vendorId,
    required this.vendorName,
    required this.vendorEmail,
    required this.amount,
    required this.paymentMethod,
    required this.accountDetails,
    required this.status,
    required this.createdAt,
  });
}