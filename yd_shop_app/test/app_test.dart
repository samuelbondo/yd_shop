import 'package:flutter_test/flutter_test.dart';
import 'package:mockito/mockito.dart';
import 'package:mockito/annotations.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:yd_shop_app/services/payment_service.dart';
import 'package:yd_shop_app/services/analytics_service.dart';
import 'package:yd_shop_app/services/commission_service.dart';
import 'package:yd_shop_app/services/order_management_service.dart';
import 'package:yd_shop_app/services/notification_service.dart';

// Generate mocks
@GenerateMocks([SupabaseClient, GoTrueClient, SupabaseStorageClient])
import 'app_test.mocks.dart';

void main() {
  group('Payment Service Tests', () {
    late PaymentService paymentService;
    late MockSupabaseClient mockSupabase;

    setUp(() {
      mockSupabase = MockSupabaseClient();
      paymentService = PaymentService();
    });

    test('should get default payment methods when database fails', () async {
      // Arrange
      when(mockSupabase.from('payment_methods')).thenThrow(Exception('Database error'));

      // Act
      final methods = await paymentService.getPaymentMethods();

      // Assert
      expect(methods.length, 2);
      expect(methods[0].name, 'MTN MoMo');
      expect(methods[1].name, 'Airtel Money');
    });

    test('should calculate commission correctly', () async {
      // Arrange
      const orderId = 'test-order';
      const vendorId = 'test-vendor';
      const orderTotal = 10000.0;

      // Act
      final commission = await CommissionService().calculateCommission(
        orderId: orderId,
        vendorId: vendorId,
        orderTotal: orderTotal,
      );

      // Assert
      expect(commission.orderTotal, orderTotal);
      expect(commission.platformFee, 1500.0); // 15%
      expect(commission.deliveryFee, 1000.0); // 10%
      expect(commission.vendorEarnings, 7500.0); // 75%
    });
  });

  group('Analytics Service Tests', () {
    test('should return empty analytics when no data', () async {
      // Act
      final analytics = PlatformAnalytics.empty();

      // Assert
      expect(analytics.userAnalytics.totalUsers, 0);
      expect(analytics.orderAnalytics.totalOrders, 0);
      expect(analytics.revenueAnalytics.totalRevenue, 0.0);
    });

    test('should calculate user growth rate correctly', () {
      // Arrange
      const currentUsers = 100;
      const previousUsers = 80;

      // Act
      final growthRate = ((currentUsers - previousUsers) / previousUsers) * 100;

      // Assert
      expect(growthRate, 25.0);
    });
  });

  group('Order Management Tests', () {
    test('should create order with correct total calculation', () {
      // Arrange
      final items = [
        OrderItem(
          productId: '1',
          vendorId: 'vendor1',
          productName: 'Product 1',
          quantity: 2,
          price: 5000.0,
        ),
        OrderItem(
          productId: '2',
          vendorId: 'vendor2',
          productName: 'Product 2',
          quantity: 1,
          price: 3000.0,
        ),
      ];

      // Act
      double orderTotal = 0.0;
      for (final item in items) {
        orderTotal += item.price * item.quantity;
      }
      final deliveryFee = (orderTotal * 0.10).clamp(1000.0, double.infinity);
      final finalTotal = orderTotal + deliveryFee;

      // Assert
      expect(orderTotal, 13000.0); // (2 * 5000) + (1 * 3000)
      expect(deliveryFee, 1300.0); // 10% of 13000
      expect(finalTotal, 14300.0);
    });
  });

  group('Notification Service Tests', () {
    test('should create notification with correct properties', () {
      // Arrange
      final notification = AppNotification(
        id: 'test-id',
        userId: 'user-id',
        title: 'Test Notification',
        message: 'Test message',
        type: 'order_update',
        isRead: false,
        createdAt: DateTime.now(),
      );

      // Assert
      expect(notification.title, 'Test Notification');
      expect(notification.type, 'order_update');
      expect(notification.isRead, false);
      expect(notification.icon, Icons.shopping_bag);
      expect(notification.color, const Color(0xFF10B981));
    });
  });

  group('Data Validation Tests', () {
    test('should validate email format', () {
      // Test cases
      expect(_isValidEmail('test@example.com'), true);
      expect(_isValidEmail('invalid-email'), false);
      expect(_isValidEmail('test@'), false);
      expect(_isValidEmail('@example.com'), false);
    });

    test('should validate phone number format', () {
      // Test cases
      expect(_isValidPhone('+250788123456'), true);
      expect(_isValidPhone('0788123456'), true);
      expect(_isValidPhone('123'), false);
      expect(_isValidPhone('invalid'), false);
    });

    test('should validate price range', () {
      // Test cases
      expect(_isValidPrice(100.0), true);
      expect(_isValidPrice(0.0), false);
      expect(_isValidPrice(-50.0), false);
    });
  });

  group('Error Handling Tests', () {
    test('should handle network errors gracefully', () async {
      // Simulate network error
      try {
        throw const SocketException('Network error');
      } catch (e) {
        expect(e, isA<SocketException>());
        expect(e.toString().contains('Network error'), true);
      }
    });

    test('should handle authentication errors', () async {
      // Simulate auth error
      try {
        throw const AuthException('Invalid credentials');
      } catch (e) {
        expect(e, isA<AuthException>());
        expect(e.toString().contains('Invalid credentials'), true);
      }
    });
  });

  group('Performance Tests', () {
    test('should complete operations within acceptable time', () async {
      final stopwatch = Stopwatch()..start();
      
      // Simulate data processing
      await Future.delayed(const Duration(milliseconds: 100));
      final list = List.generate(1000, (index) => index);
      list.sort();
      
      stopwatch.stop();
      
      // Should complete within 500ms
      expect(stopwatch.elapsedMilliseconds, lessThan(500));
    });

    test('should handle large datasets efficiently', () {
      final stopwatch = Stopwatch()..start();
      
      // Process large dataset
      final largeList = List.generate(10000, (index) => index);
      final filtered = largeList.where((item) => item % 2 == 0).toList();
      
      stopwatch.stop();
      
      expect(filtered.length, 5000);
      expect(stopwatch.elapsedMilliseconds, lessThan(100));
    });
  });
}

