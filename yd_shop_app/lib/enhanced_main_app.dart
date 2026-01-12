import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'services/realtime_service.dart';
import 'services/notification_service.dart';
import 'screens/public/home_screen.dart';
import 'screens/auth/auth_screen.dart';
import 'screens/customer/enhanced_customer_dashboard.dart';
import 'screens/vendor/enhanced_vendor_dashboard.dart';
import 'screens/admin/enhanced_admin_dashboard.dart';
import 'screens/rider/rider_dashboard_screen.dart';
import 'screens/customer/help_center_screen.dart';
import 'screens/vendor/become_vendor_screen.dart';
import 'screens/rider/become_rider_screen.dart';
import 'screens/customer/cart_screen.dart';
import 'dart:async';

class AppNotification {
  final String id;
  final String title;
  final String message;
  final String type;
  final DateTime createdAt;
  final bool isRead;

  AppNotification({
    required this.id,
    required this.title,
    required this.message,
    required this.type,
    required this.createdAt,
    this.isRead = false,
  });
}

class EnhancedMainApp extends StatefulWidget {
  const EnhancedMainApp({super.key});

  @override
  State<EnhancedMainApp> createState() => _EnhancedMainAppState();
}

class _EnhancedMainAppState extends State<EnhancedMainApp> with WidgetsBindingObserver {
  String _currentPage = 'home';
  User? _currentUser;
  final RealtimeService _realtimeService = RealtimeService();
  final NotificationService _notificationService = NotificationService();
  final List<AppNotification> _activeNotifications = [];
  StreamSubscription? _notificationSubscription;
  StreamSubscription? _authSubscription;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _initializeApp();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _notificationSubscription?.cancel();
    _authSubscription?.cancel();
    _realtimeService.dispose();
    _notificationService.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    super.didChangeAppLifecycleState(state);
    
