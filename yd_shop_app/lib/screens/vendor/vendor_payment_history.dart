import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/auth_service.dart';
import '../../services/supabase_service.dart';

class VendorPaymentHistory extends StatefulWidget {
  const VendorPaymentHistory({Key? key}) : super(key: key);
  @override
  State<VendorPaymentHistory> createState() => _VendorPaymentHistoryState();
}

class _VendorPaymentHistoryState extends State<VendorPaymentHistory> {
  final AuthService _authService = AuthService();
  final SupabaseService _supabaseService = SupabaseService();
  
  bool _loading = true;
  List<Map<String, dynamic>> _payments = [];
  Map<String, dynamic> _earnings = {
    'total_earned': 0.0,
    'total_paid': 0.0,
    'pending_amount': 0.0,
    'this_month': 0.0,
    'last_month': 0.0,
  };
  
  String _selectedPeriod = 'all';
  String _selectedStatus = 'all';

  @override
  void initState() {
    super.initState();
    _loadPaymentHistory();
  }

  Future<void> _loadPaymentHistory() async {
    final user = _authService.currentUser;
    if (user == null) return;
    
    setState(() => _loading = true);
    
    try {
      final vendorProfile = await _supabaseService.getVendorProfile(user.id);
      if (vendorProfile == null) return;
      
      // Load payment history
      var query = Supabase.instance.client
          .from('vendor_payments')
          .select('''
            *,
            order:orders(order_number, total, created_at)
          ''')
          .eq('vendor_id', vendorProfile['id'])
          .order('created_at', ascending: false);
      
      // Apply status filter
      if (_selectedStatus != 'all') {
        query = query.eq('status', _selectedStatus);
      }
      
      // Apply period filter
      if (_selectedPeriod != 'all') {
        final now = DateTime.now();
        DateTime startDate;
        
        switch (_selectedPeriod) {
          case 'this_month':
            startDate = DateTime(now.year, now.month, 1);
            break;
          case 'last_month':
            startDate = DateTime(now.year, now.month - 1, 1);
            final endDate = DateTime(now.year, now.month, 0);
            query = query.gte('created_at', startDate.toIso8601String())
                        .lte('created_at', endDate.toIso8601String());
            break;
          case 'last_3_months':
            startDate = DateTime(now.year, now.month - 3, 1);
            break;
          case 'this_year':
            startDate = DateTime(now.year, 1, 1);
            break;
          default:
            startDate = DateTime(2020, 1, 1);
        }
        
        if (_selectedPeriod != 'last_month') {
          query = query.gte('created_at', startDate.toIso8601String());
        }
      }
      
      final paymentsResponse = await query;
      final payments = List<Map<String, dynamic>>.from(paymentsResponse);
      
      // Calculate earnings summary
      await _calculateEarnings(vendorProfile['id']);
      
      setState(() {
        _payments = payments;
        _loading = false;
      });
    } catch (e) {
      print('Error loading payment history: $e');
      setState(() => _loading = false);
    }
  }

