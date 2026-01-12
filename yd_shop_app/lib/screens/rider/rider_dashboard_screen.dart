import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import '../../services/rider_service.dart';
import '../../models/rider_models.dart';
import '../../models/user_model.dart';
import 'delivery_management_screen.dart';
import 'rider_profile_screen.dart';
import 'rider_payment_history_screen.dart';

class RiderDashboardScreen extends StatefulWidget {
  final Function(String) onNavigate;

  const RiderDashboardScreen({
    super.key,
    required this.onNavigate,
  });

  @override
  State<RiderDashboardScreen> createState() => _RiderDashboardScreenState();
}

class _RiderDashboardScreenState extends State<RiderDashboardScreen> {
  final RiderService _riderService = RiderService();
  int _selectedIndex = 0;
  bool _isAvailable = true;
  RiderStats _stats = RiderStats();
  bool _loading = true;
  int _unreadCount = 0;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    final user = context.read<AuthService>().user;
    if (user?.id != null) {
      final stats = await _riderService.getRiderStats(user!.id);
      setState(() {
        _stats = stats;
        _loading = false;
      });
    }
  }

  String _formatPrice(double price) {
    return '${price.toStringAsFixed(0)} RWF';
  }

  @override
  Widget build(BuildContext context) {
    return Consumer<AuthService>(
      builder: (context, authService, child) {
        final user = authService.user;
        
        if (user == null) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }

        return Scaffold(
          body: Column(
            children: [
              // Header
              Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    colors: [Color(0xFF16A085), Color(0xFF1ABC9C)],
                    begin: Alignment.centerLeft,
                    end: Alignment.centerRight,
                  ),
                ),
                child: SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 24,
                              backgroundColor: Colors.white.withOpacity(0.2),
                              backgroundImage: user.avatarUrl != null 
                                  ? NetworkImage(user.avatarUrl!) 
                                  : null,
                              child: user.avatarUrl == null 
                                  ? const Icon(Icons.person, color: Colors.white)
                                  : null,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'Rider Dashboard',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 20,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Text(
                                    'Welcome, ${user.fullName}',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.9),
                                      fontSize: 14,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            IconButton(
                              onPressed: () {},
                              icon: Stack(
                                children: [
                                  const Icon(Icons.notifications, color: Colors.white),
                                  if (_unreadCount > 0)
                                    Positioned(
                                      right: 0,
                                      top: 0,
                                      child: Container(
                                        padding: const EdgeInsets.all(2),
                                        decoration: const BoxDecoration(
                                          color: Colors.red,
                                          shape: BoxShape.circle,
                                        ),
                                        constraints: const BoxConstraints(
                                          minWidth: 16,
                                          minHeight: 16,
                                        ),
                                        child: Text(
                                          _unreadCount > 9 ? '9+' : '$_unreadCount',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 10,
                                          ),
                                          textAlign: TextAlign.center,
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            Row(
                              children: [
                                const Text(
                                  'Availability:',
                                  style: TextStyle(color: Colors.white, fontSize: 12),
                                ),
                                const SizedBox(width: 8),
                                GestureDetector(
                                  onTap: () {
                                    setState(() {
                                      _isAvailable = !_isAvailable;
                                    });
                                  },
                                  child: Row(
                                    children: [
                                      Icon(
                                        _isAvailable ? Icons.toggle_on : Icons.toggle_off,
                                        color: _isAvailable ? Colors.white : Colors.white70,
                                        size: 32,
                                      ),
                                      const SizedBox(width: 4),
                                      Text(
                                        _isAvailable ? 'Online' : 'Offline',
                                        style: TextStyle(
                                          color: _isAvailable ? Colors.white : Colors.white70,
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
                      ],
                    ),
                  ),
                ),
              ),
              
              // Tabs
              Container(
                color: Colors.grey[50],
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      _buildTab(0, 'Overview', Icons.bar_chart),
                      const SizedBox(width: 8),
                      _buildTab(1, 'Deliveries', Icons.local_shipping),
                      const SizedBox(width: 8),
                      _buildTab(2, 'Earnings', Icons.account_balance_wallet),
                      const SizedBox(width: 8),
                      _buildTab(3, 'Profile', Icons.person),
                    ],
                  ),
                ),
              ),
              
              // Content
              Expanded(
                child: _buildContent(),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildTab(int index, String label, IconData icon) {
    final isSelected = _selectedIndex == index;
    return GestureDetector(
      onTap: () => setState(() => _selectedIndex = index),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? const Color(0xFF16A085) : Colors.white,
          borderRadius: BorderRadius.circular(8),
          border: isSelected ? null : Border.all(color: Colors.grey[300]!),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 16,
              color: isSelected ? Colors.white : Colors.grey[600],
            ),
            const SizedBox(width: 8),
            Text(
              label,
              style: TextStyle(
                color: isSelected ? Colors.white : Colors.grey[600],
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildContent() {
    switch (_selectedIndex) {
      case 0:
        return _buildOverview();
      case 1:
        return DeliveryManagementScreen(onNavigate: widget.onNavigate);
      case 2:
        return const RiderPaymentHistoryScreen();
      case 3:
        return const RiderProfileScreen();
      default:
        return _buildOverview();
    }
  }

  Widget _buildOverview() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          // Stats Grid
          GridView.count(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisCount: 2,
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: 1.2,
            children: [
              _buildStatCard(
                'Today\'s Deliveries',
                '${_stats.todayDeliveries}',
                Icons.local_shipping,
                const Color(0xFF16A085),
              ),
              _buildStatCard(
                'Total Deliveries',
                '${_stats.totalDeliveries}',
                Icons.inventory,
                const Color(0xFF3498DB),
              ),
              _buildStatCard(
                'Today\'s Earnings',
                _formatPrice(_stats.todayEarnings),
                Icons.attach_money,
                const Color(0xFFF39C12),
              ),
              _buildStatCard(
                'Total Earnings',
                _formatPrice(_stats.totalEarnings),
                Icons.account_balance_wallet,
                const Color(0xFF9B59B6),
              ),
            ],
          ),
          
          const SizedBox(height: 16),
          
          // Rating Card
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: Colors.orange[100],
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Icon(
                      Icons.star,
                      color: Colors.orange,
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${_stats.rating.toStringAsFixed(1)}',
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const Text(
                        'Rating',
                        style: TextStyle(
                          fontSize: 12,
                          color: Colors.grey,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          
          const SizedBox(height: 16),
          
          // Quick Actions
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Quick Actions',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 16),
                  GridView.count(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisCount: 1,
                    childAspectRatio: 4,
                    mainAxisSpacing: 8,
                    children: [
                      _buildActionButton(
                        'Manage Deliveries',
                        'View and update delivery status',
                        Icons.local_shipping,
                        const Color(0xFF16A085),
                        () => setState(() => _selectedIndex = 1),
                      ),
                      _buildActionButton(
                        'Toggle Availability',
                        'Currently ${_isAvailable ? 'Online' : 'Offline'}',
                        Icons.location_on,
                        const Color(0xFF3498DB),
                        () => setState(() => _isAvailable = !_isAvailable),
                      ),
                      _buildActionButton(
                        'Profile Settings',
                        'Update profile and preferences',
                        Icons.settings,
                        const Color(0xFF9B59B6),
                        () => setState(() => _selectedIndex = 3),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatCard(String title, String value, IconData icon, Color color) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(height: 8),
            Text(
              value,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              title,
              style: const TextStyle(
                fontSize: 10,
                color: Colors.grey,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildActionButton(String title, String subtitle, IconData icon, Color color, VoidCallback onTap) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: color.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Icon(icon, color: color, size: 16),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      title,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 14,
                      ),
                    ),
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 12,
                        color: Colors.grey,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}