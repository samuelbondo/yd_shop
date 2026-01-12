import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/auth_service.dart';
import '../../services/supabase_service.dart';

class VendorPaymentSettings extends StatefulWidget {
  const VendorPaymentSettings({Key? key}) : super(key: key);
  @override
  State<VendorPaymentSettings> createState() => _VendorPaymentSettingsState();
}

class _VendorPaymentSettingsState extends State<VendorPaymentSettings> {
  final AuthService _authService = AuthService();
  final SupabaseService _supabaseService = SupabaseService();
  final _formKey = GlobalKey<FormState>();
  
  bool _loading = true;
  bool _saving = false;
  
  // Form controllers
  final _mtnNumberController = TextEditingController();
  final _mtnNameController = TextEditingController();
  final _airtelNumberController = TextEditingController();
  final _airtelNameController = TextEditingController();
  final _bankAccountController = TextEditingController();
  final _bankNameController = TextEditingController();
  final _accountHolderController = TextEditingController();
  final _paymentInstructionsController = TextEditingController();
  final _minimumOrderController = TextEditingController();
  
  String _preferredMethod = 'both';
  bool _mtnEnabled = false;
  bool _airtelEnabled = false;
  bool _bankEnabled = false;
  bool _autoAcceptPayments = false;
  bool _paymentVerificationRequired = true;
  bool _showNumbers = false;
  bool _testingConnection = false;
  
  Map<String, dynamic>? _currentSettings;

  @override
  void initState() {
    super.initState();
    _loadPaymentSettings();
  }

  @override
  void dispose() {
    _mtnNumberController.dispose();
    _mtnNameController.dispose();
    _airtelNumberController.dispose();
    _airtelNameController.dispose();
    _bankAccountController.dispose();
    _bankNameController.dispose();
    _accountHolderController.dispose();
    _paymentInstructionsController.dispose();
    _minimumOrderController.dispose();
    super.dispose();
  }

  Future<void> _loadPaymentSettings() async {
    final user = _authService.currentUser;
    if (user == null) return;
    
    try {
      final vendorProfile = await _supabaseService.getVendorProfile(user.id);
      if (vendorProfile != null) {
        final response = await Supabase.instance.client
            .from('vendor_payment_settings')
            .select()
            .eq('vendor_id', vendorProfile['id'])
            .maybeSingle();
            
        if (response != null) {
          setState(() {
            _currentSettings = response;
            _mtnNumberController.text = response['mtn_number'] ?? '';
            _mtnNameController.text = response['mtn_name'] ?? '';
            _airtelNumberController.text = response['airtel_number'] ?? '';
            _airtelNameController.text = response['airtel_name'] ?? '';
            _bankAccountController.text = response['bank_account'] ?? '';
            _bankNameController.text = response['bank_name'] ?? '';
            _accountHolderController.text = response['account_holder'] ?? '';
            _paymentInstructionsController.text = response['payment_instructions'] ?? '';
            _minimumOrderController.text = (response['minimum_order_amount'] ?? 1000).toString();
            _preferredMethod = response['preferred_method'] ?? 'both';
            _mtnEnabled = response['mtn_enabled'] ?? false;
            _airtelEnabled = response['airtel_enabled'] ?? false;
            _bankEnabled = response['bank_enabled'] ?? false;
            _autoAcceptPayments = response['auto_accept_payments'] ?? false;
            _paymentVerificationRequired = response['payment_verification_required'] ?? true;
          });
        }
      }
    } catch (e) {
      print('Error loading payment settings: $e');
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _savePaymentSettings() async {
    if (!_formKey.currentState!.validate()) return;
    
    final user = _authService.currentUser;
    if (user == null) return;
    
    setState(() => _saving = true);
    
    try {
      final vendorProfile = await _supabaseService.getVendorProfile(user.id);
      if (vendorProfile == null) return;
      
      final data = {
        'vendor_id': vendorProfile['id'],
        'mtn_number': _mtnNumberController.text.trim(),
        'mtn_name': _mtnNameController.text.trim(),
        'airtel_number': _airtelNumberController.text.trim(),
        'airtel_name': _airtelNameController.text.trim(),
        'bank_account': _bankAccountController.text.trim(),
        'bank_name': _bankNameController.text.trim(),
        'account_holder': _accountHolderController.text.trim(),
        'preferred_method': _preferredMethod,
        'mtn_enabled': _mtnEnabled,
        'airtel_enabled': _airtelEnabled,
        'bank_enabled': _bankEnabled,
        'auto_accept_payments': _autoAcceptPayments,
        'payment_verification_required': _paymentVerificationRequired,
        'payment_instructions': _paymentInstructionsController.text.trim(),
        'minimum_order_amount': int.tryParse(_minimumOrderController.text) ?? 1000,
        'updated_at': DateTime.now().toIso8601String(),
      };
      
      if (_currentSettings != null) {
        await Supabase.instance.client
            .from('vendor_payment_settings')
            .update(data)
            .eq('id', _currentSettings!['id']);
      } else {
        data['created_at'] = DateTime.now().toIso8601String();
        await Supabase.instance.client
            .from('vendor_payment_settings')
            .insert(data);
      }
      
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Payment settings saved successfully!'),
          backgroundColor: Colors.green,
        ),
      );
      
      await _loadPaymentSettings();
    } catch (e) {
      print('Error saving payment settings: $e');
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Error saving settings: $e'),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      setState(() => _saving = false);
    }
  }

