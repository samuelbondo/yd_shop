import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/realtime_service.dart';
import '../../models/customer_models.dart';

class RealTimeOrderTracking extends StatefulWidget {
  final String orderId;
  final Function(String) onNavigate;

  const RealTimeOrderTracking({
    super.key,
    required this.orderId,
    required this.onNavigate,
  });

  @override
  State<RealTimeOrderTracking> createState() => _RealTimeOrderTrackingState();
}

class _RealTimeOrderTrackingState extends State<RealTimeOrderTracking>
    with TickerProviderStateMixin {
  CustomerOrder? _order;
  bool _loading = true;
  late AnimationController _pulseController;
  late AnimationController _progressController;
  RealtimeChannel? _orderChannel;

  final List<OrderStep> _orderSteps = [
    OrderStep('pending', 'Order Placed', Icons.shopping_bag, 'Your order has been placed'),
    OrderStep('confirmed', 'Confirmed', Icons.check_circle, 'Order confirmed by vendor'),
    OrderStep('processing', 'Processing', Icons.settings, 'Preparing your order'),
    OrderStep('out_for_delivery', 'Out for Delivery', Icons.local_shipping, 'On the way to you'),
    OrderStep('delivered', 'Delivered', Icons.done_all, 'Order delivered successfully'),
  ];

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      duration: const Duration(seconds: 2),
      vsync: this,
    )..repeat();
    _progressController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    );
    _loadOrder();
    _subscribeToOrderUpdates();
  }

  @override
  void dispose() {
    _pulseController.dispose();
    _progressController.dispose();
    _orderChannel?.unsubscribe();
    super.dispose();
  }

  Future<void> _loadOrder() async {
    try {
      final response = await Supabase.instance.client
          .from('orders')
          .select('''
            *,
            order_items(
              *,
              products(name, image_url)
            ),
            rider:riders(
              user:users(full_name, phone)
            )
          ''')
          .eq('id', widget.orderId)
          .single();

      setState(() {
        _order = CustomerOrder.fromJson(response);
        _loading = false;
      });

      // Animate progress based on current status
      final currentIndex = _orderSteps.indexWhere((step) => step.status == _order!.status);
      if (currentIndex >= 0) {
        _progressController.animateTo((currentIndex + 1) / _orderSteps.length);
      }
    } catch (e) {
      setState(() => _loading = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error loading order: $e')),
        );
      }
    }
  }

  void _subscribeToOrderUpdates() {
    _orderChannel = Supabase.instance.client
        .channel('order_${widget.orderId}')
        .onPostgresChanges(
          event: PostgresChangeEvent.update,
          schema: 'public',
          table: 'orders',
          filter: PostgresChangeFilter(
            type: PostgresChangeFilterType.eq,
            column: 'id',
            value: widget.orderId,
          ),
          callback: (payload) {
            if (mounted) {
              _loadOrder(); // Reload order data
              _showStatusUpdateNotification(payload.newRecord['status']);
            }
          },
        )
        .subscribe();
  }

  void _showStatusUpdateNotification(String newStatus) {
    final step = _orderSteps.firstWhere((s) => s.status == newStatus);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(step.icon, color: Colors.white),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Order Update!',
                    style: const TextStyle(fontWeight: FontWeight.bold),
                  ),
                  Text(step.description),
                ],
              ),
            ),
          ],
        ),
        backgroundColor: _getStatusColor(newStatus),
        duration: const Duration(seconds: 4),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        appBar: AppBar(
          title: const Text('Order Tracking'),
          backgroundColor: Colors.transparent,
          elevation: 0,
        ),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    if (_order == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Order Tracking')),
        body: const Center(
          child: Text('Order not found'),
        ),
      );
    }

    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFFF8FAFC), Color(0xFFE0F2FE), Color(0xFFDDD6FE)],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
        ),
        child: SafeArea(
          child: Column(
            children: [
              _buildHeader(),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [
                      _buildOrderInfo(),
                      const SizedBox(height: 24),
                      _buildProgressTracker(),
                      const SizedBox(height: 24),
                      _buildOrderItems(),
                      if (_order!.deliveryAddress != null) ...[
                        const SizedBox(height: 24),
                        _buildDeliveryInfo(),
                      ],
                      if (_order!.rider != null) ...[
                        const SizedBox(height: 24),
                        _buildRiderInfo(),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF4F46E5), Color(0xFF7C3AED), Color(0xFFEC4899)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      padding: const EdgeInsets.all(20),
      child: Row(
        children: [
          IconButton(
            onPressed: () => Navigator.pop(context),
            icon: const Icon(Icons.arrow_back, color: Colors.white),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Order Tracking',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  'Order #${_order!.orderNumber}',
                  style: const TextStyle(
                    color: Colors.white70,
                    fontSize: 16,
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.2),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              _getStatusText(_order!.status),
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.bold,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildOrderInfo() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withOpacity(0.6)),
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
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [_getStatusColor(_order!.status), _getStatusColor(_order!.status).withOpacity(0.8)],
                  ),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Icon(
                  _getStatusIcon(_order!.status),
                  color: Colors.white,
                  size: 24,
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Order #${_order!.orderNumber}',
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF111827),
                      ),
                    ),
                    Text(
                      'Placed on ${_formatDate(_order!.createdAt)}',
                      style: const TextStyle(
                        color: Color(0xFF6B7280),
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),
              ),
              Text(
                '${_order!.total.toStringAsFixed(0)} RWF',
                style: const TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildProgressTracker() {
    final currentIndex = _orderSteps.indexWhere((step) => step.status == _order!.status);
    
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withOpacity(0.6)),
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
            'Order Progress',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 24),
          Column(
            children: _orderSteps.asMap().entries.map((entry) {
              final index = entry.key;
              final step = entry.value;
              final isActive = index <= currentIndex;
              final isCurrent = index == currentIndex;
              final isCompleted = index < currentIndex;

              return Column(
                children: [
                  Row(
                    children: [
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 500),
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          gradient: isActive
                              ? LinearGradient(
                                  colors: [_getStatusColor(step.status), _getStatusColor(step.status).withOpacity(0.8)],
                                )
                              : null,
                          color: isActive ? null : const Color(0xFFE5E7EB),
                          shape: BoxShape.circle,
                          border: isCurrent
                              ? Border.all(color: const Color(0xFF93C5FD), width: 3)
                              : null,
                          boxShadow: isActive
                              ? [
                                  BoxShadow(
                                    color: _getStatusColor(step.status).withOpacity(0.3),
                                    blurRadius: 8,
                                    offset: const Offset(0, 4),
                                  ),
                                ]
                              : null,
                        ),
                        child: AnimatedSwitcher(
                          duration: const Duration(milliseconds: 300),
                          child: isCompleted
                              ? const Icon(Icons.check, color: Colors.white, size: 24)
                              : isCurrent
                                  ? AnimatedBuilder(
                                      animation: _pulseController,
                                      builder: (context, child) {
                                        return Transform.scale(
                                          scale: 1.0 + (_pulseController.value * 0.1),
                                          child: Icon(step.icon, color: Colors.white, size: 24),
                                        );
                                      },
                                    )
                                  : Icon(
                                      step.icon,
                                      color: isActive ? Colors.white : const Color(0xFF9CA3AF),
                                      size: 24,
                                    ),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              step.title,
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: isActive ? const Color(0xFF111827) : const Color(0xFF9CA3AF),
                              ),
                            ),
                            Text(
                              step.description,
                              style: TextStyle(
                                fontSize: 14,
                                color: isActive ? const Color(0xFF6B7280) : const Color(0xFF9CA3AF),
                              ),
                            ),
                            if (isCurrent) ...[
                              const SizedBox(height: 4),
                              Text(
                                'Current Status',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.bold,
                                  color: _getStatusColor(step.status),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                      if (isCompleted)
                        Icon(
                          Icons.check_circle,
                          color: _getStatusColor(step.status),
                          size: 20,
                        ),
                    ],
                  ),
                  if (index < _orderSteps.length - 1)
                    Container(
                      margin: const EdgeInsets.only(left: 24, top: 8, bottom: 8),
                      width: 2,
                      height: 32,
                      decoration: BoxDecoration(
                        gradient: index < currentIndex
                            ? const LinearGradient(
                                colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                              )
                            : null,
                        color: index < currentIndex ? null : const Color(0xFFE5E7EB),
                        borderRadius: BorderRadius.circular(1),
                      ),
                    ),
                ],
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildOrderItems() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.9),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withOpacity(0.6)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Order Items',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 16),
          ...(_order!.orderItems?.map((item) => Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFF9FAFB),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: const Color(0xFFE5E7EB)),
            ),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: const Color(0xFF3B82F6).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Center(
                    child: Text(
                      '${item.quantity}',
                      style: const TextStyle(
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF3B82F6),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.productName,
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          color: Color(0xFF111827),
                        ),
                      ),
                      Text(
                        '${item.price.toStringAsFixed(0)} RWF each',
                        style: const TextStyle(
                          color: Color(0xFF6B7280),
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                Text(
                  '${(item.price * item.quantity).toStringAsFixed(0)} RWF',
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF111827),
                  ),
                ),
              ],
            ),
          )) ?? []),
        ],
      ),
    );
  }

  Widget _buildDeliveryInfo() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFDEF7EC), Color(0xFFF0FDF4)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFBBF7D0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFF10B981),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.location_on, color: Colors.white, size: 20),
              ),
              const SizedBox(width: 12),
              const Text(
                'Delivery Address',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF065F46),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            _order!.deliveryAddress ?? 'No address provided',
            style: const TextStyle(
              color: Color(0xFF047857),
              fontSize: 16,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRiderInfo() {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [Color(0xFFDEF7EC), Color(0xFFF0FDF4)],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFFBBF7D0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: const Color(0xFF10B981),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(Icons.delivery_dining, color: Colors.white, size: 20),
              ),
              const SizedBox(width: 12),
              const Text(
                'Your Rider',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF065F46),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            _order!.rider?.user?.fullName ?? 'Rider not assigned yet',
            style: const TextStyle(
              color: Color(0xFF047857),
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          if (_order!.rider?.user?.phone != null)
            Text(
              _order!.rider!.user!.phone!,
              style: const TextStyle(
                color: Color(0xFF047857),
                fontSize: 14,
              ),
            ),
        ],
      ),
    );
  }

  Color _getStatusColor(String status) {
    switch (status) {
      case 'delivered':
        return const Color(0xFF10B981);
      case 'out_for_delivery':
        return const Color(0xFF3B82F6);
      case 'processing':
        return const Color(0xFFF59E0B);
      case 'confirmed':
        return const Color(0xFF8B5CF6);
      default:
        return const Color(0xFF6B7280);
    }
  }

  IconData _getStatusIcon(String status) {
    switch (status) {
      case 'delivered':
        return Icons.check_circle;
      case 'out_for_delivery':
        return Icons.local_shipping;
      case 'processing':
        return Icons.settings;
      case 'confirmed':
        return Icons.check_circle_outline;
      default:
        return Icons.shopping_bag;
    }
  }

  String _getStatusText(String status) {
    switch (status) {
      case 'out_for_delivery':
        return 'OUT FOR DELIVERY';
      case 'processing':
        return 'PROCESSING';
      case 'confirmed':
        return 'CONFIRMED';
      case 'delivered':
        return 'DELIVERED';
      default:
        return status.toUpperCase();
    }
  }

  String _formatDate(DateTime date) {
    return '${date.day}/${date.month}/${date.year}';
  }
}

class OrderStep {
  final String status;
  final String title;
  final IconData icon;
  final String description;

  OrderStep(this.status, this.title, this.icon, this.description);
}