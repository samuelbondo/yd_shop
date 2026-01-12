import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'dart:io';
import 'package:file_picker/file_picker.dart';

class BecomeRiderScreen extends StatefulWidget {
  final Function(String) onNavigate;
  
  const BecomeRiderScreen({super.key, required this.onNavigate});

  @override
  State<BecomeRiderScreen> createState() => _BecomeRiderScreenState();
}

class _BecomeRiderScreenState extends State<BecomeRiderScreen> {
  final _formKey = GlobalKey<FormState>();
  final _fullNameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _addressController = TextEditingController();
  final _vehiclePlateController = TextEditingController();
  
  String _locationId = '';
  String _vehicleType = '';
  File? _idCardFile;
  File? _licenseFile;
  File? _vehiclePhotoFile;
  List<Map<String, dynamic>> _locations = [];
  bool _submitting = false;
  bool _submitted = false;
  String _error = '';
  bool _agreeToTerms = false;

  @override
  void initState() {
    super.initState();
    _loadLocations();
  }

  Future<void> _loadLocations() async {
    try {
      final response = await Supabase.instance.client
          .from('locations')
          .select('id, district, sector')
          .eq('is_active', true)
          .order('district');
      
      setState(() {
        _locations = List<Map<String, dynamic>>.from(response);
      });
    } catch (e) {
      // Handle error silently
    }
  }

  Future<void> _pickFile(String type) async {
    try {
      FilePickerResult? result = await FilePicker.platform.pickFiles(
        type: FileType.custom,
        allowedExtensions: ['jpg', 'jpeg', 'png', 'pdf'],
      );

      if (result != null) {
        File file = File(result.files.single.path!);
        if (file.lengthSync() > 5 * 1024 * 1024) {
          setState(() {
            _error = 'File too large (max 5MB)';
          });
          return;
        }
        
        setState(() {
          switch (type) {
            case 'idCard':
              _idCardFile = file;
              break;
            case 'license':
              _licenseFile = file;
              break;
            case 'vehiclePhoto':
              _vehiclePhotoFile = file;
              break;
          }
          _error = '';
        });
      }
    } catch (e) {
      setState(() {
        _error = 'Failed to pick file';
      });
    }
  }

  Future<String> _uploadDocument(File file, String folder) async {
    final fileExt = file.path.split('.').last;
    final fileName = '${DateTime.now().millisecondsSinceEpoch}-${DateTime.now().microsecond}.$fileExt';
    
    await Supabase.instance.client.storage
        .from('vendor-documents')
        .upload('$folder/$fileName', file);

    return Supabase.instance.client.storage
        .from('vendor-documents')
        .getPublicUrl('$folder/$fileName');
  }

