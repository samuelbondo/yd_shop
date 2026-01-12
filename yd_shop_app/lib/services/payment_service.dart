import 'package:supabase_flutter/supabase_flutter.dart';
import 'dart:convert';
import 'dart:io';

class PaymentService {
  static final PaymentService _instance = PaymentService._internal();
  factory PaymentService() => _instance;
  PaymentService._internal();

  final _supabase = Supabase.instance.client;

  // Process payment with proof upload
  Future<PaymentResult> processPayment({
    required String orderId,
    required String userId,
    required double amount,
    required String paymentMethod,
    required List<File> proofImages,
    String? phoneNumber,
    String? transactionId,
  }) async {
    try {
      // Upload proof images
      final imageUrls = <String>[];
      for (int i = 0; i < proofImages.length; i++) {
        final file = proofImages[i];
        final fileName = 'payment_proof_${orderId}_${DateTime.now().millisecondsSinceEpoch}_$i.jpg';
        
        final response = await _supabase.storage
            .from('payment-proofs')
            .upload(fileName, file);

        if (response.isNotEmpty) {
          final publicUrl = _supabase.storage
              .from('payment-proofs')
              .getPublicUrl(fileName);
          imageUrls.add(publicUrl);
        }
      }

      // Create payment record
      final paymentData = {
        'order_id': orderId,
        'user_id': userId,
        'amount': amount,
        'payment_method': paymentMethod,
        'phone_number': phoneNumber,
        'transaction_id': transactionId,
        'proof_image_url': imageUrls.join(','),
        'status': 'uploaded',
        'created_at': DateTime.now().toIso8601String(),
      };

      final paymentResponse = await _supabase
          .from('payments')
          .insert(paymentData)
          .select()
          .single();

      // Update order status
      await _supabase
          .from('orders')
          .update({'payment_status': 'pending_verification'})
          .eq('id', orderId);

      return PaymentResult(
        success: true,
        paymentId: paymentResponse['id'],
        message: 'Payment proof uploaded successfully. Awaiting verification.',
      );
    } catch (e) {
      return PaymentResult(
        success: false,
        message: 'Failed to process payment: ${e.toString()}',
      );
    }
  }

  // Get payment methods
  Future<List<PaymentMethod>> getPaymentMethods() async {
    try {
      final response = await _supabase
          .from('payment_methods')
          .select('*')
          .eq('is_active', true)
          .order('display_order');

      return (response as List<dynamic>).map((data) => PaymentMethod(
        id: data['id'],
        name: data['name'],
        displayName: data['display_name'],
        type: data['type'],
        instructions: data['instructions'],
        accountNumber: data['account_number'],
        accountName: data['account_name'],
        isActive: data['is_active'],
      )).toList();
    } catch (e) {
      return _getDefaultPaymentMethods();
    }
  }

  List<PaymentMethod> _getDefaultPaymentMethods() {
    return [
      PaymentMethod(
        id: 'mtn_momo',
        name: 'MTN MoMo',
        displayName: 'MTN Mobile Money',
        type: 'mobile_money',
        instructions: 'Send money to the number below and upload proof of payment',
        accountNumber: '+250788123456',
        accountName: 'YD Shop',
        isActive: true,
      ),
      PaymentMethod(
        id: 'airtel_money',
        name: 'Airtel Money',
        displayName: 'Airtel Money',
        type: 'mobile_money',
        instructions: 'Send money to the number below and upload proof of payment',
        accountNumber: '+250733123456',
        accountName: 'YD Shop',
        isActive: true,
      ),
    ];
  }