  Future<void> _calculateEarnings(String vendorId) async {
    try {
      final now = DateTime.now();
      final thisMonthStart = DateTime(now.year, now.month, 1);
      final lastMonthStart = DateTime(now.year, now.month - 1, 1);
      final lastMonthEnd = DateTime(now.year, now.month, 0);
      
      // Total earned (all time)
      final totalEarnedResponse = await Supabase.instance.client
          .from('vendor_payments')
          .select('amount')
          .eq('vendor_id', vendorId);
      
      double totalEarned = 0.0;
      double totalPaid = 0.0;
      double pendingAmount = 0.0;
      
      for (final payment in totalEarnedResponse) {
        final amount = (payment['amount'] as num?)?.toDouble() ?? 0.0;
        totalEarned += amount;
        
        if (payment['status'] == 'paid') {
          totalPaid += amount;
        } else if (payment['status'] == 'pending') {
          pendingAmount += amount;
        }
      }
      
      // This month earnings
      final thisMonthResponse = await Supabase.instance.client
          .from('vendor_payments')
          .select('amount')
          .eq('vendor_id', vendorId)
          .gte('created_at', thisMonthStart.toIso8601String());
      
      double thisMonth = 0.0;
      for (final payment in thisMonthResponse) {
        thisMonth += (payment['amount'] as num?)?.toDouble() ?? 0.0;
      }
      
      // Last month earnings
      final lastMonthResponse = await Supabase.instance.client
          .from('vendor_payments')
          .select('amount')
          .eq('vendor_id', vendorId)
          .gte('created_at', lastMonthStart.toIso8601String())
          .lte('created_at', lastMonthEnd.toIso8601String());
      
      double lastMonth = 0.0;
      for (final payment in lastMonthResponse) {
        lastMonth += (payment['amount'] as num?)?.toDouble() ?? 0.0;
      }
      
      setState(() {
        _earnings = {
          'total_earned': totalEarned,
          'total_paid': totalPaid,
          'pending_amount': pendingAmount,
          'this_month': thisMonth,
          'last_month': lastMonth,
        };
      });
    } catch (e) {
      print('Error calculating earnings: $e');
    }
  }

