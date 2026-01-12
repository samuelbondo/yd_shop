import 'package:flutter/material.dart';
import '../../services/admin_service_complete.dart';
import '../../models/admin_models_complete.dart';

class ApplicationManagementScreenComplete extends StatefulWidget {
  const ApplicationManagementScreenComplete({super.key});

  @override
  State<ApplicationManagementScreenComplete> createState() => _ApplicationManagementScreenCompleteState();
}

class _ApplicationManagementScreenCompleteState extends State<ApplicationManagementScreenComplete>
    with SingleTickerProviderStateMixin {
  final AdminServiceComplete _adminService = AdminServiceComplete();
  late TabController _tabController;
  
  List<Application> applications = [];
  bool loading = true;
  String? processing;
  Application? selectedApp;
  final TextEditingController _adminNotesController = TextEditingController();
  String error = '';

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _tabController.addListener(_onTabChanged);
    _fetchApplications();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _adminNotesController.dispose();
    super.dispose();
  }

  void _onTabChanged() {
    if (_tabController.indexIsChanging) {
      _fetchApplications();
    }
  }

  String get _currentType => _tabController.index == 0 ? 'vendor' : 'rider';

  Future<void> _fetchApplications() async {
    setState(() {
      loading = true;
      error = '';
    });

    try {
      final apps = await _adminService.getApplications(_currentType);
      setState(() => applications = apps);
    } catch (e) {
      setState(() => error = 'Failed to load applications: $e');
    } finally {
      setState(() => loading = false);
    }
  }

  Future<void> _handleApprove(String applicationId) async {
    setState(() => processing = applicationId);
    try {
      final result = await _adminService.approveApplication(
        applicationId,
        _currentType,
        _adminNotesController.text.trim().isEmpty ? null : _adminNotesController.text.trim(),
      );

      if (result['success'] == true) {
        await _fetchApplications();
        setState(() {
          selectedApp = null;
          _adminNotesController.clear();
        });
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              '$_currentType application approved successfully! Account creation email will be sent to ${result['email']}',
            ),
            backgroundColor: Colors.green,
          ),
        );
      } else {
        throw Exception(result['error'] ?? 'Approval failed');
      }
    } catch (e) {
      setState(() => error = 'Failed to approve application: $e');
    } finally {
      setState(() => processing = null);
    }
  }

  Future<void> _handleReject(String applicationId) async {
    if (_adminNotesController.text.trim().isEmpty) {
      setState(() => error = 'Please provide a reason for rejection');
      return;
    }

    setState(() => processing = applicationId);
    try {
      final result = await _adminService.rejectApplication(
        applicationId,
        _currentType,
        _adminNotesController.text.trim(),
      );

      if (result['success'] == true) {
        await _fetchApplications();
        setState(() {
          selectedApp = null;
          _adminNotesController.clear();
        });
        
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              '$_currentType application rejected. Notification sent to ${result['email']}',
            ),
            backgroundColor: Colors.orange,
          ),
        );
      } else {
        throw Exception(result['error'] ?? 'Rejection failed');
      }
    } catch (e) {
      setState(() => error = 'Failed to reject application: $e');
    } finally {
      setState(() => processing = null);
    }
  }

  Widget _getStatusBadge(String status) {
    Color backgroundColor;
    Color textColor;
    Color borderColor;

    switch (status) {
      case 'pending':
        backgroundColor = Colors.yellow.withOpacity(0.1);
        textColor = Colors.orange.shade800;
        borderColor = Colors.yellow.shade200;
        break;
      case 'approved':
        backgroundColor = Colors.green.withOpacity(0.1);
        textColor = Colors.green.shade800;
        borderColor = Colors.green.shade200;
        break;
      case 'rejected':
        backgroundColor = Colors.red.withOpacity(0.1);
        textColor = Colors.red.shade800;
        borderColor = Colors.red.shade200;
        break;
      default:
        backgroundColor = Colors.grey.withOpacity(0.1);
        textColor = Colors.grey.shade800;
        borderColor = Colors.grey.shade200;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: borderColor),
      ),
      child: Text(
        status.toUpperCase(),
        style: TextStyle(
          color: textColor,
          fontSize: 10,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }

  String _formatDate(DateTime date) {
    return '${date.day}/${date.month}/${date.year} ${date.hour.toString().padLeft(2, '0')}:${date.minute.toString().padLeft(2, '0')}';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Application Management'),
        backgroundColor: const Color(0xFF2563EB),
        foregroundColor: Colors.white,
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: Colors.white,
          labelColor: Colors.white,
          unselectedLabelColor: Colors.white70,
          tabs: const [
            Tab(
              icon: Icon(Icons.store),
              text: 'Vendor Applications',
            ),
            Tab(
              icon: Icon(Icons.local_shipping),
              text: 'Rider Applications',
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          if (error.isNotEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              color: Colors.red.withOpacity(0.1),
              child: Row(
                children: [
                  const Icon(Icons.error, color: Colors.red),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Error',
                          style: TextStyle(
                            color: Colors.red,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          error,
                          style: const TextStyle(color: Colors.red),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                _buildApplicationsList(),
                _buildApplicationsList(),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildApplicationsList() {
    if (loading) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading applications...'),
          ],
        ),
      );
    }

    if (applications.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: _currentType == 'vendor' ? Colors.blue.withOpacity(0.1) : Colors.green.withOpacity(0.1),
                shape: BoxShape.circle,
              ),
              child: Icon(
                _currentType == 'vendor' ? Icons.store : Icons.local_shipping,
                size: 32,
                color: _currentType == 'vendor' ? Colors.blue : Colors.green,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              'No $_currentType applications',
              style: const TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w500,
                color: Colors.grey,
              ),
            ),
            Text(
              'No $_currentType applications have been submitted yet.',
              style: TextStyle(color: Colors.grey[600]),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _fetchApplications,
      child: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: applications.length,
        itemBuilder: (context, index) {
          final app = applications[index];
          return Card(
            margin: const EdgeInsets.only(bottom: 12),
            elevation: 2,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
            child: InkWell(
              onTap: () => setState(() => selectedApp = app),
              borderRadius: BorderRadius.circular(12),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                app.fullName,
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  const Icon(Icons.email, size: 14, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Text(
                                    app.email,
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.grey[600],
                                    ),
                                  ),
                                ],
                              ),
                              Row(
                                children: [
                                  const Icon(Icons.phone, size: 14, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Text(
                                    app.phone,
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.grey[600],
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                        _getStatusBadge(app.status),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                _currentType == 'vendor' ? 'Business' : 'Vehicle',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey[600],
                                ),
                              ),
                              Text(
                                _currentType == 'vendor'
                                    ? app.businessName ?? 'N/A'
                                    : app.vehicleType ?? 'N/A',
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                              if (_currentType == 'vendor' && app.businessType != null)
                                Text(
                                  app.businessType!,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey[500],
                                  ),
                                ),
                              if (_currentType == 'rider' && app.vehiclePlate != null)
                                Text(
                                  app.vehiclePlate!,
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Colors.grey[500],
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
                                'Location',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey[600],
                                ),
                              ),
                              Row(
                                children: [
                                  const Icon(Icons.location_on, size: 14, color: Colors.grey),
                                  const SizedBox(width: 4),
                                  Expanded(
                                    child: Text(
                                      app.location != null
                                          ? '${app.location!.district}, ${app.location!.sector}'
                                          : 'N/A',
                                      style: const TextStyle(fontSize: 12),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        const Icon(Icons.calendar_today, size: 14, color: Colors.grey),
                        const SizedBox(width: 4),
                        Text(
                          _formatDate(app.createdAt),
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                        const Spacer(),
                        if (app.status == 'pending') ...[
                          TextButton.icon(
                            onPressed: processing == app.id
                                ? null
                                : () {
                                    setState(() {
                                      selectedApp = app;
                                      _adminNotesController.clear();
                                    });
                                    _showActionDialog(app, false);
                                  },
                            icon: const Icon(Icons.close, size: 16),
                            label: const Text('Reject'),
                            style: TextButton.styleFrom(
                              foregroundColor: Colors.red,
                              padding: const EdgeInsets.symmetric(horizontal: 8),
                            ),
                          ),
                          ElevatedButton.icon(
                            onPressed: processing == app.id
                                ? null
                                : () {
                                    setState(() {
                                      selectedApp = app;
                                      _adminNotesController.clear();
                                    });
                                    _showActionDialog(app, true);
                                  },
                            icon: const Icon(Icons.check, size: 16),
                            label: const Text('Approve'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: Colors.green,
                              foregroundColor: Colors.white,
                              padding: const EdgeInsets.symmetric(horizontal: 8),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  void _showActionDialog(Application app, bool isApproval) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('${_currentType.toUpperCase()} Application Details'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _buildDetailRow('Full Name', app.fullName),
              _buildDetailRow('Email', app.email),
              _buildDetailRow('Phone', app.phone),
              _buildDetailRow('Status', app.status),
              
              if (_currentType == 'vendor') ...[
                _buildDetailRow('Business Name', app.businessName ?? 'N/A'),
                _buildDetailRow('Business Type', app.businessType ?? 'N/A'),
                if (app.businessDescription != null)
                  _buildDetailRow('Business Description', app.businessDescription!),
              ],
              
              if (_currentType == 'rider') ...[
                _buildDetailRow('Vehicle Type', app.vehicleType ?? 'N/A'),
                if (app.vehiclePlate != null)
                  _buildDetailRow('Vehicle Plate', app.vehiclePlate!),
              ],
              
              _buildDetailRow('Applied On', _formatDate(app.createdAt)),
              
              if (app.adminNotes != null)
                _buildDetailRow('Admin Notes', app.adminNotes!),
              
              if (app.status == 'pending') ...[
                const SizedBox(height: 16),
                Text(
                  'Admin Notes ${isApproval ? '(Optional for approval, required for rejection)' : '(Required for rejection)'}',
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                const SizedBox(height: 8),
                TextField(
                  controller: _adminNotesController,
                  decoration: const InputDecoration(
                    hintText: 'Add notes about this application...',
                    border: OutlineInputBorder(),
                  ),
                  maxLines: 3,
                ),
              ],
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              setState(() {
                selectedApp = null;
                _adminNotesController.clear();
                error = '';
              });
            },
            child: const Text('Cancel'),
          ),
          if (app.status == 'pending')
            ElevatedButton(
              onPressed: processing == app.id
                  ? null
                  : () {
                      Navigator.pop(context);
                      if (isApproval) {
                        _handleApprove(app.id);
                      } else {
                        _handleReject(app.id);
                      }
                    },
              style: ElevatedButton.styleFrom(
                backgroundColor: isApproval ? Colors.green : Colors.red,
                foregroundColor: Colors.white,
              ),
              child: Text(
                processing == app.id
                    ? (isApproval ? 'Approving...' : 'Rejecting...')
                    : (isApproval ? 'Approve & Send Account Link' : 'Reject'),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: Colors.grey[700],
            ),
          ),
          Text(
            value,
            style: const TextStyle(fontSize: 14),
          ),
        ],
      ),
    );
  }
}