  // Get payment history for user
  Future<List<PaymentHistory>> getPaymentHistory(String userId) async {
    try {
      final response = await _supabase
          .from('payments')
          .select('''
            *,
            orders(order_number, total)
          ''')
          .eq('user_id', userId)
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => PaymentHistory(
        id: data['id'],
        orderId: data['order_id'],
        orderNumber: data['orders']?['order_number'] ?? '',
        amount: data['amount']?.toDouble() ?? 0.0,
        paymentMethod: data['payment_method'] ?? '',
        status: data['status'] ?? 'pending',
        proofImageUrls: data['proof_image_url']?.split(',') ?? [],
        createdAt: DateTime.parse(data['created_at']),
        verifiedAt: data['verified_at'] != null 
            ? DateTime.parse(data['verified_at']) 
            : null,
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Verify payment (admin only)
  Future<bool> verifyPayment(String paymentId, bool approve, {String? notes}) async {
    try {
      final updateData = {
        'status': approve ? 'verified' : 'rejected',
        'verified_at': DateTime.now().toIso8601String(),
        'admin_notes': notes,
      };

      await _supabase
          .from('payments')
          .update(updateData)
          .eq('id', paymentId);

      if (approve) {
        // Get payment details to update order
        final payment = await _supabase
            .from('payments')
            .select('order_id, user_id')
            .eq('id', paymentId)
            .single();

        // Update order status
        await _supabase
            .from('orders')
            .update({
              'payment_status': 'verified',
              'status': 'confirmed',
            })
            .eq('id', payment['order_id']);

        // Send notification to customer
        await _supabase.from('notifications').insert({
          'user_id': payment['user_id'],
          'title': 'Payment Verified',
          'message': 'Your payment has been verified and your order is confirmed!',
          'type': 'payment_update',
        });
      } else {
        // Send rejection notification
        final payment = await _supabase
            .from('payments')
            .select('user_id')
            .eq('id', paymentId)
            .single();

        await _supabase.from('notifications').insert({
          'user_id': payment['user_id'],
          'title': 'Payment Rejected',
          'message': 'Your payment was rejected. Please contact support for assistance.',
          'type': 'payment_update',
        });
      }

      return true;
    } catch (e) {
      return false;
    }
  }

  // Get pending payments for admin
  Future<List<PendingPayment>> getPendingPayments() async {
    try {
      final response = await _supabase
          .from('payments')
          .select('''
            *,
            orders(order_number, total),
            users(full_name, email)
          ''')
          .eq('status', 'uploaded')
          .order('created_at', ascending: false);

      return (response as List<dynamic>).map((data) => PendingPayment(
        id: data['id'],
        orderId: data['order_id'],
        orderNumber: data['orders']?['order_number'] ?? '',
        customerName: data['users']?['full_name'] ?? 'Unknown',
        customerEmail: data['users']?['email'] ?? '',
        amount: data['amount']?.toDouble() ?? 0.0,
        paymentMethod: data['payment_method'] ?? '',
        phoneNumber: data['phone_number'],
        transactionId: data['transaction_id'],
        proofImageUrls: data['proof_image_url']?.split(',') ?? [],
        createdAt: DateTime.parse(data['created_at']),
      )).toList();
    } catch (e) {
      return [];
    }
  }

  // Calculate commission for vendor
  Future<double> calculateVendorCommission(String orderId) async {
    try {
      final order = await _supabase
          .from('orders')
          .select('total')
          .eq('id', orderId)
          .single();

      final total = order['total']?.toDouble() ?? 0.0;
      const commissionRate = 0.15; // 15% platform fee
      
      return total * (1 - commissionRate);
    } catch (e) {
      return 0.0;
    }
  }

  // Process vendor payout
  Future<bool> processVendorPayout({
    required String vendorId,
    required double amount,
    required String paymentMethod,
    required String accountDetails,
  }) async {
    try {
      await _supabase.from('vendor_payouts').insert({
        'vendor_id': vendorId,
        'amount': amount,
        'payment_method': paymentMethod,
        'account_details': accountDetails,
        'status': 'pending',
        'created_at': DateTime.now().toIso8601String(),
      });

      return true;
    } catch (e) {
      return false;
    }
  }
}

class PaymentResult {
  final bool success;
  final String? paymentId;
  final String message;

  PaymentResult({
    required this.success,
    this.paymentId,
    required this.message,
  });
}

class PaymentMethod {
  final String id;
  final String name;
  final String displayName;
  final String type;
  final String instructions;
  final String accountNumber;
  final String accountName;
  final bool isActive;

  PaymentMethod({
    required this.id,
    required this.name,
    required this.displayName,
    required this.type,
    required this.instructions,
    required this.accountNumber,
    required this.accountName,
    required this.isActive,
  });
}

class PaymentHistory {
  final String id;
  final String orderId;
  final String orderNumber;
  final double amount;
  final String paymentMethod;
  final String status;
  final List<String> proofImageUrls;
  final DateTime createdAt;
  final DateTime? verifiedAt;

  PaymentHistory({
    required this.id,
    required this.orderId,
    required this.orderNumber,
    required this.amount,
    required this.paymentMethod,
    required this.status,
    required this.proofImageUrls,
    required this.createdAt,
    this.verifiedAt,
  });
}

class PendingPayment {
  final String id;
  final String orderId;
  final String orderNumber;
  final String customerName;
  final String customerEmail;
  final double amount;
  final String paymentMethod;
  final String? phoneNumber;
  final String? transactionId;
  final List<String> proofImageUrls;
  final DateTime createdAt;

  PendingPayment({
    required this.id,
    required this.orderId,
    required this.orderNumber,
    required this.customerName,
    required this.customerEmail,
    required this.amount,
    required this.paymentMethod,
    this.phoneNumber,
    this.transactionId,
    required this.proofImageUrls,
    required this.createdAt,
  });
}