  Future<void> _submitApplication() async {
    if (!_formKey.currentState!.validate() || !_agreeToTerms) {
      setState(() {
        _error = 'Please fill all required fields and agree to terms';
      });
      return;
    }

    if (_idCardFile == null || _licenseFile == null || _vehiclePhotoFile == null) {
      setState(() {
        _error = 'Please upload all required documents';
      });
      return;
    }

    setState(() {
      _submitting = true;
      _error = '';
    });

    try {
      // Upload documents
      final idCardUrl = await _uploadDocument(_idCardFile!, 'rider-id-cards');
      final licenseUrl = await _uploadDocument(_licenseFile!, 'rider-licenses');
      final vehiclePhotoUrl = await _uploadDocument(_vehiclePhotoFile!, 'rider-vehicles');

      // Submit application
      await Supabase.instance.client
          .from('rider_applications')
          .insert({
        'user_id': null,
        'full_name': _fullNameController.text,
        'phone': _phoneController.text,
        'email': _emailController.text,
        'location_id': _locationId,
        'address': _addressController.text,
        'vehicle_type': _vehicleType,
        'vehicle_plate': _vehiclePlateController.text,
        'id_card_url': idCardUrl,
        'license_url': licenseUrl,
        'vehicle_photo_url': vehiclePhotoUrl,
        'status': 'pending'
      });

      setState(() {
        _submitted = true;
      });
    } catch (e) {
      setState(() {
        _error = 'Failed to submit application: ${e.toString()}';
      });
    } finally {
      setState(() {
        _submitting = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_submitted) {
      return Scaffold(
        backgroundColor: const Color(0xFFF9FAFB),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 80,
                  height: 80,
                  decoration: const BoxDecoration(
                    color: Color(0xFFDCFCE7),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.check,
                    color: Color(0xFF059669),
                    size: 40,
                  ),
                ),
                const SizedBox(height: 24),
                const Text(
                  'Application Submitted!',
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF111827),
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 16),
                Text(
                  'Thank you for your interest in becoming a rider on Young Devs Market. Our team will review your application and get back to you within 2-3 business days.\n\nNext Steps:\n1. We\'ll review your application\n2. If approved, we\'ll send you an account creation link to: ${_emailController.text}\n3. You\'ll create your password using the link\n4. You can then access your rider dashboard',
                  style: const TextStyle(
                    fontSize: 16,
                    color: Color(0xFF6B7280),
                    height: 1.5,
                  ),
                  textAlign: TextAlign.left,
                ),
                const SizedBox(height: 32),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => widget.onNavigate('home'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF2563EB),
                      foregroundColor: Colors.white,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: const Text(
                      'Back to Home',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF3F4F6),
      body: SingleChildScrollView(
        child: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [Color(0xFFDEF7EC), Color(0xFFFEFBFF), Color(0xFFF3E8FF)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              children: [
                const SizedBox(height: 48),
                // Back button
                Row(
                  children: [
                    GestureDetector(
                      onTap: () => widget.onNavigate('home'),
                      child: const Row(
                        children: [
                          Icon(Icons.arrow_back, color: Color(0xFF6B7280)),
                          SizedBox(width: 8),
                          Text(
                            'Back to Home',
                            style: TextStyle(
                              color: Color(0xFF6B7280),
                              fontSize: 16,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 32),
                // Header
                Column(
                  children: [
                    Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(16),
                        gradient: const LinearGradient(
                          colors: [Color(0xFF059669), Color(0xFF047857)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.1),
                            blurRadius: 8,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: const Icon(
                        Icons.delivery_dining,
                        color: Colors.white,
                        size: 40,
                      ),
                    ),
                    const SizedBox(height: 24),
                    const Text(
                      'Become a Rider',
                      style: TextStyle(
                        fontSize: 32,
                        fontWeight: FontWeight.bold,
                        color: Color(0xFF111827),
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 16),
                    const Text(
                      'Earn money on your schedule by delivering orders in your area',
                      style: TextStyle(
                        fontSize: 20,
                        color: Color(0xFF6B7280),
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
                const SizedBox(height: 32),
                // Benefits
                Container(
                  padding: const EdgeInsets.all(24),
                  decoration: BoxDecoration(
                    color: const Color(0xFFDCFCE7),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Why join us?',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Color(0xFF064E3B),
                        ),
                      ),
                      const SizedBox(height: 12),
                      _buildBenefitItem('Flexible working hours'),
                      _buildBenefitItem('Competitive delivery fees'),
                      _buildBenefitItem('Weekly payments'),
                      _buildBenefitItem('Support and training'),
                    ],
                  ),
                ),
                const SizedBox(height: 32),
                // Form
                Container(
                  padding: const EdgeInsets.all(32),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.1),
                        blurRadius: 20,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Application Form',
                          style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFF111827),
                          ),
                        ),
                        const SizedBox(height: 8),
                        const Text(
                          'Fill out the form below to get started',
                          style: TextStyle(
                            fontSize: 16,
                            color: Color(0xFF6B7280),
                          ),
                        ),
                        const SizedBox(height: 32),
                        if (_error.isNotEmpty) ...[
                          Container(
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEF2F2),
                              border: Border.all(color: const Color(0xFFFECACA)),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Row(
                              children: [
                                const Icon(
                                  Icons.error_outline,
                                  color: Color(0xFFDC2626),
                                  size: 20,
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      const Text(
                                        'Error',
                                        style: TextStyle(
                                          color: Color(0xFF991B1B),
                                          fontWeight: FontWeight.w600,
                                          fontSize: 14,
                                        ),
                                      ),
                                      Text(
                                        _error,
                                        style: const TextStyle(
                                          color: Color(0xFFB91C1C),
                                          fontSize: 14,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 24),
                        ],
                        _buildTextField(
                          controller: _fullNameController,
                          label: 'Full Name *',
                          placeholder: 'Your full name',
                          validator: (value) => value?.isEmpty == true ? 'Required' : null,
                        ),
                        const SizedBox(height: 24),
                        Row(
                          children: [
                            Expanded(
                              child: _buildTextField(
                                controller: _phoneController,
                                label: 'Phone *',
                                placeholder: '+250 788 000 000',
                                validator: (value) => value?.isEmpty == true ? 'Required' : null,
                              ),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: _buildTextField(
                                controller: _emailController,
                                label: 'Email *',
                                placeholder: 'you@example.com',
                                validator: (value) => value?.isEmpty == true ? 'Required' : null,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 24),
                        Row(
                          children: [
                            Expanded(
                              child: _buildDropdown(
                                label: 'Location *',
                                value: _locationId,
                                items: [
                                  {'value': '', 'label': 'Select location'},
                                  ..._locations.map((loc) => {
                                    'value': loc['id'],
                                    'label': '${loc['district']}, ${loc['sector']}'
                                  }),
                                ],
                                onChanged: (value) => setState(() => _locationId = value!),
                              ),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: _buildDropdown(
                                label: 'Vehicle Type *',
                                value: _vehicleType,
                                items: [
                                  {'value': '', 'label': 'Select vehicle'},
                                  {'value': 'bicycle', 'label': 'Bicycle'},
                                  {'value': 'motorcycle', 'label': 'Motorcycle'},
                                  {'value': 'car', 'label': 'Car'},
                                  {'value': 'van', 'label': 'Van'},
                                ],
                                onChanged: (value) => setState(() => _vehicleType = value!),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 24),
                        _buildTextField(
                          controller: _addressController,
                          label: 'Address *',
                          placeholder: 'Your address',
                          validator: (value) => value?.isEmpty == true ? 'Required' : null,
                        ),
                        const SizedBox(height: 24),
                        if (['motorcycle', 'car', 'van'].contains(_vehicleType)) ...[
                          _buildTextField(
                            controller: _vehiclePlateController,
                            label: 'Vehicle Plate Number *',
                            placeholder: 'RAA 123 A',
                            validator: (value) => value?.isEmpty == true ? 'Required' : null,
                          ),
                          const SizedBox(height: 24),
                        ],
                        const Divider(),
                        const SizedBox(height: 24),
                        const Text(
                          'Documents *',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: Color(0xFF111827),
                          ),
                        ),
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            Expanded(
                              child: _buildFileUpload(
                                label: 'ID Card',
                                file: _idCardFile,
                                onTap: () => _pickFile('idCard'),
                              ),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: _buildFileUpload(
                                label: 'License',
                                file: _licenseFile,
                                onTap: () => _pickFile('license'),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 16),
                        _buildFileUpload(
                          label: 'Vehicle Photo',
                          file: _vehiclePhotoFile,
                          onTap: () => _pickFile('vehiclePhoto'),
                        ),
                        const SizedBox(height: 24),
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Checkbox(
                              value: _agreeToTerms,
                              onChanged: (value) => setState(() => _agreeToTerms = value!),
                            ),
                            const Expanded(
                              child: Text(
                                'I agree to the Terms of Service and Rider Agreement',
                                style: TextStyle(
                                  fontSize: 14,
                                  color: Color(0xFF6B7280),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 32),
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: _submitting ? null : _submitApplication,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF059669),
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(12),
                              ),
                              elevation: 4,
                            ),
                            child: _submitting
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
                                      Text(
                                        'Submitting Application...',
                                        style: TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w600,
                                        ),
                                      ),
                                    ],
                                  )
                                : const Text(
                                    'Submit Application',
                                    style: TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                // Info box
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF3C7),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Icon(
                        Icons.info_outline,
                        color: Color(0xFFD97706),
                        size: 20,
                      ),
                      SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'Application Review',
                              style: TextStyle(
                                color: Color(0xFF92400E),
                                fontWeight: FontWeight.w600,
                                fontSize: 14,
                              ),
                            ),
                            SizedBox(height: 4),
                            Text(
                              'Applications are typically reviewed within 2-3 business days. You\'ll receive an email notification once your application is processed.',
                              style: TextStyle(
                                color: Color(0xFFA16207),
                                fontSize: 14,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 48),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBenefitItem(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          const Icon(
            Icons.check,
            color: Color(0xFF059669),
            size: 16,
          ),
          const SizedBox(width: 8),
          Text(
            text,
            style: const TextStyle(
              color: Color(0xFF065F46),
              fontSize: 14,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required String placeholder,
    String? Function(String?)? validator,
    int maxLines = 1,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: Color(0xFF374151),
          ),
        ),
        const SizedBox(height: 4),
        TextFormField(
          controller: controller,
          validator: validator,
          maxLines: maxLines,
          decoration: InputDecoration(
            hintText: placeholder,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
              borderSide: const BorderSide(color: Color(0xFFD1D5DB)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
              borderSide: const BorderSide(color: Color(0xFF059669), width: 2),
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          ),
        ),
      ],
    );
  }

  Widget _buildDropdown({
    required String label,
    required String value,
    required List<Map<String, String>> items,
    required void Function(String?) onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: Color(0xFF374151),
          ),
        ),
        const SizedBox(height: 4),
        DropdownButtonFormField<String>(
          value: value.isEmpty ? null : value,
          onChanged: onChanged,
          decoration: InputDecoration(
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
              borderSide: const BorderSide(color: Color(0xFFD1D5DB)),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
              borderSide: const BorderSide(color: Color(0xFF059669), width: 2),
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          ),
          items: items.map((item) => DropdownMenuItem(
            value: item['value'],
            child: Text(item['label']!),
          )).toList(),
        ),
      ],
    );
  }

  Widget _buildFileUpload({
    required String label,
    required File? file,
    required VoidCallback onTap,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: const TextStyle(
            fontSize: 14,
            fontWeight: FontWeight.w500,
            color: Color(0xFF374151),
          ),
        ),
        const SizedBox(height: 8),
        GestureDetector(
          onTap: onTap,
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              border: Border.all(
                color: file != null ? const Color(0xFF059669) : const Color(0xFFD1D5DB),
                width: file != null ? 2 : 1,
              ),
              borderRadius: BorderRadius.circular(8),
              color: file != null ? const Color(0xFFDCFCE7) : Colors.white,
            ),
            child: file != null
                ? Row(
                    children: [
                      const Icon(
                        Icons.check_circle,
                        color: Color(0xFF059669),
                        size: 20,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          file.path.split('/').last,
                          style: const TextStyle(
                            color: Color(0xFF065F46),
                            fontSize: 12,
                          ),
                        ),
                      ),
                      GestureDetector(
                        onTap: () => setState(() {
                          if (label == 'ID Card') {
                            _idCardFile = null;
                          } else if (label == 'License') {
                            _licenseFile = null;
                          } else {
                            _vehiclePhotoFile = null;
                          }
                        }),
                        child: const Icon(
                          Icons.close,
                          color: Color(0xFFDC2626),
                          size: 16,
                        ),
                      ),
                    ],
                  )
                : const Column(
                    children: [
                      Icon(
                        Icons.upload_file,
                        color: Color(0xFF9CA3AF),
                        size: 24,
                      ),
                      SizedBox(height: 8),
                      Text(
                        'Click to upload',
                        style: TextStyle(
                          color: Color(0xFF6B7280),
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      ],
    );
  }
}