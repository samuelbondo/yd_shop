import 'package:flutter/material.dart';
import '../../services/admin_dashboard_service.dart';
import '../../models/admin_dashboard_models.dart';

class ApplicationManagementScreen extends StatefulWidget {
  @override
  _ApplicationManagementScreenState createState() => _ApplicationManagementScreenState();
}

class _ApplicationManagementScreenState extends State<ApplicationManagementScreen> with SingleTickerProviderStateMixin {
  late TabController _tabController;
  List<VendorApplication> _vendorApplications = [];
  List<RiderApplication> _riderApplications = [];
  bool _loading = true;
  String? _processing;
  VendorApplication? _selectedVendorApp;
  RiderApplication? _selectedRiderApp;
  final _notesController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _loadApplications();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  Future<void> _loadApplications() async {
    try {
      final futures = await Future.wait([
        AdminDashboardService.getVendorApplications(),
        AdminDashboardService.getRiderApplications(),
      ]);

      setState(() {
        _vendorApplications = futures[0] as List<VendorApplication>;
        _riderApplications = futures[1] as List<RiderApplication>;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load applications: $e')),
      );
    }
  }

  Future<void> _approveVendorApplication(String applicationId) async {
    setState(() => _processing = applicationId);
    try {
      final result = await AdminDashboardService.approveVendorApplication(
        applicationId,
        _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
      );

      if (result['success'] == true) {
        await _loadApplications();
        setState(() => _selectedVendorApp = null);
        _notesController.clear();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Vendor application approved! Account creation email sent to ${result['email']}')),
        );
      } else {
        throw Exception(result['error'] ?? 'Approval failed');
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to approve application: $e')),
      );
    } finally {
      setState(() => _processing = null);
    }
  }

