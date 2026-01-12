import 'package:flutter/material.dart';
import '../../services/admin_service.dart';

class VendorApplicationManagementScreen extends StatefulWidget {
  @override
  _VendorApplicationManagementScreenState createState() => _VendorApplicationManagementScreenState();
}

class _VendorApplicationManagementScreenState extends State<VendorApplicationManagementScreen> {
  List<Map<String, dynamic>> _applications = [];
  bool _loading = true;
  String _adminNotes = '';

  @override
  void initState() {
    super.initState();
    _loadApplications();
  }

  Future<void> _loadApplications() async {
    setState(() => _loading = true);
    try {
      final applications = await AdminService.getVendorApplications();
      setState(() => _applications = applications);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error loading applications: $e')),
      );
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _approveApplication(String applicationId) async {
    try {
      final success = await AdminService.approveVendorApplication(
        applicationId, 
        _adminNotes.trim().isEmpty ? null : _adminNotes.trim()
      );
      
      if (success) {
        await _loadApplications();
        setState(() => _adminNotes = '');
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Vendor application approved successfully!')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error approving application: $e')),
      );
    }
  }

  Future<void> _rejectApplication(String applicationId) async {
    if (_adminNotes.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Please provide a reason for rejection')),
      );
      return;
    }

    try {
      final success = await AdminService.rejectApplication(applicationId, 'vendor', _adminNotes.trim());
      if (success) {
        await _loadApplications();
        setState(() => _adminNotes = '');
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Vendor application rejected')),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error rejecting application: $e')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Vendor Applications'),
        backgroundColor: Colors.blue[800],
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            onPressed: _loadApplications,
            icon: Icon(Icons.refresh),
          ),
        ],
      ),
      body: _loading
          ? Center(child: CircularProgressIndicator())
          : _applications.isEmpty
              ? Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.store, size: 64, color: Colors.grey),
                      SizedBox(height: 16),
                      Text('No vendor applications found'),
                    ],
                  ),
                )
              : ListView.builder(
                  padding: EdgeInsets.all(16),
                  itemCount: _applications.length,
                  itemBuilder: (context, index) {
                    final app = _applications[index];
                    return Card(
                      margin: EdgeInsets.only(bottom: 16),
                      child: Padding(
                        padding: EdgeInsets.all(16),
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
                                        app['full_name'] ?? 'No Name',
                                        style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                                      ),
                                      Text(app['email'] ?? 'No Email'),
                                      Text(app['phone'] ?? 'No Phone'),
                                    ],
                                  ),
                                ),
                                _buildStatusBadge(app['status']),
                              ],
                            ),
                            SizedBox(height: 12),
                            Text('Business: ${app['business_name'] ?? 'N/A'}'),
                            Text('Type: ${app['business_type'] ?? 'N/A'}'),
                            if (app['business_description'] != null)
                              Text('Description: ${app['business_description']}'),
                            if (app['location'] != null)
                              Text('Location: ${app['location']['district']}, ${app['location']['sector']}'),
                            Text('Applied: ${DateTime.parse(app['created_at']).toLocal().toString().split(' ')[0]}'),
                            if (app['admin_notes'] != null)
                              Padding(
                                padding: EdgeInsets.only(top: 8),
                                child: Text(
                                  'Admin Notes: ${app['admin_notes']}',
                                  style: TextStyle(fontStyle: FontStyle.italic),
                                ),
                              ),
                            if (app['status'] == 'pending') ...[
                              SizedBox(height: 12),
                              Row(
                                children: [
                                  Expanded(
                                    child: ElevatedButton.icon(
                                      onPressed: () => _showApprovalDialog(app, true),
                                      icon: Icon(Icons.check),
                                      label: Text('Approve'),
                                      style: ElevatedButton.styleFrom(backgroundColor: Colors.green),
                                    ),
                                  ),
                                  SizedBox(width: 8),
                                  Expanded(
                                    child: ElevatedButton.icon(
                                      onPressed: () => _showApprovalDialog(app, false),
                                      icon: Icon(Icons.close),
                                      label: Text('Reject'),
                                      style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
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
                ),
    );
  }

  Widget _buildStatusBadge(String status) {
    Color color;
    switch (status) {
      case 'pending': color = Colors.orange; break;
      case 'approved': color = Colors.green; break;
      case 'rejected': color = Colors.red; break;
      default: color = Colors.grey;
    }

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color),
      ),
      child: Text(
        status.toUpperCase(),
        style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.bold),
      ),
    );
  }

  void _showApprovalDialog(Map<String, dynamic> app, bool isApproval) {
    _adminNotes = '';
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('${isApproval ? 'Approve' : 'Reject'} Vendor Application'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('${isApproval ? 'Approve' : 'Reject'} ${app['full_name']}'s vendor application?'),
            SizedBox(height: 16),
            TextField(
              decoration: InputDecoration(
                labelText: isApproval ? 'Admin Notes (Optional)' : 'Rejection Reason (Required)',
                border: OutlineInputBorder(),
              ),
              maxLines: 3,
              onChanged: (value) => _adminNotes = value,
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              if (isApproval) {
                _approveApplication(app['id']);
              } else {
                _rejectApplication(app['id']);
              }
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: isApproval ? Colors.green : Colors.red,
            ),
            child: Text(isApproval ? 'Approve & Send Account Link' : 'Reject'),
          ),
        ],
      ),
    );
  }
}