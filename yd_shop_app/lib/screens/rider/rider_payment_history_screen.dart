import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import '../../services/rider_service.dart';
import '../../models/rider_models.dart';

class RiderPaymentHistoryScreen extends StatefulWidget {
  const RiderPaymentHistoryScreen({super.key});

  @override
  State<RiderPaymentHistoryScreen> createState() => _RiderPaymentHistoryScreenState();
}

class _RiderPaymentHistoryScreenState extends State<RiderPaymentHistoryScreen> {
  final RiderService _riderService = RiderService();
  
  List<DeliveryOrder> _deliveries = [];
  bool _loading = true;
  String _dateFilter = 'all';
  
  // Stats
  double _totalEarnings = 0.0;
  int _totalDeliveries = 0;
  double _thisMonthEarnings = 0.0;
  int _thisMonthDeliveries = 0;
  double _averagePerDelivery = 0.0;

  @override
  void initState() {
    super.initState();
    _loadDeliveryData();
  }

  Future<void> _loadDeliveryData() async {
    final user = context.read<AuthService>().user;
    if (user?.id == null) return;

    setState(() => _loading = true);

    try {
      final deliveries = await _riderService.getDeliveryHistory(user!.id, dateFilter: _dateFilter);
      
      // Calculate stats
      final totalEarnings = deliveries.fold<double>(0.0, (sum, d) => sum + d.deliveryFee);
      final totalDeliveries = deliveries.length;
      
      final thisMonth = DateTime.now();
      final startOfMonth = DateTime(thisMonth.year, thisMonth.month, 1);
      final thisMonthData = deliveries.where((d) => d.updatedAt.isAfter(startOfMonth)).toList();
      final thisMonthEarnings = thisMonthData.fold<double>(0.0, (sum, d) => sum + d.deliveryFee);
      final thisMonthDeliveries = thisMonthData.length;
      
      final averagePerDelivery = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0.0;

      setState(() {
        _deliveries = deliveries;
        _totalEarnings = totalEarnings;
        _totalDeliveries = totalDeliveries;
        _thisMonthEarnings = thisMonthEarnings;
        _thisMonthDeliveries = thisMonthDeliveries;
        _averagePerDelivery = averagePerDelivery;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
      _showError('Error loading delivery data: $e');
    }
  }

  String _formatPrice(double price) {
    return '${price.toStringAsFixed(0)} RWF';
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.red),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

    return Scaffold(
      body: Column(
        children: [
          // Stats Cards
          Container(
            padding: const EdgeInsets.all(16),
            child: GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: 2,
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 1.2,
              children: [
                _buildStatCard(
                  'Total Earnings',
                  _formatPrice(_totalEarnings),
                  Icons.account_balance_wallet,
                  const Color(0xFF16A085),
                ),
                _buildStatCard(
                  'Total Deliveries',
                  '$_totalDeliveries',
                  Icons.local_shipping,
                  const Color(0xFF3498DB),
                ),
                _buildStatCard(
                  'This Month',
                  _formatPrice(_thisMonthEarnings),
                  Icons.trending_up,
                  const Color(0xFF9B59B6),
                ),
                _buildStatCard(
                  'Month Deliveries',
                  '$_thisMonthDeliveries',
                  Icons.calendar_today,
                  const Color(0xFFF39C12),
                ),
              ],
            ),
          ),

          // Average per delivery card
          Container(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            child: Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: Colors.yellow[100],
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Icon(
                        Icons.attach_money,
                        color: Colors.orange,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _formatPrice(_averagePerDelivery),
                          style: const TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const Text(
                          'Avg per Delivery',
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
          ),

          const SizedBox(height: 16),

          // Filter and History
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              children: [
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    children: [
                      const Expanded(
                        child: Text(
                          'Delivery History',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      DropdownButton<String>(
                        value: _dateFilter,
                        items: const [
                          DropdownMenuItem(value: 'all', child: Text('All Time')),
                          DropdownMenuItem(value: 'today', child: Text('Today')),
                          DropdownMenuItem(value: 'week', child: Text('Last 7 Days')),
                          DropdownMenuItem(value: 'month', child: Text('Last 30 Days')),
                        ],
                        onChanged: (value) {
                          setState(() => _dateFilter = value!);
                          _loadDeliveryData();
                        },
                      ),
                    ],
                  ),
                ),
                const Divider(height: 1),
                SizedBox(
                  height: 300,
                  child: _deliveries.isEmpty
                      ? const Center(
                          child: Text(
                            'No deliveries found for the selected period',
                            style: TextStyle(color: Colors.grey),
                          ),
                        )
                      : ListView.builder(
                          itemCount: _deliveries.length,
                          itemBuilder: (context, index) {
                            final delivery = _deliveries[index];
                            return ListTile(
                              leading: CircleAvatar(
                                backgroundColor: Colors.green[100],
                                child: const Icon(
                                  Icons.local_shipping,
                                  color: Colors.green,
                                  size: 20,
                                ),
                              ),
                              title: Text(
                                '#${delivery.orderNumber}',
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                              subtitle: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    delivery.customerName,
                                    style: const TextStyle(fontSize: 12),
                                  ),
                                  Text(
                                    delivery.vendor?.businessName ?? 'Platform',
                                    style: const TextStyle(fontSize: 10, color: Colors.grey),
                                  ),
                                  Text(
                                    delivery.updatedAt.toString().substring(0, 16),
                                    style: const TextStyle(fontSize: 10, color: Colors.grey),
                                  ),
                                ],
                              ),
                              trailing: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(
                                    _formatPrice(delivery.total),
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: Colors.grey,
                                    ),
                                  ),
                                  Text(
                                    _formatPrice(delivery.deliveryFee),
                                    style: const TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.bold,
                                      color: Colors.green,
                                    ),
                                  ),
                                ],
                              ),
                            );
                          },
                        ),
                ),
              ],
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
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
              textAlign: TextAlign.center,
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
}