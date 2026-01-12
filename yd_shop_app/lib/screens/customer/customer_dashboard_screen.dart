import 'package:flutter/material.dart';
import '../../services/customer_dashboard_service.dart';
import '../../models/customer_models.dart';
import 'customer_orders_screen.dart';
import 'customer_reviews_screen.dart';
import 'customer_payments_screen.dart';
import 'customer_notifications_screen.dart';
import 'customer_profile_screen.dart';

class CustomerDashboardScreen extends StatefulWidget {
  final VoidCallback? onNavigateToShop;

  const CustomerDashboardScreen({Key? key, this.onNavigateToShop}) : super(key: key);

  @override
  _CustomerDashboardScreenState createState() => _CustomerDashboardScreenState();
}

class _CustomerDashboardScreenState extends State<CustomerDashboardScreen> {
  String _activeTab = 'overview';
  CustomerStats? _customerStats;
  List<CustomerOrder> _recentOrders = [];
  List<ReviewableProduct> _reviewableProducts = [];
  List<CustomerNotification> _notifications = [];
  bool _loading = true;
  int _unreadCount = 0;

  @override
  void initState() {
    super.initState();
    _initializeCustomerDashboard();
  }

  Future<void> _initializeCustomerDashboard() async {
    try {
      final userId = 'current_user_id'; // Get from auth service
      
      final futures = await Future.wait([
        CustomerDashboardService.getCustomerStats(userId),
        CustomerDashboardService.getCustomerOrders(userId),
        CustomerDashboardService.getReviewableProducts(userId),
        CustomerDashboardService.getNotifications(userId),
      ]);

      setState(() {
        _customerStats = futures[0] as CustomerStats;
        _recentOrders = futures[1] as List<CustomerOrder>;
        _reviewableProducts = futures[2] as List<ReviewableProduct>;
        _notifications = futures[3] as List<CustomerNotification>;
        _unreadCount = _notifications.where((n) => !n.isRead).length;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load dashboard: $e')),
      );
    }
  }

  String _formatPrice(double price) {
    return 'RWF ${price.toStringAsFixed(0)}';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Colors.slate.shade50, Colors.blue.shade50, Colors.indigo.shade50],
          ),
        ),
        child: Column(
          children: [
            _buildHeader(),
            _buildNavigation(),
            Expanded(child: _buildContent()),
          ],
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [Colors.indigo.shade600, Colors.purple.shade600, Colors.pink.shade600],
        ),
      ),
      child: SafeArea(
        child: Padding(
          padding: EdgeInsets.all(20),
          child: Row(
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.2),
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.white.withOpacity(0.3), width: 2),
                ),
                child: Icon(Icons.person, color: Colors.white, size: 30),
              ),
              SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Welcome back!',
                      style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                    ),
                    Text(
                      'Customer Name', // Get from auth
                      style: TextStyle(
                        fontSize: 16,
                        color: Colors.white.withOpacity(0.8),
                      ),
                    ),
                    Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            color: Colors.green.shade400,
                            shape: BoxShape.circle,
                          ),
                        ),
                        SizedBox(width: 8),
                        Text(
                          'Customer Account',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.7),
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Row(
                children: [
                  IconButton(
                    onPressed: _initializeCustomerDashboard,
                    icon: Icon(Icons.refresh, color: Colors.white),
                    style: IconButton.styleFrom(
                      backgroundColor: Colors.white.withOpacity(0.2),
                    ),
                  ),
                  SizedBox(width: 8),
                  ElevatedButton.icon(
                    onPressed: widget.onNavigateToShop,
                    icon: Icon(Icons.shopping_bag),
                    label: Text('Shop Now'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white.withOpacity(0.2),
                      foregroundColor: Colors.white,
                    ),
                  ),
                  if (_unreadCount > 0) ...[
                    SizedBox(width: 8),
                    Stack(
                      children: [
                        IconButton(
                          onPressed: () => setState(() => _activeTab = 'notifications'),
                          icon: Icon(Icons.notifications, color: Colors.white),
                          style: IconButton.styleFrom(
                            backgroundColor: Colors.orange.shade500.withOpacity(0.9),
                          ),
                        ),
                        Positioned(
                          top: 0,
                          right: 0,
                          child: Container(
                            padding: EdgeInsets.all(4),
                            decoration: BoxDecoration(
                              color: Colors.red.shade500,
                              shape: BoxShape.circle,
                            ),
                            child: Text(
                              _unreadCount > 9 ? '9+' : '$_unreadCount',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildNavigation() {
    final tabs = [
      {'id': 'overview', 'label': 'Overview', 'icon': Icons.trending_up, 'color': Colors.blue},
      {'id': 'orders', 'label': 'Orders', 'icon': Icons.inventory, 'badge': _customerStats?.pendingOrders, 'color': Colors.green},
      {'id': 'reviews', 'label': 'Reviews', 'icon': Icons.star, 'color': Colors.orange},
      {'id': 'payments', 'label': 'Payments', 'icon': Icons.payment, 'color': Colors.purple},
      {'id': 'notifications', 'label': 'Alerts', 'icon': Icons.notifications, 'badge': _unreadCount, 'color': Colors.red},
      {'id': 'profile', 'label': 'Profile', 'icon': Icons.person, 'color': Colors.indigo},
    ];

    return Container(
      margin: EdgeInsets.all(16),
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.95),
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: Colors.white.withOpacity(0.2)),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 20)],
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: tabs.map((tab) {
            final isActive = _activeTab == tab['id'];
            return GestureDetector(
              onTap: () => setState(() => _activeTab = tab['id'] as String),
              child: Container(
                margin: EdgeInsets.only(right: 8),
                padding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  gradient: isActive
                      ? LinearGradient(colors: [(tab['color'] as Color).shade500, (tab['color'] as Color).shade700])
                      : null,
                  color: isActive ? null : Colors.transparent,
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: isActive
                      ? [BoxShadow(color: Colors.black.withOpacity(0.2), blurRadius: 8)]
                      : null,
                ),
                child: Stack(
                  children: [
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          tab['icon'] as IconData,
                          color: isActive ? Colors.white : Colors.grey.shade700,
                          size: 20,
                        ),
                        SizedBox(width: 8),
                        Text(
                          tab['label'] as String,
                          style: TextStyle(
                            color: isActive ? Colors.white : Colors.grey.shade700,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                    if (tab['badge'] != null && (tab['badge'] as int) > 0)
                      Positioned(
                        top: -8,
                        right: -8,
                        child: Container(
                          padding: EdgeInsets.all(4),
                          decoration: BoxDecoration(
                            color: Colors.red.shade500,
                            shape: BoxShape.circle,
                          ),
                          constraints: BoxConstraints(minWidth: 20, minHeight: 20),
                          child: Text(
                            '${tab['badge']}',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 12,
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
          }).toList(),
        ),
      ),
    );
  }

  Widget _buildContent() {
    if (_loading) {
      return Center(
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

    switch (_activeTab) {
      case 'overview':
        return _buildOverview();
      case 'orders':
        return CustomerOrdersScreen(orders: _recentOrders);
      case 'reviews':
        return CustomerReviewsScreen(
          reviewableProducts: _reviewableProducts,
          onReviewSubmitted: _initializeCustomerDashboard,
        );
      case 'payments':
        return CustomerPaymentsScreen();
      case 'notifications':
        return CustomerNotificationsScreen(
          notifications: _notifications,
          onMarkRead: _initializeCustomerDashboard,
        );
      case 'profile':
        return CustomerProfileScreen();
      default:
        return _buildOverview();
    }
  }

  Widget _buildOverview() {
    if (_customerStats == null) return SizedBox();

    return SingleChildScrollView(
      padding: EdgeInsets.all(16),
      child: Column(
        children: [
          _buildStatsGrid(),
          SizedBox(height: 24),
          _buildQuickActions(),
          if (_recentOrders.isNotEmpty) ...[
            SizedBox(height: 24),
            _buildRecentOrders(),
          ],
        ],
      ),
    );
  }

  Widget _buildStatsGrid() {
    final stats = [
      {
        'title': 'Total Orders',
        'value': '${_customerStats!.totalOrders}',
        'icon': Icons.inventory,
        'color': Colors.blue,
        'onTap': () => setState(() => _activeTab = 'orders'),
      },
      {
        'title': 'Active Orders',
        'value': '${_customerStats!.pendingOrders}',
        'icon': Icons.schedule,
        'color': Colors.orange,
        'onTap': () => setState(() => _activeTab = 'orders'),
      },
      {
        'title': 'Completed',
        'value': '${_customerStats!.completedOrders}',
        'icon': Icons.check_circle,
        'color': Colors.green,
        'onTap': () => setState(() => _activeTab = 'orders'),
      },
      {
        'title': 'Total Spent',
        'value': _formatPrice(_customerStats!.totalSpent),
        'icon': Icons.payment,
        'color': Colors.purple,
        'onTap': () => setState(() => _activeTab = 'payments'),
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: NeverScrollableScrollPhysics(),
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        childAspectRatio: 1.5,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
      ),
      itemCount: stats.length,
      itemBuilder: (context, index) {
        final stat = stats[index];
        return GestureDetector(
          onTap: stat['onTap'] as VoidCallback?,
          child: Container(
            padding: EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [Colors.white, (stat['color'] as Color).shade50.withOpacity(0.5)],
              ),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: (stat['color'] as Color).shade100.withOpacity(0.5)),
              boxShadow: [BoxShadow(color: (stat['color'] as Color).shade900.withOpacity(0.05), blurRadius: 8)],
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  padding: EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [(stat['color'] as Color).shade500, (stat['color'] as Color).shade600]),
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 8)],
                  ),
                  child: Icon(stat['icon'] as IconData, color: Colors.white, size: 24),
                ),
                Spacer(),
                Text(
                  stat['value'] as String,
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: Colors.grey.shade900,
                  ),
                ),
                Text(
                  stat['title'] as String,
                  style: TextStyle(
                    color: Colors.grey.shade600,
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildQuickActions() {
    final actions = [
      {
        'title': 'Continue Shopping',
        'subtitle': 'Discover amazing products',
        'icon': Icons.shopping_bag,
        'color': Colors.blue,
        'onTap': widget.onNavigateToShop,
      },
      {
        'title': 'Track Orders',
        'subtitle': '${_customerStats!.pendingOrders} active orders',
        'icon': Icons.inventory,
        'color': Colors.green,
        'onTap': () => setState(() => _activeTab = 'orders'),
      },
      {
        'title': 'Write Reviews',
        'subtitle': '${_reviewableProducts.length} products to review',
        'icon': Icons.star,
        'color': Colors.orange,
        'onTap': () => setState(() => _activeTab = 'reviews'),
      },
      {
        'title': 'Update Profile',
        'subtitle': 'Manage your account',
        'icon': Icons.person,
        'color': Colors.purple,
        'onTap': () => setState(() => _activeTab = 'profile'),
      },
    ];

    return Container(
      padding: EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Colors.white, Colors.grey.shade50.withOpacity(0.5)],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.grey.shade200.withOpacity(0.5)),
        boxShadow: [BoxShadow(color: Colors.grey.shade900.withOpacity(0.05), blurRadius: 20)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: EdgeInsets.all(8),
                decoration: BoxDecoration(
                  gradient: LinearGradient(colors: [Colors.indigo.shade500, Colors.purple.shade500]),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(Icons.flash_on, color: Colors.white, size: 20),
              ),
              SizedBox(width: 12),
              Text(
                'Quick Actions',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          GridView.builder(
            shrinkWrap: true,
            physics: NeverScrollableScrollPhysics(),
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              childAspectRatio: 1.2,
              crossAxisSpacing: 16,
              mainAxisSpacing: 16,
            ),
            itemCount: actions.length,
            itemBuilder: (context, index) {
              final action = actions[index];
              return GestureDetector(
                onTap: action['onTap'] as VoidCallback?,
                child: Container(
                  padding: EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [Colors.white, (action['color'] as Color).shade50.withOpacity(0.5)],
                    ),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: (action['color'] as Color).shade100.withOpacity(0.5)),
                    boxShadow: [BoxShadow(color: (action['color'] as Color).shade900.withOpacity(0.1), blurRadius: 8)],
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(colors: [(action['color'] as Color).shade500, (action['color'] as Color).shade600]),
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 8)],
                        ),
                        child: Icon(action['icon'] as IconData, color: Colors.white, size: 24),
                      ),
                      Spacer(),
                      Text(
                        action['title'] as String,
                        style: TextStyle(
                          fontWeight: FontWeight.w600,
                          color: Colors.grey.shade900,
                        ),
                      ),
                      SizedBox(height: 4),
                      Text(
                        action['subtitle'] as String,
                        style: TextStyle(
                          color: Colors.grey.shade600,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildRecentOrders() {
    return Container(
      padding: EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.8),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withOpacity(0.5)),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 20)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(colors: [Colors.green.shade500, Colors.emerald.shade500]),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(Icons.inventory, color: Colors.white, size: 20),
                  ),
                  SizedBox(width: 12),
                  Text(
                    'Recent Orders',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Colors.grey.shade900,
                    ),
                  ),
                ],
              ),
              TextButton(
                onPressed: () => setState(() => _activeTab = 'orders'),
                child: Text('View All'),
              ),
            ],
          ),
          SizedBox(height: 16),
          ...(_recentOrders.take(3).map((order) => Container(
            margin: EdgeInsets.only(bottom: 12),
            padding: EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [Colors.grey.shade50, Colors.white]),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade100),
            ),
            child: Row(
              children: [
                Container(
                  padding: EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [Colors.blue.shade500, Colors.cyan.shade500]),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(Icons.inventory, color: Colors.white, size: 20),
                ),
                SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '#${order.orderNumber}',
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                      Text(
                        '${order.createdAt.day}/${order.createdAt.month}/${order.createdAt.year}',
                        style: TextStyle(color: Colors.grey.shade600, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      _formatPrice(order.total),
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),
                    Container(
                      padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: _getStatusColor(order.status).withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        order.status.toUpperCase(),
                        style: TextStyle(
                          color: _getStatusColor(order.status),
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ))),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'delivered':
        return Colors.green;
      case 'out_for_delivery':
        return Colors.blue;
      case 'processing':
        return Colors.orange;
      case 'confirmed':
        return Colors.purple;
      default:
        return Colors.grey;
    }
  }
}