    switch (state) {
      case AppLifecycleState.resumed:
        // App is in foreground, reconnect real-time services
        if (_currentUser != null) {
          _setupUserServices(_currentUser!);
        }
        break;
      case AppLifecycleState.paused:
        // App is in background, can reduce real-time activity
        break;
      case AppLifecycleState.detached:
        // App is being terminated
        _cleanupServices();
        break;
      default:
        break;
    }
  }

  Future<void> _initializeApp() async {
    // Listen to auth state changes
    _authSubscription = Supabase.instance.client.auth.onAuthStateChange.listen((data) {
      final user = data.session?.user;
      setState(() {
        _currentUser = user;
      });

      if (user != null) {
        _setupUserServices(user);
        _navigateBasedOnRole(user);
      } else {
        _cleanupServices();
        _navigateToPage('home');
      }
    });

    // Setup notification listener
    _notificationSubscription = _notificationService.notificationStream.listen((notification) {
      _showInAppNotification(notification);
    });

    // Check initial auth state
    final session = Supabase.instance.client.auth.currentSession;
    if (session?.user != null) {
      setState(() {
        _currentUser = session!.user;
      });
      _setupUserServices(session!.user);
      _navigateBasedOnRole(session.user);
    }
  }

  void _setupUserServices(User user) {
    // Setup real-time subscriptions based on user role
    final userRole = user.userMetadata?['role'] ?? 'customer';
    
    // Subscribe to user-specific notifications
    _notificationService.subscribeToUserNotifications(user.id);
    
    // Setup role-specific real-time subscriptions
    switch (userRole) {
      case 'customer':
        _realtimeService.subscribeToCustomerOrders(user.id, (update) {
          _handleOrderUpdate(update);
        });
        break;
      case 'vendor':
        _realtimeService.subscribeToVendorOrders(user.id, (update) {
          _handleVendorOrderUpdate(update);
        });
        break;
      case 'admin':
        // Admin gets all updates
        break;
      case 'rider':
        // Setup rider-specific subscriptions
        break;
    }
  }

  void _cleanupServices() {
    if (_currentUser != null) {
      _realtimeService.unsubscribeFromUser(_currentUser!.id);
      _notificationService.unsubscribe(_currentUser!.id);
    }
  }

  void _navigateBasedOnRole(User user) {
    final userRole = user.userMetadata?['role'] ?? 'customer';
    
    switch (userRole) {
      case 'admin':
        _navigateToPage('admin-dashboard');
        break;
      case 'vendor':
        _navigateToPage('vendor-dashboard');
        break;
      case 'rider':
        _navigateToPage('rider-dashboard');
        break;
      case 'customer':
      default:
        _navigateToPage('customer-dashboard');
        break;
    }
  }

  void _handleOrderUpdate(Map<String, dynamic> update) {
    // Handle customer order updates
    final event = update['event'];
    final data = update['data'];
    
    if (event == 'UPDATE' && data != null) {
      final status = data['status'];
      final orderNumber = data['order_number'];
      
      // Show notification for important status changes
      final importantStatuses = ['confirmed', 'out_for_delivery', 'delivered'];
      if (importantStatuses.contains(status)) {
        _notificationService.sendOrderUpdateNotification(
          userId: _currentUser!.id,
          orderId: data['id'],
          orderNumber: orderNumber,
          status: status,
        );
      }
    }
  }

  void _handleVendorOrderUpdate(Map<String, dynamic> update) {
    // Handle vendor order updates
    final event = update['event'];
    final data = update['data'];
    
    if (event == 'INSERT' && data != null) {
      // New order for vendor
      _notificationService.sendNotification(
        userId: _currentUser!.id,
        title: 'New Order Received!',
        message: 'You have received a new order. Check your dashboard for details.',
        type: 'order_update',
      );
    }
  }

  void _showInAppNotification(AppNotification notification) {
    setState(() {
      _activeNotifications.add(notification);
    });

    // Auto-remove after 5 seconds
    Timer(const Duration(seconds: 5), () {
      setState(() {
        _activeNotifications.remove(notification);
      });
    });
  }

  void _navigateToPage(String page) {
    setState(() {
      _currentPage = page;
    });
  }

  Widget _getCurrentPage() {
    switch (_currentPage) {
      case 'home':
        return HomeScreen(onNavigate: _navigateToPage);
      case 'auth':
        return AuthScreen(onNavigate: _navigateToPage);
      case 'customer-dashboard':
        return EnhancedCustomerDashboard(onNavigate: _navigateToPage);
      case 'vendor-dashboard':
        return EnhancedVendorDashboard(onNavigate: _navigateToPage);
      case 'admin-dashboard':
        return EnhancedAdminDashboard(onNavigate: _navigateToPage);
      case 'rider-dashboard':
        return RiderDashboardScreen(onNavigate: _navigateToPage);
      case 'help':
        return HelpCenterScreen(onNavigate: _navigateToPage);
      case 'become-vendor':
        return BecomeVendorScreen(onNavigate: _navigateToPage);
      case 'become-rider':
        return BecomeRiderScreen(onNavigate: _navigateToPage);
      case 'cart':
        return CartScreen(onNavigate: _navigateToPage);
      default:
        return HomeScreen(onNavigate: _navigateToPage);
    }
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'YD Shop',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        primarySwatch: Colors.blue,
        fontFamily: 'Inter',
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF3B82F6),
          brightness: Brightness.light,
        ),
        appBarTheme: const AppBarTheme(
          elevation: 0,
          centerTitle: true,
          backgroundColor: Colors.transparent,
          foregroundColor: Color(0xFF111827),
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            elevation: 0,
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
        ),
        cardTheme: CardThemeData(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          color: Colors.white,
        ),
        inputDecorationTheme: InputDecorationTheme(
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFFE5E7EB)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFF3B82F6), width: 2),
          ),
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        ),
      ),
      home: Scaffold(
        body: Stack(
          children: [
            _getCurrentPage(),
            
            // In-app notifications overlay
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: SafeArea(
                child: Column(
                  children: _activeNotifications.map((notification) {
                    return InAppNotificationWidget(
                      notification: notification,
                      onDismiss: () {
                        setState(() {
                          _activeNotifications.remove(notification);
                        });
                      },
                      onTap: () {
                        // Handle notification tap
                        _notificationService.markAsRead(notification.id);
                        setState(() {
                          _activeNotifications.remove(notification);
                        });
                        
                        // Navigate based on notification type
                        _handleNotificationTap(notification);
                      },
                    );
                  }).toList(),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _handleNotificationTap(AppNotification notification) {
    switch (notification.type) {
      case 'order_update':
        if (_currentUser?.userMetadata?['role'] == 'customer') {
          _navigateToPage('customer-dashboard');
        } else if (_currentUser?.userMetadata?['role'] == 'vendor') {
          _navigateToPage('vendor-dashboard');
        }
        break;
      case 'payment_update':
        if (_currentUser?.userMetadata?['role'] == 'customer') {
          _navigateToPage('customer-dashboard');
        } else if (_currentUser?.userMetadata?['role'] == 'admin') {
          _navigateToPage('admin-dashboard');
        }
        break;
      case 'application_update':
        if (_currentUser?.userMetadata?['role'] == 'admin') {
          _navigateToPage('admin-dashboard');
        }
        break;
      default:
        // Default navigation
        break;
    }
  }
}

// Enhanced theme data
class AppTheme {
  static ThemeData get lightTheme {
    return ThemeData(
      primarySwatch: Colors.blue,
      fontFamily: 'Inter',
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF3B82F6),
        brightness: Brightness.light,
      ),
      appBarTheme: const AppBarTheme(
        elevation: 0,
        centerTitle: true,
        backgroundColor: Colors.transparent,
        foregroundColor: Color(0xFF111827),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        color: Colors.white,
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFFE5E7EB)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFF3B82F6), width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
    );
  }

  static ThemeData get darkTheme {
    return ThemeData(
      primarySwatch: Colors.blue,
      fontFamily: 'Inter',
      useMaterial3: true,
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF3B82F6),
        brightness: Brightness.dark,
      ),
      scaffoldBackgroundColor: const Color(0xFF111827),
      appBarTheme: const AppBarTheme(
        elevation: 0,
        centerTitle: true,
        backgroundColor: Colors.transparent,
        foregroundColor: Colors.white,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
        ),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
        color: const Color(0xFF1F2937),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFF374151)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: Color(0xFF3B82F6), width: 2),
        ),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      ),
    );
  }
}

class InAppNotificationWidget extends StatelessWidget {
  final AppNotification notification;
  final VoidCallback onDismiss;
  final VoidCallback onTap;

  const InAppNotificationWidget({
    super.key,
    required this.notification,
    required this.onDismiss,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.all(8),
      child: Material(
        elevation: 4,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12),
          child: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFF3B82F6), width: 2),
            ),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: const BoxDecoration(
                    color: Color(0xFF3B82F6),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.notifications,
                    color: Colors.white,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        notification.title,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        notification.message,
                        style: const TextStyle(
                          fontSize: 12,
                          color: Color(0xFF6B7280),
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: onDismiss,
                  icon: const Icon(
                    Icons.close,
                    size: 18,
                    color: Color(0xFF6B7280),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}