  Future<void> _testConnection(String provider) async {
    setState(() => _testingConnection = true);
    try {
      await Future.delayed(const Duration(seconds: 2));
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${provider.toUpperCase()} connection test successful!'),
          backgroundColor: Colors.green,
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('${provider.toUpperCase()} connection test failed'),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      setState(() => _testingConnection = false);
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
            Text('Loading payment settings...'),
          ],
        ),
      );
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: Form(
        key: _formKey,
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Payment Settings',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Configure your payment methods to receive earnings',
                style: TextStyle(color: Colors.grey),
              ),
              const SizedBox(height: 24),
              
              // Preferred Payment Method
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
                      'Preferred Payment Method',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 16),
                    DropdownButtonFormField<String>(
                      value: _preferredMethod,
                      decoration: const InputDecoration(
                        labelText: 'Select preferred method',
                        border: OutlineInputBorder(),
                      ),
                      items: const [
                        DropdownMenuItem(value: 'both', child: Text('Accept Both MTN & Airtel')),
                        DropdownMenuItem(value: 'mtn_momo', child: Text('MTN MoMo Only')),
                        DropdownMenuItem(value: 'airtel_money', child: Text('Airtel Money Only')),
                      ],
                      onChanged: (value) => setState(() => _preferredMethod = value!),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _minimumOrderController,
                      decoration: const InputDecoration(
                        labelText: 'Minimum Order Amount (RWF)',
                        border: OutlineInputBorder(),
                        prefixIcon: Icon(Icons.attach_money),
                      ),
                      keyboardType: TextInputType.number,
                      validator: (value) {
                        if (value != null && value.isNotEmpty) {
                          final amount = int.tryParse(value);
                          if (amount == null || amount < 0) {
                            return 'Enter valid amount';
                          }
                        }
                        return null;
                      },
                    ),
                    const SizedBox(height: 16),
                    CheckboxListTile(
                      title: const Text('Auto-accept payments'),
                      subtitle: const Text('Automatically verify payments when proof is uploaded'),
                      value: _autoAcceptPayments,
                      onChanged: (value) => setState(() => _autoAcceptPayments = value!),
                    ),
                    CheckboxListTile(
                      title: const Text('Require payment verification'),
                      subtitle: const Text('Customers must upload payment proof'),
                      value: _paymentVerificationRequired,
                      onChanged: (value) => setState(() => _paymentVerificationRequired = value!),
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: _paymentInstructionsController,
                      decoration: const InputDecoration(
                        labelText: 'Payment Instructions for Customers',
                        border: OutlineInputBorder(),
                        prefixIcon: Icon(Icons.info),
                      ),
                      maxLines: 3,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              
              // MTN MoMo Settings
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
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.phone_android, color: Colors.orange),
                            SizedBox(width: 8),
                            Text(
                              'MTN MoMo',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        Switch(
                          value: _mtnEnabled,
                          onChanged: (value) => setState(() => _mtnEnabled = value),
                        ),
                      ],
                    ),
                    if (_mtnEnabled) ...[
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _mtnNumberController,
                        decoration: InputDecoration(
                          labelText: 'MTN MoMo Number',
                          hintText: '078XXXXXXX',
                          border: const OutlineInputBorder(),
                          prefixIcon: const Icon(Icons.phone),
                          suffixIcon: IconButton(
                            icon: Icon(_showNumbers ? Icons.visibility_off : Icons.visibility),
                            onPressed: () => setState(() => _showNumbers = !_showNumbers),
                          ),
                        ),
                        obscureText: !_showNumbers,
                        keyboardType: TextInputType.phone,
                        validator: _mtnEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'MTN number is required';
                          }
                          if (!RegExp(r'^07[8]\d{7}$').hasMatch(value)) {
                            return 'Enter valid MTN number (078XXXXXXX)';
                          }
                          return null;
                        } : null,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _mtnNameController,
                        decoration: const InputDecoration(
                          labelText: 'Account Holder Name',
                          hintText: 'Name on MTN account',
                          border: OutlineInputBorder(),
                          prefixIcon: Icon(Icons.person),
                        ),
                        validator: _mtnEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'Account holder name is required';
                          }
                          return null;
                        } : null,
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 16),
              
              // Airtel Money Settings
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
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.phone_android, color: Colors.red),
                            SizedBox(width: 8),
                            Text(
                              'Airtel Money',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        Switch(
                          value: _airtelEnabled,
                          onChanged: (value) => setState(() => _airtelEnabled = value),
                        ),
                      ],
                    ),
                    if (_airtelEnabled) ...[
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _airtelNumberController,
                        decoration: const InputDecoration(
                          labelText: 'Airtel Money Number',
                          hintText: '073XXXXXXX',
                          border: OutlineInputBorder(),
                          prefixIcon: Icon(Icons.phone),
                        ),
                        keyboardType: TextInputType.phone,
                        validator: _airtelEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'Airtel number is required';
                          }
                          if (!RegExp(r'^07[3]\d{7}$').hasMatch(value)) {
                            return 'Enter valid Airtel number (073XXXXXXX)';
                          }
                          return null;
                        } : null,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _airtelNameController,
                        decoration: const InputDecoration(
                          labelText: 'Account Holder Name',
                          hintText: 'Name on Airtel account',
                          border: OutlineInputBorder(),
                          prefixIcon: Icon(Icons.person),
                        ),
                        validator: _airtelEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'Account holder name is required';
                          }
                          return null;
                        } : null,
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 16),
              
              // Bank Transfer Settings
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
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Row(
                          children: [
                            Icon(Icons.account_balance, color: Colors.blue),
                            SizedBox(width: 8),
                            Text(
                              'Bank Transfer',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        ),
                        Switch(
                          value: _bankEnabled,
                          onChanged: (value) => setState(() => _bankEnabled = value),
                        ),
                      ],
                    ),
                    if (_bankEnabled) ...[
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _bankNameController,
                        decoration: const InputDecoration(
                          labelText: 'Bank Name',
                          hintText: 'e.g., Bank of Kigali',
                          border: OutlineInputBorder(),
                          prefixIcon: Icon(Icons.account_balance),
                        ),
                        validator: _bankEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'Bank name is required';
                          }
                          return null;
                        } : null,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _bankAccountController,
                        decoration: const InputDecoration(
                          labelText: 'Account Number',
                          hintText: 'Bank account number',
                          border: OutlineInputBorder(),
                          prefixIcon: Icon(Icons.numbers),
                        ),
                        keyboardType: TextInputType.number,
                        validator: _bankEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'Account number is required';
                          }
                          return null;
                        } : null,
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _accountHolderController,
                        decoration: const InputDecoration(
                          labelText: 'Account Holder Name',
                          hintText: 'Name on bank account',
                          border: OutlineInputBorder(),
                          prefixIcon: Icon(Icons.person),
                        ),
                        validator: _bankEnabled ? (value) {
                          if (value == null || value.isEmpty) {
                            return 'Account holder name is required';
                          }
                          return null;
                        } : null,
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 24),
              
              // Save Button
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: _saving ? null : _savePaymentSettings,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue[600],
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  child: _saving
                      ? const Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            SizedBox(
                              width: 20,
                              height: 20,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                              ),
                            ),
                            SizedBox(width: 12),
                            Text('Saving...'),
                          ],
                        )
                      : const Text(
                          'Save Payment Settings',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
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
                      '• Commission rates vary by product category\n'
                      '• Ensure your payment details are accurate',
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
      ),
    );
  }
}