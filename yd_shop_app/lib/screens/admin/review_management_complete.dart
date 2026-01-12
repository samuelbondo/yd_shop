import 'package:flutter/material.dart';
import '../../services/admin_service_complete.dart';
import '../../models/admin_models_complete.dart';

class ReviewManagementScreenComplete extends StatefulWidget {
  const ReviewManagementScreenComplete({super.key});

  @override
  State<ReviewManagementScreenComplete> createState() => _ReviewManagementScreenCompleteState();
}

class _ReviewManagementScreenCompleteState extends State<ReviewManagementScreenComplete> {
  final AdminServiceComplete _adminService = AdminServiceComplete();
  List<Testimonial> testimonials = [];
  String filter = 'pending';
  String searchQuery = '';
  bool loading = false;
  ReviewStats stats = ReviewStats(total: 0, pending: 0, approved: 0, featured: 0, verified: 0);
  
  final TextEditingController _searchController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadTestimonials();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadTestimonials() async {
    setState(() => loading = true);
    try {
      final [testimonialsResult, statsResult] = await Future.wait([
        _adminService.getTestimonials(filter: filter, searchQuery: searchQuery),
        _adminService.getReviewStats(),
      ]);
      
      setState(() {
        testimonials = testimonialsResult;
        stats = statsResult;
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error loading testimonials: $e')),
      );
    } finally {
      setState(() => loading = false);
    }
  }

  Future<void> _handleApprove(String id) async {
    try {
      await _adminService.approveTestimonial(id);
      _loadTestimonials();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Testimonial approved successfully'),
          backgroundColor: Colors.green,
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error approving testimonial: $e')),
      );
    }
  }

