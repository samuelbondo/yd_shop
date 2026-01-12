import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import '../../services/rider_service.dart';
import '../../models/rider_models.dart';

class RiderProfileScreen extends StatefulWidget {
  const RiderProfileScreen({super.key});

  @override
  State<RiderProfileScreen> createState() => _RiderProfileScreenState();
}

class _RiderProfileScreenState extends State<RiderProfileScreen> {
  final RiderService _riderService = RiderService();
  final ImagePicker _imagePicker = ImagePicker();
  final _formKey = GlobalKey<FormState>();
  
  bool _loading = false;
  bool _uploading = false;
  List<Location> _locations = [];
  
  final _fullNameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _vehiclePlateController = TextEditingController();
  final _licenseNumberController = TextEditingController();
  
  String? _avatarUrl;
  String? _vehicleType;
  String? _locationId;
  String? _idCardUrl;
  String? _licenseUrl;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _phoneController.dispose();
    _vehiclePlateController.dispose();
    _licenseNumberController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    final user = context.read<AuthService>().user;
    if (user?.id == null) return;

    try {
      // Load locations
      final locations = await _riderService.getLocations();
      
      // Load rider profile
      final riderProfile = await _riderService.getRiderProfile(user!.id);
      
      setState(() {
        _locations = locations;
        _fullNameController.text = user.fullName ?? '';
        _phoneController.text = user.phone ?? '';
        _avatarUrl = user.avatarUrl;
        
        if (riderProfile != null) {
          _vehicleType = riderProfile.vehicleType;
          _vehiclePlateController.text = riderProfile.vehiclePlate ?? '';
          _licenseNumberController.text = riderProfile.licenseNumber ?? '';
          _locationId = riderProfile.locationId;
          _idCardUrl = riderProfile.idCardUrl;
          _licenseUrl = riderProfile.licenseUrl;
        }
      });
    } catch (e) {
      _showError('Error loading data: $e');
    }
  }

  Future<void> _uploadFile(String field) async {
    try {
      setState(() => _uploading = true);
      
      final XFile? image = await _imagePicker.pickImage(source: ImageSource.gallery);
      if (image == null) {
        setState(() => _uploading = false);
        return;
      }

      final user = context.read<AuthService>().user;
      if (user?.id == null) return;

      final imageFile = File(image.path);
      final fileName = '${user!.id}-$field-${DateTime.now().millisecondsSinceEpoch}.jpg';
      final bucket = field == 'avatar_url' ? 'user-avatars' : 'application-documents';
      final filePath = field == 'avatar_url' ? 'avatars/$fileName' : 'documents/$fileName';

      final publicUrl = await _riderService.uploadFile(imageFile, bucket, filePath);
      
      if (publicUrl != null) {
        setState(() {
          switch (field) {
            case 'avatar_url':
              _avatarUrl = publicUrl;
              break;
            case 'id_card_url':
              _idCardUrl = publicUrl;
              break;
            case 'license_url':
              _licenseUrl = publicUrl;
              break;
          }
        });
        _showSuccess('File uploaded successfully');
      } else {
        _showError('Failed to upload file');
      }
    } catch (e) {
      _showError('Error uploading file: $e');
    } finally {
      setState(() => _uploading = false);
    }
  }

  Future<void> _saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    final user = context.read<AuthService>().user;
    if (user?.id == null) return;

    setState(() => _loading = true);

    try {
      final profileData = {
        'full_name': _fullNameController.text,
        'phone': _phoneController.text,
        'avatar_url': _avatarUrl,
        'vehicle_type': _vehicleType,
        'vehicle_plate': _vehiclePlateController.text,
        'license_number': _licenseNumberController.text,
        'location_id': _locationId,
        'id_card_url': _idCardUrl,
        'license_url': _licenseUrl,
      };

      final success = await _riderService.updateRiderProfile(user!.id, profileData);
      
      if (success) {
        _showSuccess('Profile updated successfully');
        // Update auth context
        await context.read<AuthService>().refreshUser();
      } else {
        _showError('Failed to update profile');
      }
    } catch (e) {
      _showError('Error updating profile: $e');
    } finally {
      setState(() => _loading = false);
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
    return Scaffold(
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Rider Profile',
                    style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 24),

                  // Avatar Section
                  Row(
                    children: [
                      Stack(
                        children: [
                          CircleAvatar(
                            radius: 48,
                            backgroundColor: Colors.grey[200],
                            backgroundImage: _avatarUrl != null ? NetworkImage(_avatarUrl!) : null,
                            child: _avatarUrl == null 
                                ? const Icon(Icons.person, size: 48, color: Colors.grey)
                                : null,
                          ),
                          Positioned(
                            bottom: 0,
                            right: 0,
                            child: Container(
                              decoration: const BoxDecoration(
                                color: Colors.blue,
                                shape: BoxShape.circle,
                              ),
                              child: IconButton(
                                onPressed: _uploading ? null : () => _uploadFile('avatar_url'),
                                icon: const Icon(Icons.camera_alt, color: Colors.white, size: 16),
                                constraints: const BoxConstraints(minWidth: 32, minHeight: 32),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Profile Picture',
                              style: TextStyle(fontWeight: FontWeight.w600),
                            ),
                            const Text(
                              'Upload your profile photo',
                              style: TextStyle(fontSize: 12, color: Colors.grey),
                            ),
                            if (_uploading)
                              const Text(
                                'Uploading...',
                                style: TextStyle(fontSize: 12, color: Colors.blue),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 32),

                  // Personal Information
                  const Text(
                    'Personal Information',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 16),

                  Row(
                    children: [
                      Expanded(
                        child: TextFormField(
                          controller: _fullNameController,
                          decoration: const InputDecoration(
                            labelText: 'Full Name',
                            border: OutlineInputBorder(),
                          ),
                          validator: (value) {
                            if (value == null || value.isEmpty) {
                              return 'Please enter your full name';
                            }
                            return null;
                          },
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: TextFormField(
                          controller: _phoneController,
                          decoration: const InputDecoration(
                            labelText: 'Phone Number',
                            border: OutlineInputBorder(),
                            hintText: '+250 7XX XXX XXX',
                          ),
                          keyboardType: TextInputType.phone,
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  Row(
                    children: [
                      Expanded(
                        child: Consumer<AuthService>(
                          builder: (context, authService, child) {
                            return TextFormField(
                              initialValue: authService.user?.email ?? '',
                              decoration: const InputDecoration(
                                labelText: 'Email',
                                border: OutlineInputBorder(),
                              ),
                              enabled: false,
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _locationId,
                          decoration: const InputDecoration(
                            labelText: 'Location',
                            border: OutlineInputBorder(),
                          ),
                          items: _locations.map((location) {
                            return DropdownMenuItem(
                              value: location.id,
                              child: Text('${location.district} - ${location.sector}'),
                            );
                          }).toList(),
                          onChanged: (value) => setState(() => _locationId = value),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 32),

                  // Vehicle Information
                  const Text(
                    'Vehicle Information',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 16),

                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _vehicleType,
                          decoration: const InputDecoration(
                            labelText: 'Vehicle Type',
                            border: OutlineInputBorder(),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'bicycle', child: Text('Bicycle')),
                            DropdownMenuItem(value: 'motorcycle', child: Text('Motorcycle')),
                            DropdownMenuItem(value: 'car', child: Text('Car')),
                            DropdownMenuItem(value: 'van', child: Text('Van')),
                          ],
                          onChanged: (value) => setState(() => _vehicleType = value),
                          validator: (value) {
                            if (value == null || value.isEmpty) {
                              return 'Please select vehicle type';
                            }
                            return null;
                          },
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: TextFormField(
                          controller: _vehiclePlateController,
                          decoration: const InputDecoration(
                            labelText: 'Vehicle Plate Number',
                            border: OutlineInputBorder(),
                            hintText: 'RAB 123A',
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  TextFormField(
                    controller: _licenseNumberController,
                    decoration: const InputDecoration(
                      labelText: 'License Number',
                      border: OutlineInputBorder(),
                      hintText: 'Driver\'s license number',
                    ),
                  ),

                  const SizedBox(height: 32),

                  // Documents
                  const Text(
                    'Documents',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 16),

                  Row(
                    children: [
                      Expanded(
                        child: _buildDocumentUpload(
                          'ID Card',
                          _idCardUrl,
                          () => _uploadFile('id_card_url'),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: _buildDocumentUpload(
                          'Driver\'s License',
                          _licenseUrl,
                          () => _uploadFile('license_url'),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 32),

                  // Action Buttons
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: _loading || _uploading ? null : _saveProfile,
                          icon: _loading 
                              ? const SizedBox(
                                  width: 16,
                                  height: 16,
                                  child: CircularProgressIndicator(strokeWidth: 2),
                                )
                              : const Icon(Icons.save),
                          label: Text(_loading ? 'Updating...' : 'Update Profile'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: const Color(0xFF16A085),
                            foregroundColor: Colors.white,
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: OutlinedButton(
                          onPressed: _loadData,
                          style: OutlinedButton.styleFrom(
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                          child: const Text('Reset Changes'),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildDocumentUpload(String title, String? url, VoidCallback onUpload) {
    return Container(
      height: 120,
      decoration: BoxDecoration(
        border: Border.all(color: Colors.grey[300]!, width: 2, style: BorderStyle.solid),
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          if (url != null) ...[
            const Icon(Icons.description, color: Colors.green, size: 32),
            const SizedBox(height: 4),
            Text(
              '$title uploaded',
              style: const TextStyle(fontSize: 12, color: Colors.green),
            ),
            TextButton(
              onPressed: () {
                // Open document viewer
              },
              child: const Text('View Document', style: TextStyle(fontSize: 10)),
            ),
          ] else ...[
            const Icon(Icons.upload_file, color: Colors.grey, size: 32),
            const SizedBox(height: 4),
            Text(
              'Upload $title',
              style: const TextStyle(fontSize: 12, color: Colors.grey),
            ),
          ],
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: _uploading ? null : onUpload,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.blue,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
            ),
            child: const Text('Choose File', style: TextStyle(fontSize: 12)),
          ),
        ],
      ),
    );
  }
}