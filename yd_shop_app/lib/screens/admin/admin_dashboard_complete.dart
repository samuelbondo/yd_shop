import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/admin_service_complete.dart';
import '../../models/admin_models_complete.dart';
import 'user_management_complete.dart';
import 'application_management_complete.dart';
import 'payment_verification_complete.dart';
import 'review_management_complete.dart';

class AdminDashboardComplete extends StatefulWidget {
  final Function(String) onNavigate;

  const AdminDashboardComplete({
    super.key,
    required this.onNavigate,
  });

  @override
  State<AdminDashboardComplete> createState() => _AdminDashboardCompleteState();
}

class _AdminDashboardCompleteState extends State<AdminDashboardComplete> {
  String activeTab = 'overview';
  bool loading = true;
  bool realTimeUpdates = true;
  AdminStats? platformStats;
  List<SecurityAlert> securityAlerts = [];
  SystemHealth systemHealth = SystemHealth(
    database: 'healthy',
    storage: 'healthy',
    api: 'healthy',
    lastCheck: DateTime.now(),
  );
  List<NotificationItem> notifications = [];

  final AdminServiceComplete _adminService = AdminServiceComplete();

  @override
  void initState() {
    super.initState();
    _initializeAdminDashboard();
  }

  Future<void> _initializeAdminDashboard() async {
    await Future.wait([
      _fetchComprehensiveAnalytics(),
      _fetchSecurityAlerts(),
      _checkSystemHealth(),
      _fetchRecentNotifications(),
    ]);
  }

  Future<void> _fetchComprehensiveAnalytics() async {
    setState(() => loading = true);
    try {
      final stats = await _adminService.getComprehensiveAnalytics();
      setState(() => platformStats = stats);
    } catch (e) {
      debugPrint('Error fetching analytics: $e');
    } finally {
      setState(() => loading = false);
    }
  }

  Future<void> _fetchSecurityAlerts() async {
    try {
      final alerts = await _adminService.getSecurityAlerts();
      setState(() => securityAlerts = alerts);
    } catch (e) {
      debugPrint('Error fetching security alerts: $e');
    }
  }

  Future<void> _checkSystemHealth() async {
    try {
      final health = await _adminService.checkSystemHealth();
      setState(() => systemHealth = health);
    } catch (e) {
      debugPrint('Error checking system health: $e');
    }
  }

  Future<void> _fetchRecentNotifications() async {
    try {
      final notifs = await _adminService.getRecentNotifications();
      setState(() => notifications = notifs);
    } catch (e) {
      debugPrint('Error fetching notifications: $e');
    }
  }