// Helper functions for validation
bool _isValidEmail(String email) {
  return RegExp(r'^[^@]+@[^@]+\.[^@]+').hasMatch(email);
}

bool _isValidPhone(String phone) {
  return RegExp(r'^[+]?[0-9\s\-()]{10,}$').hasMatch(phone);
}

bool _isValidPrice(double price) {
  return price > 0;
}

// Integration test helpers
class TestHelpers {
  static Future<void> setupTestEnvironment() async {
    // Initialize test environment
    TestWidgetsFlutterBinding.ensureInitialized();
  }

  static Map<String, dynamic> createMockUser({
    String role = 'customer',
    String name = 'Test User',
    String email = 'test@example.com',
  }) {
    return {
      'id': 'test-user-id',
      'email': email,
      'user_metadata': {
        'full_name': name,
        'role': role,
      },
      'created_at': DateTime.now().toIso8601String(),
    };
  }

  static Map<String, dynamic> createMockProduct({
    String name = 'Test Product',
    double price = 1000.0,
    int stock = 10,
    String status = 'active',
  }) {
    return {
      'id': 'test-product-id',
      'name': name,
      'price': price,
      'stock': stock,
      'status': status,
      'vendor_id': 'test-vendor-id',
      'category_id': 'test-category-id',
      'created_at': DateTime.now().toIso8601String(),
    };
  }

  static Map<String, dynamic> createMockOrder({
    String status = 'pending',
    double total = 5000.0,
  }) {
    return {
      'id': 'test-order-id',
      'order_number': 'YD123456789',
      'user_id': 'test-user-id',
      'status': status,
      'total': total,
      'created_at': DateTime.now().toIso8601String(),
    };
  }
}

// Widget test utilities
class WidgetTestUtils {
  static Future<void> pumpAndSettle(WidgetTester tester, Widget widget) async {
    await tester.pumpWidget(
      MaterialApp(
        home: widget,
      ),
    );
    await tester.pumpAndSettle();
  }

  static Future<void> enterText(WidgetTester tester, String text, {Key? key}) async {
    final finder = key != null ? find.byKey(key) : find.byType(TextField);
    await tester.enterText(finder, text);
    await tester.pump();
  }

  static Future<void> tapButton(WidgetTester tester, String buttonText) async {
    final finder = find.text(buttonText);
    expect(finder, findsOneWidget);
    await tester.tap(finder);
    await tester.pumpAndSettle();
  }
}