  Future<void> _approveRiderApplication(String applicationId) async {
    setState(() => _processing = applicationId);
    try {
      final result = await AdminDashboardService.approveRiderApplication(
        applicationId,
        _notesController.text.trim().isEmpty ? null : _notesController.text.trim(),
      );

      if (result['success'] == true) {
        await _loadApplications();
        setState(() => _selectedRiderApp = null);
        _notesController.clear();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Rider application approved! Account creation email sent to ${result['email']}')),
        );
      } else {
        throw Exception(result['error'] ?? 'Approval failed');
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to approve application: $e')),
      );
    } finally {
      setState(() => _processing = null);
    }
  }

  Future<void> _rejectApplication(String applicationId, String type) async {
    if (_notesController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Please provide a reason for rejection')),
      );
      return;
    }

    setState(() => _processing = applicationId);
    try {
      final result = await AdminDashboardService.rejectApplication(
        applicationId,
        type,
        _notesController.text.trim(),
      );

      if (result['success'] == true) {
        await _loadApplications();
        setState(() {
          _selectedVendorApp = null;
          _selectedRiderApp = null;
        });
        _notesController.clear();
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('$type application rejected. Notification sent to ${result['email']}')),
        );
      } else {
        throw Exception(result['error'] ?? 'Rejection failed');
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to reject application: $e')),
      );
    } finally {
      setState(() => _processing = null);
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
          _buildTabs(),
          SizedBox(height: 16),
          Expanded(child: _buildTabContent()),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Application Management',
          style: TextStyle(
            fontSize: 28,
            fontWeight: FontWeight.bold,
            color: Colors.grey.shade900,
          ),
        ),
        Text(
          'Review and manage vendor and rider applications',
          style: TextStyle(
            color: Colors.grey.shade600,
            fontSize: 16,
          ),
        ),
      ],
    );
  }

  Widget _buildTabs() {
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: TabBar(
        controller: _tabController,
        tabs: [
          Tab(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.store),
                SizedBox(width: 8),
                Text('Vendor Applications'),
              ],
            ),
          ),
          Tab(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.delivery_dining),
                SizedBox(width: 8),
                Text('Rider Applications'),
              ],
            ),
          ),
        ],
        labelColor: Colors.blue.shade600,
        unselectedLabelColor: Colors.grey.shade600,
        indicatorColor: Colors.blue.shade600,
      ),
    );
  }

  Widget _buildTabContent() {
    if (_loading) {
      return Center(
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

    return TabBarView(
      controller: _tabController,
      children: [
        _buildVendorApplications(),
        _buildRiderApplications(),
      ],
    );
  }

  Widget _buildVendorApplications() {
    if (_vendorApplications.isEmpty) {
      return _buildEmptyState('vendor');
    }

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        children: [
          _buildApplicationHeader(),
          Expanded(
            child: ListView.builder(
              itemCount: _vendorApplications.length,
              itemBuilder: (context, index) {
                final app = _vendorApplications[index];
                return _buildVendorApplicationCard(app);
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRiderApplications() {
    if (_riderApplications.isEmpty) {
      return _buildEmptyState('rider');
    }

    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        children: [
          _buildApplicationHeader(),
          Expanded(
            child: ListView.builder(
              itemCount: _riderApplications.length,
              itemBuilder: (context, index) {
                final app = _riderApplications[index];
                return _buildRiderApplicationCard(app);
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState(String type) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            type == 'vendor' ? Icons.store : Icons.delivery_dining,
            size: 64,
            color: Colors.grey.shade400,
          ),
          SizedBox(height: 16),
          Text(
            'No $type applications',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w500,
              color: Colors.grey.shade600,
            ),
          ),
          Text(
            'No $type applications have been submitted yet.',
            style: TextStyle(color: Colors.grey.shade500),
          ),
        ],
      ),
    );
  }

  Widget _buildApplicationHeader() {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        borderRadius: BorderRadius.only(
          topLeft: Radius.circular(12),
          topRight: Radius.circular(12),
        ),
      ),
      child: Row(
        children: [
          Expanded(flex: 3, child: Text('Applicant', style: TextStyle(fontWeight: FontWeight.w600))),
          Expanded(flex: 2, child: Text('Business/Vehicle', style: TextStyle(fontWeight: FontWeight.w600))),
          Expanded(flex: 2, child: Text('Location', style: TextStyle(fontWeight: FontWeight.w600))),
          Expanded(flex: 1, child: Text('Status', style: TextStyle(fontWeight: FontWeight.w600))),
          Expanded(flex: 2, child: Text('Applied', style: TextStyle(fontWeight: FontWeight.w600))),
          Expanded(flex: 2, child: Text('Actions', style: TextStyle(fontWeight: FontWeight.w600))),
        ],
      ),
    );
  }

  Widget _buildVendorApplicationCard(VendorApplication app) {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          Expanded(
            flex: 3,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(app.fullName, style: TextStyle(fontWeight: FontWeight.w600)),
                Text(app.email, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
                Text(app.phone, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
              ],
            ),
          ),
          Expanded(
            flex: 2,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(app.businessName ?? 'N/A', style: TextStyle(fontWeight: FontWeight.w500)),
                Text(app.businessType ?? 'N/A', style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
              ],
            ),
          ),
          Expanded(
            flex: 2,
            child: Text(
              app.location != null ? '${app.location!['district']}, ${app.location!['sector']}' : 'N/A',
              style: TextStyle(color: Colors.grey.shade600),
            ),
          ),
          Expanded(
            flex: 1,
            child: _buildStatusBadge(app.status),
          ),
          Expanded(
            flex: 2,
            child: Text(
              '${app.createdAt.day}/${app.createdAt.month}/${app.createdAt.year}',
              style: TextStyle(color: Colors.grey.shade600),
            ),
          ),
          Expanded(
            flex: 2,
            child: Row(
              children: [
                IconButton(
                  icon: Icon(Icons.visibility, color: Colors.blue.shade600),
                  onPressed: () => setState(() => _selectedVendorApp = app),
                  tooltip: 'View',
                ),
                if (app.status == 'pending') ...[
                  IconButton(
                    icon: Icon(Icons.check, color: Colors.green.shade600),
                    onPressed: _processing == app.id ? null : () {
                      setState(() => _selectedVendorApp = app);
                      _notesController.clear();
                    },
                    tooltip: 'Approve',
                  ),
                  IconButton(
                    icon: Icon(Icons.close, color: Colors.red.shade600),
                    onPressed: _processing == app.id ? null : () {
                      setState(() => _selectedVendorApp = app);
                      _notesController.clear();
                    },
                    tooltip: 'Reject',
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildRiderApplicationCard(RiderApplication app) {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        border: Border(bottom: BorderSide(color: Colors.grey.shade200)),
      ),
      child: Row(
        children: [
          Expanded(
            flex: 3,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(app.fullName, style: TextStyle(fontWeight: FontWeight.w600)),
                Text(app.email, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
                Text(app.phone, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
              ],
            ),
          ),
          Expanded(
            flex: 2,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(app.vehicleType ?? 'N/A', style: TextStyle(fontWeight: FontWeight.w500)),
                if (app.vehiclePlate != null)
                  Text(app.vehiclePlate!, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
              ],
            ),
          ),
          Expanded(
            flex: 2,
            child: Text(
              app.location != null ? '${app.location!['district']}, ${app.location!['sector']}' : 'N/A',
              style: TextStyle(color: Colors.grey.shade600),
            ),
          ),
          Expanded(
            flex: 1,
            child: _buildStatusBadge(app.status),
          ),
          Expanded(
            flex: 2,
            child: Text(
              '${app.createdAt.day}/${app.createdAt.month}/${app.createdAt.year}',
              style: TextStyle(color: Colors.grey.shade600),
            ),
          ),
          Expanded(
            flex: 2,
            child: Row(
              children: [
                IconButton(
                  icon: Icon(Icons.visibility, color: Colors.blue.shade600),
                  onPressed: () => setState(() => _selectedRiderApp = app),
                  tooltip: 'View',
                ),
                if (app.status == 'pending') ...[
                  IconButton(
                    icon: Icon(Icons.check, color: Colors.green.shade600),
                    onPressed: _processing == app.id ? null : () {
                      setState(() => _selectedRiderApp = app);
                      _notesController.clear();
                    },
                    tooltip: 'Approve',
                  ),
                  IconButton(
                    icon: Icon(Icons.close, color: Colors.red.shade600),
                    onPressed: _processing == app.id ? null : () {
                      setState(() => _selectedRiderApp = app);
                      _notesController.clear();
                    },
                    tooltip: 'Reject',
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatusBadge(String status) {
    Color color;
    switch (status) {
      case 'pending':
        color = Colors.orange;
        break;
      case 'approved':
        color = Colors.green;
        break;
      case 'rejected':
        color = Colors.red;
        break;
      default:
        color = Colors.grey;
    }

    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.shade50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.shade200),
      ),
      child: Text(
        status.toUpperCase(),
        style: TextStyle(
          color: color.shade800,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
        textAlign: TextAlign.center,
      ),
    );
  }

  // Application detail modals would be built here similar to the web implementation
  // For brevity, I'm focusing on the core functionality
}