  String _formatPrice(double price) {
    return '${price.toStringAsFixed(0)} RWF';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color(0xFFF8FAFC),
              Color(0xFFEBF4FF),
              Color(0xFFE0E7FF),
            ],
          ),
        ),
        child: Column(
          children: [
            // Professional Header
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Color(0xFF1E293B),
                    Color(0xFF1E40AF),
                    Color(0xFF4338CA),
                  ],
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black26,
                    blurRadius: 10,
                    offset: Offset(0, 4),
                  ),
                ],
              ),
              child: SafeArea(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Admin Dashboard',
                              style: TextStyle(
                                fontSize: 24,
                                fontWeight: FontWeight.bold,
                                color: Colors.white,
                              ),
                            ),
                            const Text(
                              'Young Devs Market Administration',
                              style: TextStyle(
                                color: Color(0xFFBFDBFE),
                                fontSize: 14,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Row(
                        children: [
                          IconButton(
                            onPressed: _fetchComprehensiveAnalytics,
                            icon: const Icon(Icons.refresh, color: Colors.white),
                          ),
                          if (platformStats?.pendingPayments != null && platformStats!.pendingPayments > 0)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                              decoration: BoxDecoration(
                                color: Colors.orange.withOpacity(0.2),
                                borderRadius: BorderRadius.circular(20),
                                border: Border.all(color: Colors.orange.withOpacity(0.3)),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.warning, color: Colors.orange, size: 16),
                                  const SizedBox(width: 4),
                                  Text(
                                    '${platformStats!.pendingPayments} pending',
                                    style: const TextStyle(
                                      color: Colors.orange,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w500,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                            decoration: BoxDecoration(
                              color: Colors.green.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(20),
                              border: Border.all(color: Colors.green.withOpacity(0.3)),
                            ),
                            child: const Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(Icons.circle, color: Colors.green, size: 8),
                                SizedBox(width: 4),
                                Text(
                                  'System Online',
                                  style: TextStyle(
                                    color: Colors.green,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    // Professional Navigation
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.95),
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(color: Colors.white.withOpacity(0.2)),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.1),
                            blurRadius: 20,
                            offset: const Offset(0, 8),
                          ),
                        ],
                      ),
                      child: GridView.count(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        crossAxisCount: 4,
                        childAspectRatio: 0.9,
                        crossAxisSpacing: 8,
                        mainAxisSpacing: 8,
                        children: [
                          _buildNavButton('overview', 'Overview', Icons.bar_chart, Colors.blue),
                          _buildNavButton('users', 'Users', Icons.people, Colors.purple),
                          _buildNavButton('vendors', 'Vendors', Icons.store, Colors.orange, badge: platformStats?.pendingVendorApps),
                          _buildNavButton('products', 'Products', Icons.inventory, Colors.indigo),
                          _buildNavButton('orders', 'Orders', Icons.shopping_cart, Colors.green),
                          _buildNavButton('payments', 'Payments', Icons.payment, Colors.teal, badge: platformStats?.pendingPayments),
                          _buildNavButton('payment-mgmt', 'Pay-Mgmt', Icons.credit_card, Colors.green),
                          _buildNavButton('vendor-analytics', 'V-Analytics', Icons.trending_up, Colors.cyan),
                          _buildNavButton('multi-vendor', 'M-Orders', Icons.visibility, Colors.pink),
                          _buildNavButton('vendor-commission', 'V-Commission', Icons.credit_card, Colors.indigo),
                          _buildNavButton('deliveries', 'Delivery', Icons.local_shipping, Colors.teal),
                          _buildNavButton('reviews', 'Reviews', Icons.star, Colors.amber),
                          _buildNavButton('analytics', 'Analytics', Icons.trending_up, Colors.cyan),
                          _buildNavButton('notifications', 'Notifications', Icons.notifications, Colors.red),
                          _buildNavButton('testimonials', 'Testimonials', Icons.star_border, Colors.yellow),
                          _buildNavButton('feedback', 'Feedback', Icons.message, Colors.indigo),
                          _buildNavButton('settings', 'Settings', Icons.settings, Colors.grey),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),
                    // Content based on active tab
                    _buildTabContent(),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNavButton(String id, String label, IconData icon, Color color, {int? badge}) {
    final isActive = activeTab == id;
    return GestureDetector(
      onTap: () => setState(() => activeTab = id),
      child: Container(
        decoration: BoxDecoration(
          gradient: isActive
              ? LinearGradient(
                  colors: [color, color.withOpacity(0.8)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                )
              : null,
          color: isActive ? null : Colors.transparent,
          borderRadius: BorderRadius.circular(16),
          boxShadow: isActive
              ? [
                  BoxShadow(
                    color: color.withOpacity(0.3),
                    blurRadius: 8,
                    offset: const Offset(0, 4),
                  ),
                ]
              : null,
        ),
        child: Stack(
          children: [
            Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    icon,
                    size: 20,
                    color: isActive ? Colors.white : Colors.grey[700],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    label,
                    style: TextStyle(
                      fontSize: 10,
                      fontWeight: FontWeight.w600,
                      color: isActive ? Colors.white : Colors.grey[700],
                    ),
                    textAlign: TextAlign.center,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            if (badge != null && badge > 0)
              Positioned(
                top: 4,
                right: 4,
                child: Container(
                  padding: const EdgeInsets.all(2),
                  decoration: const BoxDecoration(
                    color: Colors.red,
                    shape: BoxShape.circle,
                  ),
                  constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                  child: Text(
                    badge > 9 ? '9+' : badge.toString(),
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 8,
                      fontWeight: FontWeight.bold,
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildTabContent() {
    switch (activeTab) {
      case 'overview':
        return _buildOverviewTab();
      case 'users':
        return const UserManagementScreenComplete();
      case 'vendors':
        return const ApplicationManagementScreenComplete();
      case 'products':
        return const ProductManagementScreen();
      case 'orders':
        return const OrderManagementScreen();
      case 'payments':
        return const PaymentVerificationScreenComplete();
      case 'deliveries':
        return const DeliveryManagementScreen();
      case 'reviews':
        return const ReviewManagementScreenComplete();
      case 'analytics':
        return const AnalyticsScreen();
      case 'notifications':
        return const NotificationMetricsScreen();
      case 'testimonials':
        return const TestimonialManagementScreen();
      case 'settings':
        return const SystemSettingsScreen();
      case 'vendor-analytics':
        return const VendorAnalyticsScreen();
      case 'multi-vendor':
        return const MultiVendorOrderViewScreen();
      case 'vendor-commission':
        return const VendorCommissionManagementScreen();
      case 'payment-mgmt':
        return const PaymentManagementScreen();
      case 'feedback':
        return const FeedbackManagementScreen();
      default:
        return _buildOverviewTab();
    }
  }

  Widget _buildOverviewTab() {
    if (loading) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading dashboard...'),
          ],
        ),
      );
    }

    return Column(
      children: [
        // Professional Stats Cards
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 2,
          childAspectRatio: 1.5,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          children: [
            _buildStatCard(
              'Total Users',
              platformStats?.totalUsers.toString() ?? '0',
              Icons.people,
              Colors.blue,
              '+12%',
            ),
            _buildStatCard(
              'Active Vendors',
              platformStats?.totalVendors.toString() ?? '0',
              Icons.store,
              Colors.green,
              '+8%',
            ),
            _buildStatCard(
              'Total Orders',
              platformStats?.totalOrders.toString() ?? '0',
              Icons.shopping_cart,
              Colors.purple,
              '+15%',
            ),
            _buildStatCard(
              'Total Revenue',
              _formatPrice(platformStats?.totalRevenue ?? 0),
              Icons.attach_money,
              Colors.orange,
              '+22%',
            ),
          ],
        ),
        const SizedBox(height: 24),
        // Additional Stats Row
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 2,
          childAspectRatio: 1.5,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          children: [
            _buildStatCard(
              'Total Products',
              platformStats?.totalProducts.toString() ?? '0',
              Icons.inventory,
              Colors.indigo,
              null,
            ),
            _buildStatCard(
              'Active Riders',
              platformStats?.totalRiders.toString() ?? '0',
              Icons.local_shipping,
              Colors.teal,
              null,
            ),
            _buildStatCard(
              'Active Deliveries',
              platformStats?.activeDeliveries.toString() ?? '0',
              Icons.location_on,
              Colors.red,
              null,
            ),
            _buildStatCard(
              'Pending Actions',
              ((platformStats?.pendingPayments ?? 0) + 
               (platformStats?.pendingVendorApps ?? 0) + 
               (platformStats?.pendingRiderApps ?? 0)).toString(),
              Icons.pending_actions,
              Colors.amber,
              null,
            ),
          ],
        ),
        const SizedBox(height: 24),
        // Quick Actions
        Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [Colors.white, Colors.grey[50]!],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.grey.withOpacity(0.2)),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.05),
                blurRadius: 20,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Quick Actions',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 16),
              GridView.count(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisCount: 2,
                childAspectRatio: 1.8,
                crossAxisSpacing: 16,
                mainAxisSpacing: 16,
                children: [
                  _buildQuickActionCard(
                    'Verify Payments',
                    '${platformStats?.pendingPayments ?? 0} pending verifications',
                    Icons.payment,
                    Colors.green,
                    () => setState(() => activeTab = 'payments'),
                  ),
                  _buildQuickActionCard(
                    'Manage Users',
                    '${platformStats?.totalUsers ?? 0} total users',
                    Icons.people,
                    Colors.blue,
                    () => setState(() => activeTab = 'users'),
                  ),
                  _buildQuickActionCard(
                    'Vendor Applications',
                    '${platformStats?.pendingVendorApps ?? 0} pending approvals',
                    Icons.store,
                    Colors.purple,
                    () => setState(() => activeTab = 'vendors'),
                  ),
                  _buildQuickActionCard(
                    'Manage Products',
                    '${platformStats?.totalProducts ?? 0} total products',
                    Icons.inventory,
                    Colors.indigo,
                    () => setState(() => activeTab = 'products'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color color, String? change) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [Colors.white, color.withOpacity(0.05)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withOpacity(0.1)),
        boxShadow: [
          BoxShadow(
            color: color.withOpacity(0.1),
            blurRadius: 8,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [color, color.withOpacity(0.8)],
                  ),
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: [
                    BoxShadow(
                      color: color.withOpacity(0.3),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Icon(icon, color: Colors.white, size: 20),
              ),
              if (change != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.green.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(
                    change,
                    style: const TextStyle(
                      color: Colors.green,
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
            ],
          ),
          const Spacer(),
          Text(
            value,
            style: const TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Colors.black87,
            ),
          ),
          Text(
            title,
            style: TextStyle(
              color: Colors.grey[600],
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickActionCard(String title, String subtitle, IconData icon, Color color, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [Colors.white, color.withOpacity(0.05)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: color.withOpacity(0.1)),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.1),
              blurRadius: 8,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 32),
            const Spacer(),
            Text(
              title,
              style: const TextStyle(
                fontWeight: FontWeight.w600,
                color: Colors.black87,
                fontSize: 14,
              ),
            ),
            Text(
              subtitle,
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// Placeholder screens - these will be implemented separately
class UserManagementScreen extends StatelessWidget {
  const UserManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('User Management'));
}

class VendorApplicationManagementScreen extends StatelessWidget {
  const VendorApplicationManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Vendor Applications'));
}

class ProductManagementScreen extends StatelessWidget {
  const ProductManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Product Management'));
}

class OrderManagementScreen extends StatelessWidget {
  const OrderManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Order Management'));
}

class PaymentVerificationScreen extends StatelessWidget {
  const PaymentVerificationScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Payment Verification'));
}

class DeliveryManagementScreen extends StatelessWidget {
  const DeliveryManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Delivery Management'));
}

class ReviewManagementScreen extends StatelessWidget {
  const ReviewManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Review Management'));
}

class AnalyticsScreen extends StatelessWidget {
  const AnalyticsScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Analytics'));
}

class NotificationMetricsScreen extends StatelessWidget {
  const NotificationMetricsScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Notifications'));
}

class TestimonialManagementScreen extends StatelessWidget {
  const TestimonialManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Testimonials'));
}

class SystemSettingsScreen extends StatelessWidget {
  const SystemSettingsScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('System Settings'));
}

class VendorAnalyticsScreen extends StatelessWidget {
  const VendorAnalyticsScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Vendor Analytics'));
}

class MultiVendorOrderViewScreen extends StatelessWidget {
  const MultiVendorOrderViewScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Multi-Vendor Orders'));
}

class VendorCommissionManagementScreen extends StatelessWidget {
  const VendorCommissionManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Vendor Commission'));
}

class PaymentManagementScreen extends StatelessWidget {
  const PaymentManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Payment Management'));
}

class FeedbackManagementScreen extends StatelessWidget {
  const FeedbackManagementScreen({super.key});
  @override
  Widget build(BuildContext context) => const Center(child: Text('Feedback Management'));
}