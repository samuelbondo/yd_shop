import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import '../../services/rider_service.dart';
import '../../models/rider_models.dart';

class DeliveryManagementScreen extends StatefulWidget {
  final Function(String) onNavigate;

  const DeliveryManagementScreen({
    super.key,
    required this.onNavigate,
  });

  @override
  State<DeliveryManagementScreen> createState() => _DeliveryManagementScreenState();
}

class _DeliveryManagementScreenState extends State<DeliveryManagementScreen> {
  final RiderService _riderService = RiderService();
  final ImagePicker _imagePicker = ImagePicker();
  
  List<DeliveryOrder> _assignedDeliveries = [];
  List<DeliveryOrder> _availableRequests = [];
  List<DeliveryOrder> _filteredDeliveries = [];
  
  bool _loading = true;
  bool _refreshing = false;
  bool _uploadingPhoto = false;
  
  String _searchTerm = '';
  String _statusFilter = 'all';
  String _dateFilter = 'all';
  String _sortBy = 'newest';
  
  DeliveryOrder? _selectedDelivery;

  @override
  void initState() {
    super.initState();
    _loadDeliveries();
  }

  Future<void> _loadDeliveries() async {
    final user = context.read<AuthService>().user;
    if (user?.id == null) return;

    setState(() => _loading = true);

    try {
      final assigned = await _riderService.getAssignedDeliveries(user!.id);
      final available = await _riderService.getAvailableDeliveries();
      
      setState(() {
        _assignedDeliveries = assigned;
        _availableRequests = available;
        _filteredDeliveries = assigned;
        _loading = false;
      });
      
      _applyFilters();
    } catch (e) {
      setState(() => _loading = false);
      _showError('Error loading deliveries: $e');
    }
  }

  Future<void> _refreshData() async {
    setState(() => _refreshing = true);
    await _loadDeliveries();
    setState(() => _refreshing = false);
  }

  void _applyFilters() {
    var filtered = List<DeliveryOrder>.from(_assignedDeliveries);

    // Search filter
    if (_searchTerm.isNotEmpty) {
      filtered = filtered.where((delivery) {
        return delivery.orderNumber.toLowerCase().contains(_searchTerm.toLowerCase()) ||
               delivery.customerName.toLowerCase().contains(_searchTerm.toLowerCase()) ||
               delivery.customerPhone.contains(_searchTerm) ||
               delivery.deliveryAddress.toLowerCase().contains(_searchTerm.toLowerCase());
      }).toList();
    }

    // Status filter
    if (_statusFilter != 'all') {
      filtered = filtered.where((delivery) => delivery.status == _statusFilter).toList();
    }

    // Date filter
    if (_dateFilter != 'all') {
      final now = DateTime.now();
      DateTime startDate;
      
      switch (_dateFilter) {
        case 'today':
          startDate = DateTime(now.year, now.month, now.day);
          break;
        case 'week':
          startDate = now.subtract(const Duration(days: 7));
          break;
        case 'month':
          startDate = now.subtract(const Duration(days: 30));
          break;
        default:
          startDate = now.subtract(const Duration(days: 365));
      }
      
      filtered = filtered.where((delivery) => delivery.createdAt.isAfter(startDate)).toList();
    }

    // Sort
    switch (_sortBy) {
      case 'newest':
        filtered.sort((a, b) => b.createdAt.compareTo(a.createdAt));
        break;
      case 'oldest':
        filtered.sort((a, b) => a.createdAt.compareTo(b.createdAt));
        break;
      case 'amount_high':
        filtered.sort((a, b) => b.total.compareTo(a.total));
        break;
      case 'amount_low':
        filtered.sort((a, b) => a.total.compareTo(b.total));
        break;
    }

    setState(() => _filteredDeliveries = filtered);
  }

  Future<void> _acceptDelivery(String orderId) async {
    final user = context.read<AuthService>().user;
    if (user?.id == null) return;

    final success = await _riderService.acceptDelivery(orderId, user!.id);
    if (success) {
      _showSuccess('Delivery accepted successfully');
      _loadDeliveries();
    } else {
      _showError('Failed to accept delivery');
    }
  }