  Future<void> _handleReject(String id) async {
    try {
      await _adminService.rejectTestimonial(id);
      _loadTestimonials();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Testimonial rejected'),
          backgroundColor: Colors.orange,
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error rejecting testimonial: $e')),
      );
    }
  }

  Future<void> _handleToggleFeatured(String id, bool currentFeatured) async {
    try {
      await _adminService.toggleFeaturedTestimonial(id, currentFeatured);
      _loadTestimonials();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(currentFeatured ? 'Removed from featured' : 'Added to featured'),
          backgroundColor: Colors.blue,
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error toggling featured status: $e')),
      );
    }
  }

  Future<void> _handleDelete(String id) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete Testimonial'),
        content: const Text('Are you sure you want to delete this testimonial? This action cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('Delete', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      try {
        await _adminService.deleteTestimonial(id);
        _loadTestimonials();
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Testimonial deleted successfully'),
            backgroundColor: Colors.red,
          ),
        );
      } catch (e) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Error deleting testimonial: $e')),
        );
      }
    }
  }

  String _getInitials(String name) {
    return name.split(' ').map((n) => n.isNotEmpty ? n[0] : '').join('').substring(0, 2).toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Review Management'),
        backgroundColor: const Color(0xFF2563EB),
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            onPressed: loading ? null : _loadTestimonials,
            icon: loading
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
                    ),
                  )
                : const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Column(
        children: [
          // Stats Cards
          Container(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Expanded(child: _buildStatCard('Total', stats.total.toString(), Colors.blue)),
                const SizedBox(width: 8),
                Expanded(child: _buildStatCard('Pending', stats.pending.toString(), Colors.orange)),
                const SizedBox(width: 8),
                Expanded(child: _buildStatCard('Approved', stats.approved.toString(), Colors.green)),
                const SizedBox(width: 8),
                Expanded(child: _buildStatCard('Featured', stats.featured.toString(), Colors.purple)),
                const SizedBox(width: 8),
                Expanded(child: _buildStatCard('Verified', stats.verified.toString(), Colors.indigo)),
              ],
            ),
          ),
          
          // Filters and Search
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Column(
              children: [
                // Filter buttons
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: ['all', 'pending', 'approved', 'featured'].map((f) {
                      final isSelected = filter == f;
                      return Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: FilterChip(
                          label: Text(f.toUpperCase()),
                          selected: isSelected,
                          onSelected: (selected) {
                            setState(() => filter = f);
                            _loadTestimonials();
                          },
                          selectedColor: const Color(0xFF2563EB).withOpacity(0.2),
                          checkmarkColor: const Color(0xFF2563EB),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                const SizedBox(height: 12),
                // Search bar
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: 'Search testimonials...',
                    prefixIcon: const Icon(Icons.search),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  ),
                  onChanged: (value) {
                    setState(() => searchQuery = value);
                    _loadTestimonials();
                  },
                ),
              ],
            ),
          ),
          
          const SizedBox(height: 16),
          
          // Testimonials List
          Expanded(
            child: loading
                ? const Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        CircularProgressIndicator(),
                        SizedBox(height: 16),
                        Text('Loading testimonials...'),
                      ],
                    ),
                  )
                : testimonials.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Container(
                              width: 64,
                              height: 64,
                              decoration: BoxDecoration(
                                color: Colors.grey.withOpacity(0.1),
                                shape: BoxShape.circle,
                              ),
                              child: const Icon(
                                Icons.star,
                                size: 32,
                                color: Colors.grey,
                              ),
                            ),
                            const SizedBox(height: 16),
                            const Text(
                              'No testimonials found',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w600,
                                color: Colors.grey,
                              ),
                            ),
                            Text(
                              filter == 'all'
                                  ? 'No testimonials have been submitted yet.'
                                  : 'No $filter testimonials found.',
                              style: TextStyle(color: Colors.grey[500]),
                            ),
                          ],
                        ),
                      )
                    : RefreshIndicator(
                        onRefresh: _loadTestimonials,
                        child: ListView.builder(
                          padding: const EdgeInsets.all(16),
                          itemCount: testimonials.length,
                          itemBuilder: (context, index) {
                            final testimonial = testimonials[index];
                            return _buildTestimonialCard(testimonial);
                          },
                        ),
                      ),
          ),
        ],
      ),
    );
  }

  Widget _buildStatCard(String label, String value, Color color) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.grey.withOpacity(0.2)),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: color,
            ),
          ),
          Text(
            label,
            style: TextStyle(
              fontSize: 12,
              color: Colors.grey[600],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTestimonialCard(Testimonial testimonial) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            Row(
              children: [
                // Avatar
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: Colors.blue.withOpacity(0.1),
                    shape: BoxShape.circle,
                  ),
                  child: testimonial.user?.avatarUrl != null
                      ? ClipOval(
                          child: Image.network(
                            testimonial.user!.avatarUrl!,
                            fit: BoxFit.cover,
                            errorBuilder: (context, error, stackTrace) {
                              return Center(
                                child: Text(
                                  _getInitials(testimonial.user?.fullName ?? 'U'),
                                  style: const TextStyle(
                                    color: Colors.blue,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              );
                            },
                          ),
                        )
                      : Center(
                          child: Text(
                            _getInitials(testimonial.user?.fullName ?? 'U'),
                            style: const TextStyle(
                              color: Colors.blue,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Text(
                            testimonial.user?.fullName ?? 'Anonymous',
                            style: const TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 16,
                            ),
                          ),
                          if (testimonial.isVerifiedPurchase) ...[
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: Colors.green.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(4),
                                border: Border.all(color: Colors.green),
                              ),
                              child: const Text(
                                '✓ Verified Purchase',
                                style: TextStyle(
                                  color: Colors.green,
                                  fontSize: 10,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          // Star rating
                          Row(
                            children: List.generate(5, (i) {
                              return Icon(
                                Icons.star,
                                size: 16,
                                color: i < testimonial.rating
                                    ? Colors.amber
                                    : Colors.grey[300],
                              );
                            }),
                          ),
                          const SizedBox(width: 8),
                          Text(
                            '${testimonial.createdAt.day}/${testimonial.createdAt.month}/${testimonial.createdAt.year}',
                            style: TextStyle(
                              fontSize: 12,
                              color: Colors.grey[500],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                            decoration: BoxDecoration(
                              color: testimonial.isApproved
                                  ? Colors.green.withOpacity(0.1)
                                  : Colors.grey.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              testimonial.isApproved ? 'APPROVED' : 'PENDING',
                              style: TextStyle(
                                color: testimonial.isApproved ? Colors.green : Colors.grey,
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                          if (testimonial.isFeatured) ...[
                            const SizedBox(width: 8),
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(
                                color: Colors.purple.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: Colors.purple),
                              ),
                              child: const Text(
                                'FEATURED',
                                style: TextStyle(
                                  color: Colors.purple,
                                  fontSize: 10,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),
                // Actions
                PopupMenuButton<String>(
                  onSelected: (value) {
                    switch (value) {
                      case 'approve':
                        _handleApprove(testimonial.id);
                        break;
                      case 'reject':
                        _handleReject(testimonial.id);
                        break;
                      case 'feature':
                        _handleToggleFeatured(testimonial.id, testimonial.isFeatured);
                        break;
                      case 'delete':
                        _handleDelete(testimonial.id);
                        break;
                    }
                  },
                  itemBuilder: (context) => [
                    if (!testimonial.isApproved)
                      const PopupMenuItem(
                        value: 'approve',
                        child: Row(
                          children: [
                            Icon(Icons.check_circle, color: Colors.green, size: 16),
                            SizedBox(width: 8),
                            Text('Approve'),
                          ],
                        ),
                      )
                    else
                      const PopupMenuItem(
                        value: 'reject',
                        child: Row(
                          children: [
                            Icon(Icons.cancel, color: Colors.orange, size: 16),
                            SizedBox(width: 8),
                            Text('Reject'),
                          ],
                        ),
                      ),
                    PopupMenuItem(
                      value: 'feature',
                      child: Row(
                        children: [
                          Icon(
                            testimonial.isFeatured ? Icons.visibility_off : Icons.visibility,
                            color: Colors.blue,
                            size: 16,
                          ),
                          const SizedBox(width: 8),
                          Text(testimonial.isFeatured ? 'Unfeature' : 'Feature'),
                        ],
                      ),
                    ),
                    const PopupMenuItem(
                      value: 'delete',
                      child: Row(
                        children: [
                          Icon(Icons.delete, color: Colors.red, size: 16),
                          SizedBox(width: 8),
                          Text('Delete'),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
            
            const SizedBox(height: 16),
            
            // Content
            if (testimonial.title != null) ...[
              Text(
                testimonial.title!,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 16,
                ),
              ),
              const SizedBox(height: 8),
            ],
            
            Text(
              testimonial.comment,
              style: TextStyle(
                color: Colors.grey[600],
                fontSize: 14,
                height: 1.4,
              ),
            ),
            
            const SizedBox(height: 16),
            
            // Footer info
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.05),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Product: ${testimonial.product?.name ?? 'Unknown Product'}',
                    style: const TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  Text(
                    'Customer Email: ${testimonial.user?.email ?? 'No email'}',
                    style: TextStyle(
                      fontSize: 12,
                      color: Colors.grey[600],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}