import 'package:flutter/material.dart';
import '../../models/admin_dashboard_models.dart';

class AnalyticsScreen extends StatelessWidget {
  final AdminAnalytics? analytics;

  const AnalyticsScreen({Key? key, this.analytics}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    if (analytics == null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.analytics_outlined, size: 64, color: Colors.grey.shade400),
            SizedBox(height: 16),
            Text(
              'No analytics data available',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w500,
                color: Colors.grey.shade600,
              ),
            ),
          ],
        ),
      );
    }

    return Padding(
      padding: EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _buildHeader(),
          SizedBox(height: 16),
          Expanded(child: _buildAnalyticsContent()),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Platform Analytics',
          style: TextStyle(
            fontSize: 28,
            fontWeight: FontWeight.bold,
            color: Colors.grey.shade900,
          ),
        ),
        Text(
          'Comprehensive insights and performance metrics',
          style: TextStyle(
            color: Colors.grey.shade600,
            fontSize: 16,
          ),
        ),
      ],
    );
  }

  Widget _buildAnalyticsContent() {
    return SingleChildScrollView(
      child: Column(
        children: [
          _buildOverviewCards(),
          SizedBox(height: 24),
          _buildDetailedMetrics(),
          SizedBox(height: 24),
          _buildPerformanceIndicators(),
        ],
      ),
    );
  }

  Widget _buildOverviewCards() {
    final overviewData = [
      {
        'title': 'Total Revenue',
        'value': 'RWF ${analytics!.totalRevenue.toStringAsFixed(0)}',
        'icon': Icons.attach_money,
        'color': Colors.green,
        'subtitle': 'Platform earnings',
      },
      {
        'title': 'Active Users',
        'value': '${analytics!.totalUsers}',
        'icon': Icons.people,
        'color': Colors.blue,
        'subtitle': 'Registered users',
      },
      {
        'title': 'Total Orders',
        'value': '${analytics!.totalOrders}',
        'icon': Icons.shopping_cart,
        'color': Colors.purple,
        'subtitle': 'All time orders',
      },
      {
        'title': 'Active Vendors',
        'value': '${analytics!.totalVendors}',
        'icon': Icons.store,
        'color': Colors.orange,
        'subtitle': 'Selling on platform',
      },
    ];

    return GridView.builder(
      shrinkWrap: true,
      physics: NeverScrollableScrollPhysics(),
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        childAspectRatio: 1.5,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
      ),
      itemCount: overviewData.length,
      itemBuilder: (context, index) {
        final data = overviewData[index];
        return Container(
          padding: EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [Colors.white, (data['color'] as Color).shade50.withOpacity(0.5)],
            ),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: (data['color'] as Color).shade100.withOpacity(0.5)),
            boxShadow: [BoxShadow(color: (data['color'] as Color).shade900.withOpacity(0.05), blurRadius: 8)],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(colors: [(data['color'] as Color).shade500, (data['color'] as Color).shade600]),
                      borderRadius: BorderRadius.circular(12),
                      boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 8)],
                    ),
                    child: Icon(data['icon'] as IconData, color: Colors.white, size: 24),
                  ),
                  Spacer(),
                ],
              ),
              Spacer(),
              Text(
                data['value'] as String,
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
              Text(
                data['title'] as String,
                style: TextStyle(
                  color: Colors.grey.shade600,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
              Text(
                data['subtitle'] as String,
                style: TextStyle(
                  color: Colors.grey.shade500,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildDetailedMetrics() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Detailed Metrics',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade900,
            ),
          ),
          SizedBox(height: 20),
          _buildMetricRow('Total Products', '${analytics!.totalProducts}', Icons.inventory, Colors.indigo),
          _buildMetricRow('Active Riders', '${analytics!.totalRiders}', Icons.delivery_dining, Colors.teal),
          _buildMetricRow('Active Deliveries', '${analytics!.activeDeliveries}', Icons.local_shipping, Colors.red),
          _buildMetricRow('Pending Payments', '${analytics!.pendingPayments}', Icons.payment, Colors.orange),
          _buildMetricRow('Pending Vendor Apps', '${analytics!.pendingVendorApps}', Icons.store_mall_directory, Colors.purple),
          _buildMetricRow('Pending Rider Apps', '${analytics!.pendingRiderApps}', Icons.motorcycle, Colors.blue),
        ],
      ),
    );
  }

  Widget _buildMetricRow(String title, String value, IconData icon, Color color) {
    return Padding(
      padding: EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: color.shade50,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, color: color.shade600, size: 20),
          ),
          SizedBox(width: 16),
          Expanded(
            child: Text(
              title,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w500,
                color: Colors.grey.shade700,
              ),
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade900,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPerformanceIndicators() {
    final avgOrderValue = analytics!.totalOrders > 0 
        ? analytics!.totalRevenue / analytics!.totalOrders 
        : 0.0;
    
    final vendorToUserRatio = analytics!.totalUsers > 0 
        ? (analytics!.totalVendors / analytics!.totalUsers * 100) 
        : 0.0;
    
    final riderToUserRatio = analytics!.totalUsers > 0 
        ? (analytics!.totalRiders / analytics!.totalUsers * 100) 
        : 0.0;

    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Performance Indicators',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade900,
            ),
          ),
          SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: _buildIndicatorCard(
                  'Average Order Value',
                  'RWF ${avgOrderValue.toStringAsFixed(0)}',
                  Icons.trending_up,
                  Colors.green,
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: _buildIndicatorCard(
                  'Vendor Ratio',
                  '${vendorToUserRatio.toStringAsFixed(1)}%',
                  Icons.store,
                  Colors.purple,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: _buildIndicatorCard(
                  'Rider Ratio',
                  '${riderToUserRatio.toStringAsFixed(1)}%',
                  Icons.delivery_dining,
                  Colors.orange,
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: _buildIndicatorCard(
                  'Pending Actions',
                  '${analytics!.pendingPayments + analytics!.pendingVendorApps + analytics!.pendingRiderApps}',
                  Icons.pending_actions,
                  Colors.red,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildIndicatorCard(String title, String value, IconData icon, Color color) {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [color.shade50, color.shade100.withOpacity(0.3)],
        ),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(icon, color: color.shade600, size: 24),
              Spacer(),
            ],
          ),
          SizedBox(height: 12),
          Text(
            value,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade900,
            ),
          ),
          Text(
            title,
            style: TextStyle(
              color: Colors.grey.shade600,
              fontSize: 14,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }
}