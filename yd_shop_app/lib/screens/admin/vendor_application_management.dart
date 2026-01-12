import 'package:flutter/material.dart';
import '../../services/admin_service.dart';

class VendorApplicationManagement extends StatefulWidget {
  const VendorApplicationManagement({Key? key}) : super(key: key);

  @override
  State<VendorApplicationManagement> createState() => _VendorApplicationManagementState();
}

class _VendorApplicationManagementState extends State<VendorApplicationManagement> {
  List<Map<String, dynamic>> _applications = [];
  bool _loading = true;
  String _selectedStatus = 'pending';

  @override
  void initState() {
    super.initState();
    _fetchApplications();
  }

  Future<void> _fetchApplications() async {
    setState(() => _loading = true);
    try {
      final applications = await AdminService.getVendorApplications(status: _selectedStatus);
      setState(() => _applications = applications);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error loading applications: $e')),
      );
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _updateApplicationStatus(String applicationId, String status) async {
    try {
      await AdminService.updateVendorApplicationStatus(applicationId, status);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Application $status successfully')),
      );
      _fetchApplications();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error updating application: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildHeader(),
          const SizedBox(height: 16),
          _buildStatusFilter(),
          const SizedBox(height: 16),
          Expanded(child: _buildApplicationsList()),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Row(
      children: [
        Text(
          'Vendor Applications',
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.bold,
          ),
        ),
        const Spacer(),
        IconButton(
          onPressed: _fetchApplications,
          icon: const Icon(Icons.refresh),
        ),
      ],
    );
  }

  Widget _buildStatusFilter() {
    return Row(
      children: [
        const Text('Status: '),
        DropdownButton<String>(
          value: _selectedStatus,
          items: const [
            DropdownMenuItem(value: 'pending', child: Text('Pending')),
            DropdownMenuItem(value: 'approved', child: Text('Approved')),
            DropdownMenuItem(value: 'rejected', child: Text('Rejected')),
          ],
          onChanged: (value) {
            setState(() => _selectedStatus = value!);
            _fetchApplications();
          },
        ),
      ],
    );
  }

  Widget _buildApplicationsList() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_applications.isEmpty) {
      return const Center(
        child: Text('No applications found'),
      );
    }

    return ListView.builder(
      itemCount: _applications.length,
      itemBuilder: (context, index) {
        final application = _applications[index];
        final user = application['user'] as Map<String, dynamic>?;
        
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      child: Text((user?['full_name'] ?? 'V')[0].toUpperCase()),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user?['full_name'] ?? 'Unknown',
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                            ),
                          ),
                          Text(user?['email'] ?? ''),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: _getStatusColor(application['status']),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Text(
                        (application['status'] ?? 'pending').toUpperCase(),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 16),
                _buildApplicationDetails(application),
                if (application['status'] == 'pending') ...[
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => _updateApplicationStatus(
                            application['id'],
                            'approved',
                          ),
                          icon: const Icon(Icons.check),
                          label: const Text('Approve'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.green,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: () => _updateApplicationStatus(
                            application['id'],
                            'rejected',
                          ),
                          icon: const Icon(Icons.close),
                          label: const Text('Reject'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.red,
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildApplicationDetails(Map<String, dynamic> application) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _buildDetailRow('Business Name', application['business_name']),
        _buildDetailRow('Business Type', application['business_type']),
        _buildDetailRow('Phone', application['phone']),
        _buildDetailRow('Address', application['address']),
        _buildDetailRow('Description', application['description']),
        _buildDetailRow('Applied', _formatDate(application['created_at'])),
      ],
    );
  }

  Widget _buildDetailRow(String label, String? value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 100,
            child: Text(
              '$label:',
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
          Expanded(child: Text(value ?? 'N/A')),
        ],
      ),
    );
  }

  Color _getStatusColor(String? status) {
    switch (status) {
      case 'approved':
        return Colors.green;
      case 'rejected':
        return Colors.red;
      default:
        return Colors.orange;
    }
  }

  String _formatDate(String? dateString) {
    if (dateString == null) return 'Unknown';
    try {
      final date = DateTime.parse(dateString);
      return '${date.day}/${date.month}/${date.year}';
    } catch (e) {
      return 'Unknown';
    }
  }
}