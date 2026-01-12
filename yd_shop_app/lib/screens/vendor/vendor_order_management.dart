import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/auth_service.dart';
import '../../services/supabase_service.dart';

class VendorOrderManagement extends StatefulWidget {
  final Function(String) onNavigate;
  const VendorOrderManagement({Key? key, required this.onNavigate}) : super(key: key);
  @override
  State<VendorOrderManagement> createState() => _VendorOrderManagementState();
}

class _VendorOrderManagementState extends State<VendorOrderManagement> {
  final AuthService _authService = AuthService();
  final SupabaseService _supabaseService = SupabaseService();

  List<Map<String, dynamic>> _orders = [];
  bool _loading = true;
  String _statusFilter = 'all';
  Map<String, dynamic>? _selectedOrder;

  @override
  void initState() {
    super.initState();
    _initializeData();
    _setupRealTimeUpdates();
  }

  Future<void> _initializeData() async {
    await _fetchOrders();
    setState(() => _loading = false);
  }

  Future<void> _fetchOrders() async {
    final user = _authService.currentUser;
    if (user == null) return;

    try {
      final vendorProfile = await _supabaseService.getVendorProfile(user.id);
      if (vendorProfile == null) {
        setState(() => _orders = []);
        return;
      }

      var query = Supabase.instance.client
          .from('orders')
          .select('''
            *,
            items:order_items(
              product_name, 
              quantity, 
              unit_price, 
              total_price,
              selected_image_id,
              selected_image:product_images(image_url, alt_text, brand, color, type)
            ),
            payment:payments(status, payment_method, proof_image_url, amount, payer_name, payer_phone, created_at)
          ''')
          .eq('vendor_id', vendorProfile['id'])
          .order('created_at', ascending: false);

      if (_statusFilter != 'all') {
        query = query.eq('status', _statusFilter);
      }

      final response = await query;
      setState(() => _orders = List<Map<String, dynamic>>.from(response));
    } catch (e) {
      print('Error fetching vendor orders: $e');
    }
  }

