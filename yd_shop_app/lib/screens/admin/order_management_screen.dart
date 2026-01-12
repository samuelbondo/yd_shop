import 'package:flutter/material.dart';
import '../../services/admin_service.dart';
import '../../utils/logger.dart';

class OrderManagementScreen extends StatefulWidget {
  @override
  _OrderManagementScreenState createState() => _OrderManagementScreenState();
}

class _OrderManagementScreenState extends State<OrderManagementScreen> {
  List<Map<String, dynamic>> _orders = [];
  bool _loading = true;
  String _statusFilter = 'all';

  final List<String> _statusFilters = ['all', 'pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'cancelled'];

  @override
  void initState() {
    super.initState();
    _loadOrders();
  }

  Future<void> _loadOrders() async {
    setState(() => _loading = true);
    try {
      // This would be implemented in AdminService
      // final orders = await AdminService.getAllOrders();
      setState(() {
        _orders = []; // Placeholder
        _loading = false;
      });
    } catch (e) {
      Logger.error('Failed to load orders: $e');
      setState(() => _loading = false);
    }
  }

  Future<void> _updateOrderStatus(String orderId, String status) async {
    final success = await AdminService.updateOrderStatus(orderId, status, null);
    if (success) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Order status updated successfully')),
      );
      _loadOrders();
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to update order status'), backgroundColor: Colors.red),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          Container(
            padding: EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Order Management',
                        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                      ),
                      Text(
                        'Track and manage platform orders',
                        style: TextStyle(color: Colors.grey.shade600),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: _loadOrders,
                  icon: Icon(Icons.refresh),
                ),
              ],
            ),
          ),
          // Status filters
          Container(
            padding: EdgeInsets.symmetric(horizontal: 16),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: _statusFilters.map((status) {
                  final isSelected = _statusFilter == status;
                  return Padding(
                    padding: EdgeInsets.only(right: 8),
                    child: FilterChip(
                      label: Text(status.toUpperCase()),
                      selected: isSelected,
                      onSelected: (selected) {
                        setState(() => _statusFilter = status);
                        _loadOrders();
                      },
                      selectedColor: Colors.blue.shade100,
                      checkmarkColor: Colors.blue.shade700,
                    ),
                  );
                }).toList(),
              ),
            ),
          ),
          Expanded(
            child: _loading
                ? Center(child: CircularProgressIndicator())
                : _orders.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.shopping_cart_outlined, size: 64, color: Colors.grey.shade400),
                            SizedBox(height: 16),
                            Text(
                              'No orders found',
                              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600, color: Colors.grey.shade700),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: EdgeInsets.all(16),
                        itemCount: _orders.length,
                        itemBuilder: (context, index) => Card(
                          margin: EdgeInsets.only(bottom: 12),
                          child: ListTile(
                            title: Text('Order #${_orders[index]['order_number']}'),
                            subtitle: Text('Customer: ${_orders[index]['customer_name']}'),
                            trailing: PopupMenuButton<String>(
                              onSelected: (status) => _updateOrderStatus(_orders[index]['id'], status),
                              itemBuilder: (context) => _statusFilters.skip(1).map((status) {
                                return PopupMenuItem(
                                  value: status,
                                  child: Text(status.toUpperCase()),
                                );
                              }).toList(),
                            ),
                          ),
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}