  Future<void> _updateDeliveryStatus(String orderId, String newStatus) async {
    final user = context.read<AuthService>().user;
    if (user?.id == null) return;

    final success = await _riderService.updateDeliveryStatus(orderId, newStatus, user!.id);
    if (success) {
      _showSuccess('Status updated successfully');
      _loadDeliveries();
      setState(() => _selectedDelivery = null);
    } else {
      _showError('Failed to update status');
    }
  }

  Future<void> _uploadDeliveryPhoto(String orderId) async {
    try {
      final XFile? image = await _imagePicker.pickImage(source: ImageSource.camera);
      if (image == null) return;

      setState(() => _uploadingPhoto = true);

      final imageFile = File(image.path);
      final photoUrl = await _riderService.uploadDeliveryPhoto(orderId, imageFile);

      setState(() => _uploadingPhoto = false);

      if (photoUrl != null) {
        _showSuccess('Photo uploaded successfully');
        _loadDeliveries();
      } else {
        _showError('Failed to upload photo');
      }
    } catch (e) {
      setState(() => _uploadingPhoto = false);
      _showError('Error uploading photo: $e');
    }
  }

  String _formatPrice(double price) {
    return '${price.toStringAsFixed(0)} RWF';
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'ready_for_pickup':
        return Colors.orange;
      case 'out_for_delivery':
        return Colors.blue;
      case 'delivered':
        return Colors.green;
      default:
        return Colors.grey;
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'ready_for_pickup':
        return Icons.inventory;
      case 'out_for_delivery':
        return Icons.local_shipping;
      case 'delivered':
        return Icons.check_circle;
      default:
        return Icons.schedule;
    }
  }

  void _showError(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.red),
    );
  }

  void _showSuccess(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), backgroundColor: Colors.green),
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
          // Header
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Delivery Management',
                        style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                      ),
                      Text(
                        '${_filteredDeliveries.length} of ${_assignedDeliveries.length} deliveries',
                        style: const TextStyle(color: Colors.grey),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  onPressed: _refreshing ? null : _refreshData,
                  icon: _refreshing 
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.refresh),
                ),
              ],
            ),
          ),

          // Filters
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 16),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  TextField(
                    decoration: const InputDecoration(
                      hintText: 'Search order #, customer, phone...',
                      prefixIcon: Icon(Icons.search),
                      border: OutlineInputBorder(),
                      isDense: true,
                    ),
                    onChanged: (value) {
                      setState(() => _searchTerm = value);
                      _applyFilters();
                    },
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _statusFilter,
                          decoration: const InputDecoration(
                            labelText: 'Status',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Status')),
                            DropdownMenuItem(value: 'ready_for_pickup', child: Text('Ready for Pickup')),
                            DropdownMenuItem(value: 'out_for_delivery', child: Text('Out for Delivery')),
                            DropdownMenuItem(value: 'delivered', child: Text('Delivered')),
                          ],
                          onChanged: (value) {
                            setState(() => _statusFilter = value!);
                            _applyFilters();
                          },
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _dateFilter,
                          decoration: const InputDecoration(
                            labelText: 'Date',
                            border: OutlineInputBorder(),
                            isDense: true,
                          ),
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Time')),
                            DropdownMenuItem(value: 'today', child: Text('Today')),
                            DropdownMenuItem(value: 'week', child: Text('Last 7 Days')),
                            DropdownMenuItem(value: 'month', child: Text('Last 30 Days')),
                          ],
                          onChanged: (value) {
                            setState(() => _dateFilter = value!);
                            _applyFilters();
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          const SizedBox(height: 16),

          // Available Requests
          if (_availableRequests.isNotEmpty) ...[
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Available Delivery Requests',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Colors.blue[800],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 120,
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: _availableRequests.length,
                itemBuilder: (context, index) {
                  final request = _availableRequests[index];
                  return Container(
                    width: 300,
                    margin: const EdgeInsets.only(right: 12),
                    child: Card(
                      color: Colors.blue[50],
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    '#${request.orderNumber}',
                                    style: const TextStyle(fontWeight: FontWeight.bold),
                                  ),
                                ),
                                ElevatedButton(
                                  onPressed: () => _acceptDelivery(request.id),
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.green,
                                    foregroundColor: Colors.white,
                                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                                  ),
                                  child: const Text('Accept', style: TextStyle(fontSize: 12)),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(
                              request.customerName,
                              style: const TextStyle(fontSize: 12),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                            Text(
                              request.deliveryAddress,
                              style: const TextStyle(fontSize: 10, color: Colors.grey),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                            const Spacer(),
                            Text(
                              _formatPrice(request.total),
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                                color: Colors.green,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
            const SizedBox(height: 16),
          ],

          // Assigned Deliveries
          Expanded(
            child: _filteredDeliveries.isEmpty
                ? const Center(
                    child: Text(
                      'No deliveries assigned.',
                      style: TextStyle(color: Colors.grey),
                    ),
                  )
                : ListView.builder(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: _filteredDeliveries.length,
                    itemBuilder: (context, index) {
                      final delivery = _filteredDeliveries[index];
                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Expanded(
                                    child: Text(
                                      '#${delivery.orderNumber}',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.bold,
                                        fontSize: 16,
                                      ),
                                    ),
                                  ),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                    decoration: BoxDecoration(
                                      color: _getStatusColor(delivery.status).withOpacity(0.1),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(
                                          _getStatusIcon(delivery.status),
                                          size: 12,
                                          color: _getStatusColor(delivery.status),
                                        ),
                                        const SizedBox(width: 4),
                                        Text(
                                          delivery.status.replaceAll('_', ' ').toUpperCase(),
                                          style: TextStyle(
                                            fontSize: 10,
                                            fontWeight: FontWeight.w500,
                                            color: _getStatusColor(delivery.status),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Row(
                                children: [
                                  const Icon(Icons.person, size: 16, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Expanded(child: Text(delivery.customerName, style: const TextStyle(fontSize: 12))),
                                  const Icon(Icons.phone, size: 16, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Text(delivery.customerPhone, style: const TextStyle(fontSize: 12)),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.location_on, size: 16, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: Text(
                                      delivery.deliveryAddress,
                                      style: const TextStyle(fontSize: 12),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.attach_money, size: 16, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Text(
                                    _formatPrice(delivery.total),
                                    style: const TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.bold,
                                      color: Colors.green,
                                    ),
                                  ),
                                  const Spacer(),
                                  Text(
                                    'Items: ${delivery.items.length}',
                                    style: const TextStyle(fontSize: 10, color: Colors.grey),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 12),
                              Row(
                                children: [
                                  Expanded(
                                    child: OutlinedButton.icon(
                                      onPressed: () => setState(() => _selectedDelivery = delivery),
                                      icon: const Icon(Icons.visibility, size: 16),
                                      label: const Text('View Details'),
                                      style: OutlinedButton.styleFrom(
                                        padding: const EdgeInsets.symmetric(vertical: 8),
                                      ),
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  if (delivery.status == 'ready_for_pickup')
                                    Expanded(
                                      child: ElevatedButton(
                                        onPressed: () => _updateDeliveryStatus(delivery.id, 'out_for_delivery'),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: Colors.orange,
                                          foregroundColor: Colors.white,
                                          padding: const EdgeInsets.symmetric(vertical: 8),
                                        ),
                                        child: const Text('Mark Picked Up'),
                                      ),
                                    ),
                                  if (delivery.status == 'out_for_delivery')
                                    Expanded(
                                      child: ElevatedButton(
                                        onPressed: () => _updateDeliveryStatus(delivery.id, 'delivered'),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: Colors.green,
                                          foregroundColor: Colors.white,
                                          padding: const EdgeInsets.symmetric(vertical: 8),
                                        ),
                                        child: const Text('Mark Delivered'),
                                      ),
                                    ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}