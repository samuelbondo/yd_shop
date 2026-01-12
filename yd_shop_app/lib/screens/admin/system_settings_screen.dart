import 'package:flutter/material.dart';
import '../../services/admin_dashboard_service.dart';

class SystemSettingsScreen extends StatefulWidget {
  @override
  _SystemSettingsScreenState createState() => _SystemSettingsScreenState();
}

class _SystemSettingsScreenState extends State<SystemSettingsScreen> {
  Map<String, dynamic> _settings = {};
  bool _loading = true;
  bool _saving = false;

  // Controllers for form fields
  final _platformCommissionController = TextEditingController();
  final _mtnNumberController = TextEditingController();
  final _mtnNameController = TextEditingController();
  final _airtelNumberController = TextEditingController();
  final _airtelNameController = TextEditingController();
  final _minOrderFreeDeliveryController = TextEditingController();
  final _expressDeliveryFeeController = TextEditingController();
  final _supportPhoneController = TextEditingController();
  final _supportEmailController = TextEditingController();
  final _supportWhatsappController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadSettings();
  }

  @override
  void dispose() {
    _platformCommissionController.dispose();
    _mtnNumberController.dispose();
    _mtnNameController.dispose();
    _airtelNumberController.dispose();
    _airtelNameController.dispose();
    _minOrderFreeDeliveryController.dispose();
    _expressDeliveryFeeController.dispose();
    _supportPhoneController.dispose();
    _supportEmailController.dispose();
    _supportWhatsappController.dispose();
    super.dispose();
  }

  Future<void> _loadSettings() async {
    try {
      final settings = await AdminDashboardService.getSystemSettings();
      setState(() {
        _settings = settings;
        _loading = false;
      });
      _populateControllers();
    } catch (e) {
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load settings: $e')),
      );
    }
  }

  void _populateControllers() {
    // Platform commission
    final commission = _settings['platform_commission'];
    if (commission != null) {
      _platformCommissionController.text = commission['percentage']?.toString() ?? '5';
    }

    // Mobile money settings
    final momoInfo = _settings['momo_payment_info'];
    if (momoInfo != null) {
      _mtnNumberController.text = momoInfo['mtn_number'] ?? '';
      _mtnNameController.text = momoInfo['mtn_name'] ?? '';
      _airtelNumberController.text = momoInfo['airtel_number'] ?? '';
      _airtelNameController.text = momoInfo['airtel_name'] ?? '';
    }

    // Delivery settings
    final deliverySettings = _settings['delivery_settings'];
    if (deliverySettings != null) {
      _minOrderFreeDeliveryController.text = deliverySettings['min_order_free_delivery']?.toString() ?? '50000';
      _expressDeliveryFeeController.text = deliverySettings['express_delivery_fee']?.toString() ?? '2000';
    }

    // Support contact
    final supportContact = _settings['support_contact'];
    if (supportContact != null) {
      _supportPhoneController.text = supportContact['phone'] ?? '';
      _supportEmailController.text = supportContact['email'] ?? '';
      _supportWhatsappController.text = supportContact['whatsapp'] ?? '';
    }
  }

  Future<void> _saveSettings() async {
    setState(() => _saving = true);
    try {
      // Save platform commission
      await AdminDashboardService.updateSystemSetting('platform_commission', {
        'percentage': double.tryParse(_platformCommissionController.text) ?? 5.0,
      });

      // Save mobile money settings
      await AdminDashboardService.updateSystemSetting('momo_payment_info', {
        'mtn_number': _mtnNumberController.text,
        'mtn_name': _mtnNameController.text,
        'airtel_number': _airtelNumberController.text,
        'airtel_name': _airtelNameController.text,
      });

      // Save delivery settings
      await AdminDashboardService.updateSystemSetting('delivery_settings', {
        'min_order_free_delivery': double.tryParse(_minOrderFreeDeliveryController.text) ?? 50000,
        'express_delivery_fee': double.tryParse(_expressDeliveryFeeController.text) ?? 2000,
      });

      // Save support contact
      await AdminDashboardService.updateSystemSetting('support_contact', {
        'phone': _supportPhoneController.text,
        'email': _supportEmailController.text,
        'whatsapp': _supportWhatsappController.text,
      });

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Settings saved successfully')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to save settings: $e')),
      );
    } finally {
      setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildHeader(),
          SizedBox(height: 16),
          Expanded(child: _buildSettingsForm()),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'System Settings',
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
              Text(
                'Configure platform settings and preferences',
                style: TextStyle(
                  color: Colors.grey.shade600,
                  fontSize: 16,
                ),
              ),
            ],
          ),
        ),
        ElevatedButton.icon(
          onPressed: _saving ? null : _saveSettings,
          icon: _saving ? SizedBox(
            width: 16,
            height: 16,
            child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white),
          ) : Icon(Icons.save),
          label: Text(_saving ? 'Saving...' : 'Save Settings'),
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.blue.shade600,
            foregroundColor: Colors.white,
            padding: EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          ),
        ),
      ],
    );
  }

  Widget _buildSettingsForm() {
    if (_loading) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading settings...'),
          ],
        ),
      );
    }

    return SingleChildScrollView(
      child: Column(
        children: [
          _buildCommissionSettings(),
          SizedBox(height: 24),
          _buildPaymentSettings(),
          SizedBox(height: 24),
          _buildDeliverySettings(),
          SizedBox(height: 24),
          _buildSupportSettings(),
        ],
      ),
    );
  }

  Widget _buildCommissionSettings() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.percent, color: Colors.blue.shade600),
              SizedBox(width: 12),
              Text(
                'Platform Commission',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          TextField(
            controller: _platformCommissionController,
            decoration: InputDecoration(
              labelText: 'Commission Percentage (%)',
              hintText: 'Enter commission percentage (e.g., 5)',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              suffixText: '%',
            ),
            keyboardType: TextInputType.number,
          ),
          SizedBox(height: 8),
          Text(
            'Percentage commission charged on vendor sales',
            style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
          ),
        ],
      ),
    );
  }

  Widget _buildPaymentSettings() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.payment, color: Colors.green.shade600),
              SizedBox(width: 12),
              Text(
                'Mobile Money Settings',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _mtnNumberController,
                  decoration: InputDecoration(
                    labelText: 'MTN MoMo Number',
                    hintText: '0788000000',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: TextField(
                  controller: _mtnNameController,
                  decoration: InputDecoration(
                    labelText: 'MTN MoMo Name',
                    hintText: 'Young Devs Ltd',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _airtelNumberController,
                  decoration: InputDecoration(
                    labelText: 'Airtel Money Number',
                    hintText: '0738000000',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: TextField(
                  controller: _airtelNameController,
                  decoration: InputDecoration(
                    labelText: 'Airtel Money Name',
                    hintText: 'Young Devs Ltd',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                ),
              ),
            ],
          ),
          SizedBox(height: 8),
          Text(
            'Mobile money account details for customer payments',
            style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
          ),
        ],
      ),
    );
  }

  Widget _buildDeliverySettings() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.local_shipping, color: Colors.orange.shade600),
              SizedBox(width: 12),
              Text(
                'Delivery Settings',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _minOrderFreeDeliveryController,
                  decoration: InputDecoration(
                    labelText: 'Minimum Order for Free Delivery (RWF)',
                    hintText: '50000',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    prefixText: 'RWF ',
                  ),
                  keyboardType: TextInputType.number,
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: TextField(
                  controller: _expressDeliveryFeeController,
                  decoration: InputDecoration(
                    labelText: 'Express Delivery Fee (RWF)',
                    hintText: '2000',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    prefixText: 'RWF ',
                  ),
                  keyboardType: TextInputType.number,
                ),
              ),
            ],
          ),
          SizedBox(height: 8),
          Text(
            'Configure delivery fee structure and thresholds',
            style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
          ),
        ],
      ),
    );
  }

  Widget _buildSupportSettings() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.support_agent, color: Colors.purple.shade600),
              SizedBox(width: 12),
              Text(
                'Customer Support Contact',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          TextField(
            controller: _supportPhoneController,
            decoration: InputDecoration(
              labelText: 'Support Phone Number',
              hintText: '+250788000000',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              prefixIcon: Icon(Icons.phone),
            ),
          ),
          SizedBox(height: 16),
          TextField(
            controller: _supportEmailController,
            decoration: InputDecoration(
              labelText: 'Support Email',
              hintText: 'support@youngdevsmarket.rw',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              prefixIcon: Icon(Icons.email),
            ),
          ),
          SizedBox(height: 16),
          TextField(
            controller: _supportWhatsappController,
            decoration: InputDecoration(
              labelText: 'WhatsApp Number',
              hintText: '+250788000000',
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(8),
              ),
              prefixIcon: Icon(Icons.chat),
            ),
          ),
          SizedBox(height: 8),
          Text(
            'Contact information displayed to customers for support',
            style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
          ),
        ],
      ),
    );
  }
}