  void _setupRealTimeUpdates() {
    Supabase.instance.client
        .channel('vendor-orders')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'orders',
          callback: (payload) => _fetchOrders(),
        )
        .subscribe();
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'pending':
        return Colors.yellow[700]!;
      case 'confirmed':
        return Colors.blue[700]!;
      case 'processing':
        return Colors.purple[700]!;
      case 'ready_for_pickup':
        return Colors.orange[700]!;
      case 'out_for_delivery':
        return Colors.indigo[700]!;
      case 'delivered':
        return Colors.green[700]!;
      case 'cancelled':
        return Colors.red[700]!;
      default:
        return Colors.grey[700]!;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'pending':
        return Icons.access_time;
      case 'confirmed':
        return Icons.check_circle;
      case 'processing':
        return Icons.inventory;
      case 'ready_for_pickup':
        return Icons.inventory;
      case 'out_for_delivery':
        return Icons.local_shipping;
      case 'delivered':
        return Icons.check_circle;
      case 'cancelled':
        return Icons.error;
      default:
        return Icons.access_time;
    }
  }

  String _formatPrice(dynamic price) {
    if (price == null) return '0 RWF';
    final amount = price is String ? double.tryParse(price) ?? 0.0 : price.toDouble();
    return '${amount.toStringAsFixed(0).replaceAllMapped(
      RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
      (Match m) => '${m[1]},',
    )} RWF';
  }

  String _getStatusDescription(String status) {
    switch (status) {
      case 'pending':
        return '⏳ Waiting for admin approval';
      case 'confirmed':
        return '✅ Order confirmed - ready to process';
      case 'processing':
        return '📦 Order is being prepared';
      case 'ready_for_pickup':
        return '🚚 Ready for pickup by rider';
      case 'out_for_delivery':
        return '🚛 Out for delivery';
      case 'delivered':
        return '✅ Successfully delivered';
      default:
        return '';
    }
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
            Text('Loading your orders...'),
          ],
        ),
      );
    }

    return Stack(
      children: [
        Scaffold(
          backgroundColor: const Color(0xFFF9FAFB),
          body: Column(
            children: [
              Container(
                color: Colors.white,
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'My Orders',
                              style: TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Text(
                              '${_orders.length} orders found',
                              style: const TextStyle(color: Colors.grey),
                            ),
                          ],
                        ),
                        ElevatedButton.icon(
                          onPressed: _fetchOrders,
                          icon: const Icon(Icons.refresh),
                          label: const Text('Refresh'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.blue[600],
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: [
                          'all',
                          'pending',
                          'confirmed',
                          'processing',
                          'ready_for_pickup',
                          'out_for_delivery',
                          'delivered'
                        ].map((status) => Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: FilterChip(
                            label: Text(status.replaceAll('_', ' ').toUpperCase()),
                            selected: _statusFilter == status,
                            onSelected: (selected) {
                              setState(() => _statusFilter = status);
                              _fetchOrders();
                            },
                            selectedColor: Colors.blue[100],
                            checkmarkColor: Colors.blue[600],
                          ),
                        )).toList(),
                      ),
                    ),
                  ],
                ),
              ),
              Expanded(
                child: _orders.isEmpty
                    ? const Center(
                        child: Text(
                          'No orders found.',
                          style: TextStyle(color: Colors.grey),
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _orders.length,
                        itemBuilder: (context, index) {
                          final order = _orders[index];
                          return _buildOrderCard(order);
                        },
                      ),
              ),
            ],
          ),
        ),
        if (_selectedOrder != null) _buildOrderDetailsModal(),
      ],
    );
  }

  Widget _buildOrderCard(Map<String, dynamic> order) {
    final status = order['status'] as String;
    final statusColor = _getStatusColor(status);
    final items = order['items'] as List<dynamic>? ?? [];
    final payment = order['payment'] as Map<String, dynamic>?;

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Row(
                  children: [
                    Text(
                      '#${order['order_number']}',
                      style: const TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: statusColor.withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            _getStatusIcon(status),
                            size: 14,
                            color: statusColor,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            status.replaceAll('_', ' ').toUpperCase(),
                            style: TextStyle(
                              color: statusColor,
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                Text(
                  _formatPrice(order['total']),
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.bold,
                    color: Colors.green,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(Icons.person, size: 16, color: Colors.grey),
                const SizedBox(width: 8),
                Text(order['customer_name'] ?? 'N/A'),
                const SizedBox(width: 16),
                const Icon(Icons.phone, size: 16, color: Colors.grey),
                const SizedBox(width: 8),
                Text(order['customer_phone'] ?? 'N/A'),
              ],
            ),
            const SizedBox(height: 8),
            Row(
              children: [
                const Icon(Icons.location_on, size: 16, color: Colors.grey),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    order['delivery_address'] ?? 'N/A',
                    style: const TextStyle(fontSize: 12),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              'Items (${items.length}):',
              style: const TextStyle(
                fontSize: 12,
                color: Colors.grey,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              items.take(2).map((item) => '${item['product_name']} x${item['quantity']}').join(', ') +
                  (items.length > 2 ? ' +${items.length - 2} more' : ''),
              style: const TextStyle(fontSize: 12),
            ),
            const SizedBox(height: 8),
            Text(
              _getStatusDescription(status),
              style: TextStyle(
                fontSize: 12,
                color: statusColor,
                fontWeight: FontWeight.w500,
              ),
            ),
            if (payment != null) ...[
              const SizedBox(height: 8),
              Row(
                children: [
                  const Text(
                    'Payment: ',
                    style: TextStyle(fontSize: 12, color: Colors.grey),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(
                      color: _getPaymentStatusColor(payment['status']).withOpacity(0.1),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(
                      _getPaymentStatusText(payment['status']),
                      style: TextStyle(
                        fontSize: 10,
                        color: _getPaymentStatusColor(payment['status']),
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                ElevatedButton.icon(
                  onPressed: () => setState(() => _selectedOrder = order),
                  icon: const Icon(Icons.visibility, size: 16),
                  label: const Text('View Details'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue[600],
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Color _getPaymentStatusColor(String? status) {
    switch (status) {
      case 'verified':
        return Colors.green;
      case 'uploaded':
        return Colors.orange;
      case 'rejected':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }

  String _getPaymentStatusText(String? status) {
    switch (status) {
      case 'verified':
        return '✓ Verified';
      case 'uploaded':
        return '⏳ Pending';
      case 'rejected':
        return '✗ Rejected';
      default:
        return status?.toUpperCase() ?? 'UNKNOWN';
    }
  }

  Widget _buildOrderDetailsModal() {
    final order = _selectedOrder!;
    final items = order['items'] as List<dynamic>? ?? [];
    final payment = order['payment'] as Map<String, dynamic>?;
    final status = order['status'] as String;

    return Positioned.fill(
      child: Container(
        color: Colors.black.withOpacity(0.5),
        child: Center(
          child: Container(
            width: MediaQuery.of(context).size.width * 0.95,
            height: MediaQuery.of(context).size.height * 0.9,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    border: Border(bottom: BorderSide(color: Colors.grey[300]!)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Order Details',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          Text(
                            '#${order['order_number']}',
                            style: const TextStyle(color: Colors.grey),
                          ),
                        ],
                      ),
                      IconButton(
                        onPressed: () => setState(() => _selectedOrder = null),
                        icon: const Icon(Icons.close),
                      ),
                    ],
                  ),
                ),
                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Status
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: Colors.grey[50],
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Order Status',
                                style: TextStyle(fontWeight: FontWeight.w600),
                              ),
                              const SizedBox(height: 8),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                decoration: BoxDecoration(
                                  color: _getStatusColor(status).withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      _getStatusIcon(status),
                                      size: 16,
                                      color: _getStatusColor(status),
                                    ),
                                    const SizedBox(width: 8),
                                    Text(
                                      status.replaceAll('_', ' ').toUpperCase(),
                                      style: TextStyle(
                                        color: _getStatusColor(status),
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),
                        // Customer Information
                        _buildDetailSection(
                          'Customer Information',
                          Icons.person,
                          Colors.blue,
                          [
                            _buildDetailRow('Name:', order['customer_name']),
                            _buildDetailRow('Phone:', order['customer_phone']),
                            if (order['customer_email'] != null)
                              _buildDetailRow('Email:', order['customer_email']),
                          ],
                        ),
                        const SizedBox(height: 16),
                        // Delivery Information
                        _buildDetailSection(
                          'Delivery Information',
                          Icons.location_on,
                          Colors.green,
                          [
                            _buildDetailRow('Address:', order['delivery_address']),
                            if (order['delivery_notes'] != null)
                              _buildDetailRow('Notes:', order['delivery_notes']),
                          ],
                        ),
                        const SizedBox(height: 16),
                        // Payment Information
                        if (payment != null) ...[
                          _buildDetailSection(
                            'Payment Information',
                            Icons.payment,
                            Colors.green,
                            [
                              _buildDetailRow('Order Number:', '#${order['order_number']}'),
                              _buildDetailRow('Method:', payment['payment_method']?.toString().replaceAll('_', ' ').toUpperCase() ?? 'N/A'),
                              _buildDetailRow('Status:', _getPaymentStatusText(payment['status'])),
                              _buildDetailRow('Amount:', _formatPrice(payment['amount'] ?? order['total'])),
                              _buildDetailRow('Payer:', payment['payer_name'] ?? order['customer_name']),
                            ],
                          ),
                          // Payment Proof Images
                          if (payment['proof_image_url'] != null && payment['proof_image_url'].toString().trim().isNotEmpty) ...[
                            const SizedBox(height: 16),
                            Container(
                              width: double.infinity,
                              padding: const EdgeInsets.all(16),
                              decoration: BoxDecoration(
                                border: Border.all(color: Colors.grey[300]!),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Payment Proof (${payment['proof_image_url'].toString().split(',').length} images):',
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                      fontSize: 14,
                                    ),
                                  ),
                                  const SizedBox(height: 12),
                                  GridView.builder(
                                    shrinkWrap: true,
                                    physics: const NeverScrollableScrollPhysics(),
                                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                      crossAxisCount: 2,
                                      crossAxisSpacing: 8,
                                      mainAxisSpacing: 8,
                                      childAspectRatio: 1.5,
                                    ),
                                    itemCount: payment['proof_image_url'].toString().split(',').length,
                                    itemBuilder: (context, index) {
                                      final imageUrl = payment['proof_image_url'].toString().split(',')[index].trim();
                                      return Stack(
                                        children: [
                                          Container(
                                            decoration: BoxDecoration(
                                              border: Border.all(color: Colors.grey[300]!),
                                              borderRadius: BorderRadius.circular(8),
                                            ),
                                            child: ClipRRect(
                                              borderRadius: BorderRadius.circular(8),
                                              child: Image.network(
                                                imageUrl,
                                                fit: BoxFit.cover,
                                                width: double.infinity,
                                                height: double.infinity,
                                                errorBuilder: (context, error, stackTrace) =>
                                                    const Center(child: Icon(Icons.error)),
                                              ),
                                            ),
                                          ),
                                          Positioned(
                                            top: 4,
                                            left: 4,
                                            child: Container(
                                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                              decoration: BoxDecoration(
                                                color: Colors.black.withOpacity(0.7),
                                                borderRadius: BorderRadius.circular(4),
                                              ),
                                              child: Text(
                                                'Image ${index + 1}',
                                                style: const TextStyle(
                                                  color: Colors.white,
                                                  fontSize: 10,
                                                ),
                                              ),
                                            ),
                                          ),
                                        ],
                                      );
                                    },
                                  ),
                                  const SizedBox(height: 8),
                                  const Text(
                                    'Click on any image to view full size',
                                    style: TextStyle(
                                      fontSize: 10,
                                      color: Colors.grey,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                          const SizedBox(height: 16),
                        ],
                        // Order Items
                        _buildDetailSection(
                          'Order Items',
                          Icons.inventory,
                          Colors.indigo,
                          items.map<Widget>((item) => _buildItemRow(item)).toList(),
                        ),
                        const SizedBox(height: 16),
                        // Order Summary
                        Container(
                          width: double.infinity,
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            border: Border.all(color: Colors.grey[300]!),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Column(
                            children: [
                              _buildSummaryRow('Subtotal:', _formatPrice(order['subtotal'] ?? (order['total'] - (order['delivery_fee'] ?? 0)))),
                              if ((order['delivery_fee'] ?? 0) > 0)
                                _buildSummaryRow('Delivery Fee:', _formatPrice(order['delivery_fee'])),
                              const Divider(),
                              _buildSummaryRow(
                                'Total:',
                                _formatPrice(order['total']),
                                isTotal: true,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildDetailSection(String title, IconData icon, Color color, List<Widget> children) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey[300]!),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: color, size: 20),
              const SizedBox(width: 8),
              Text(
                title,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 16,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ...children,
        ],
      ),
    );
  }

  Widget _buildDetailRow(String label, String? value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 80,
            child: Text(
              label,
              style: const TextStyle(color: Colors.grey),
            ),
          ),
          Expanded(
            child: Text(
              value ?? 'N/A',
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildItemRow(Map<String, dynamic> item) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.grey[50],
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          if (item['selected_image'] != null)
            Container(
              width: 40,
              height: 40,
              margin: const EdgeInsets.only(right: 12),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(8),
                border: Border.all(color: Colors.grey[300]!),
              ),
              child: Stack(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network(
                      item['selected_image']['image_url'],
                      fit: BoxFit.cover,
                      width: 40,
                      height: 40,
                      errorBuilder: (context, error, stackTrace) =>
                          const Icon(Icons.image_not_supported),
                    ),
                  ),
                  Positioned(
                    top: -2,
                    right: -2,
                    child: Container(
                      padding: const EdgeInsets.all(2),
                      decoration: const BoxDecoration(
                        color: Colors.blue,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.check,
                        color: Colors.white,
                        size: 8,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item['product_name'],
                  style: const TextStyle(fontWeight: FontWeight.w500),
                ),
                if (item['selected_image'] != null) ...[
                  const SizedBox(height: 4),
                  Text(
                    'Customer selected: ${item['selected_image']['alt_text'] ?? 'Custom image'}',
                    style: const TextStyle(
                      fontSize: 10,
                      color: Colors.green,
                    ),
                  ),
                  if (item['selected_image']['brand'] != null)
                    Text(
                      '• ${item['selected_image']['brand']}',
                      style: const TextStyle(
                        fontSize: 10,
                        color: Colors.green,
                      ),
                    ),
                  if (item['selected_image']['color'] != null)
                    Text(
                      '• ${item['selected_image']['color']}',
                      style: const TextStyle(
                        fontSize: 10,
                        color: Colors.green,
                      ),
                    ),
                ],
                const SizedBox(height: 4),
                Text(
                  '${_formatPrice(item['unit_price'])} × ${item['quantity']}',
                  style: const TextStyle(
                    fontSize: 12,
                    color: Colors.grey,
                  ),
                ),
              ],
            ),
          ),
          Text(
            _formatPrice(item['total_price'] ?? (item['unit_price'] * item['quantity'])),
            style: const TextStyle(fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }

  Widget _buildSummaryRow(String label, String value, {bool isTotal = false}) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              color: isTotal ? Colors.black : Colors.grey,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontWeight: FontWeight.bold,
              color: isTotal ? Colors.green : Colors.black,
              fontSize: isTotal ? 16 : 14,
            ),
          ),
        ],
      ),
    );
  }
}