  String _formatPrice(dynamic amount) {
    if (amount == null) return '0 RWF';
    final value = amount is String ? double.tryParse(amount) ?? 0.0 : amount.toDouble();
    return '${value.toStringAsFixed(0).replaceAllMapped(
      RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
      (Match m) => '${m[1]},',
    )} RWF';
  }

  String _formatDate(String dateString) {
    try {
      final date = DateTime.parse(dateString);
      return '${date.day}/${date.month}/${date.year}';
    } catch (e) {
      return 'Unknown';
    }
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'paid':
        return Colors.green;
      case 'pending':
        return Colors.orange;
      case 'processing':
        return Colors.blue;
      case 'failed':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'paid':
        return Icons.check_circle;
      case 'pending':
        return Icons.access_time;
      case 'processing':
        return Icons.sync;
      case 'failed':
        return Icons.error;
      default:
        return Icons.help;
    }
  }

  Widget _buildEarningsCard(String title, String amount, Color color, IconData icon) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.grey[300]!),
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
                  color: color.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(icon, color: color, size: 20),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            amount,
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
            ),
          ),
          Text(
            title,
            style: const TextStyle(
              fontSize: 12,
              color: Colors.grey,
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading payment history...'),
          ],
        ),
      );
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Payment History',
                      style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      'Track your earnings and payment history',
                      style: TextStyle(color: Colors.grey),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  onPressed: _loadPaymentHistory,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Refresh'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue[600],
                    foregroundColor: Colors.white,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            
            // Earnings Summary
            GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: MediaQuery.of(context).size.width > 600 ? 3 : 2,
              crossAxisSpacing: 16,
              mainAxisSpacing: 16,
              childAspectRatio: 1.2,
              children: [
                _buildEarningsCard(
                  'Total Earned',
                  _formatPrice(_earnings['total_earned']),
                  Colors.green,
                  Icons.trending_up,
                ),
                _buildEarningsCard(
                  'Total Paid',
                  _formatPrice(_earnings['total_paid']),
                  Colors.blue,
                  Icons.account_balance_wallet,
                ),
                _buildEarningsCard(
                  'Pending Amount',
                  _formatPrice(_earnings['pending_amount']),
                  Colors.orange,
                  Icons.access_time,
                ),
                _buildEarningsCard(
                  'This Month',
                  _formatPrice(_earnings['this_month']),
                  Colors.purple,
                  Icons.calendar_today,
                ),
                _buildEarningsCard(
                  'Total Commission',
                  _formatPrice(_earnings['total_commission']),
                  Colors.red,
                  Icons.remove_circle,
                ),
              ],
            ),
            const SizedBox(height: 24),
            
            // Filters
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey[300]!),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Filter Payments',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _filterPeriod,
                          decoration: const InputDecoration(
                            labelText: 'Period',
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Time')),
                            DropdownMenuItem(value: 'this_month', child: Text('This Month')),
                            DropdownMenuItem(value: 'last_month', child: Text('Last Month')),
                            DropdownMenuItem(value: 'last_3_months', child: Text('Last 3 Months')),
                            DropdownMenuItem(value: 'this_year', child: Text('This Year')),
                          ],
                          onChanged: (value) {
                            setState(() => _filterPeriod = value!);
                            _loadPaymentHistory();
                          },
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _filterStatus,
                          decoration: const InputDecoration(
                            labelText: 'Status',
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Status')),
                            DropdownMenuItem(value: 'processed', child: Text('Paid')),
                            DropdownMenuItem(value: 'pending', child: Text('Pending')),
                          ],
                          onChanged: (value) {
                            setState(() => _filterStatus = value!);
                            _loadPaymentHistory();
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            
            // Payment History List
            Container(
              width: double.infinity,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey[300]!),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Recent Payments',
                          style: TextStyle(
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          '${_payments.length} payments',
                          style: const TextStyle(color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                  if (_payments.isEmpty)
                    const Padding(
                      padding: EdgeInsets.all(40),
                      child: Center(
                        child: Column(
                          children: [
                            Icon(Icons.payment, size: 64, color: Colors.grey),
                            SizedBox(height: 16),
                            Text(
                              'No payments found',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: Colors.grey,
                              ),
                            ),
                            SizedBox(height: 8),
                            Text(
                              'Your payment history will appear here',
                              style: TextStyle(color: Colors.grey),
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      ),
                    )
                  else
                    ListView.separated(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: _payments.length,
                      separatorBuilder: (context, index) => Divider(color: Colors.grey[200]),
                      itemBuilder: (context, index) {
                        final payment = _payments[index];
                        final status = payment['status'] as String;
                        final statusColor = _getStatusColor(status);
                        
                        return Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: statusColor.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(8),
                                ),
                                child: Icon(
                                  _getStatusIcon(status),
                                  color: statusColor,
                                  size: 20,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          'Payment #${payment['id'].toString().substring(0, 8)}',
                                          style: const TextStyle(
                                            fontWeight: FontWeight.bold,
                                            fontSize: 14,
                                          ),
                                        ),
                                        Text(
                                          _formatPrice(payment['amount']),
                                          style: TextStyle(
                                            fontWeight: FontWeight.bold,
                                            color: statusColor,
                                            fontSize: 14,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    Row(
                                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                      children: [
                                        Text(
                                          payment['order'] != null 
                                              ? 'Order #${payment['order']['order_number']}'
                                              : 'Commission Payment',
                                          style: const TextStyle(
                                            color: Colors.grey,
                                            fontSize: 12,
                                          ),
                                        ),
                                        Text(
                                          _formatDate(payment['created_at']),
                                          style: const TextStyle(
                                            color: Colors.grey,
                                            fontSize: 12,
                                          ),
                                        ),
                                      ],
                                    ),
                                    const SizedBox(height: 4),
                                    Container(
                                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                      decoration: BoxDecoration(
                                        color: statusColor.withOpacity(0.1),
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                      child: Text(
                                        status.toUpperCase(),
                                        style: TextStyle(
                                          color: statusColor,
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            
            // Info Card
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.blue[50],
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.blue[200]!),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(Icons.info, color: Colors.blue[600]),
                      const SizedBox(width: 8),
                      Text(
                        'Payment Information',
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          color: Colors.blue[800],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '• Payments are processed weekly on Fridays\n'
                    '• Minimum payout amount is 10,000 RWF\n'
                    '• Commission is calculated after order delivery\n'
                    '• Payment method can be configured in settings',
                    style: TextStyle(
                      fontSize: 12,
                      color: Colors.blue[700],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}