import 'package:flutter/material.dart';
import '../../services/admin_dashboard_service.dart';
import '../../models/admin_dashboard_models.dart';

class ReviewManagementScreen extends StatefulWidget {
  @override
  _ReviewManagementScreenState createState() => _ReviewManagementScreenState();
}

class _ReviewManagementScreenState extends State<ReviewManagementScreen> {
  List<AdminReview> _reviews = [];
  List<AdminReview> _filteredReviews = [];
  bool _loading = true;
  String _searchQuery = '';
  String _approvalFilter = 'all';
  int _ratingFilter = 0;

  @override
  void initState() {
    super.initState();
    _loadReviews();
  }

  Future<void> _loadReviews() async {
    try {
      final reviews = await AdminDashboardService.getAllReviews();
      setState(() {
        _reviews = reviews;
        _filteredReviews = reviews;
        _loading = false;
      });
      _applyFilters();
    } catch (e) {
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load reviews: $e')),
      );
    }
  }

  void _applyFilters() {
    setState(() {
      _filteredReviews = _reviews.where((review) {
        final matchesSearch = (review.title?.toLowerCase().contains(_searchQuery.toLowerCase()) ?? false) ||
            (review.comment?.toLowerCase().contains(_searchQuery.toLowerCase()) ?? false) ||
            (review.user?['full_name']?.toLowerCase().contains(_searchQuery.toLowerCase()) ?? false) ||
            (review.product?['name']?.toLowerCase().contains(_searchQuery.toLowerCase()) ?? false);
        
        final matchesApproval = _approvalFilter == 'all' ||
            (_approvalFilter == 'approved' && review.isApproved) ||
            (_approvalFilter == 'pending' && !review.isApproved);
        
        final matchesRating = _ratingFilter == 0 || review.rating == _ratingFilter;
        
        return matchesSearch && matchesApproval && matchesRating;
      }).toList();
    });
  }

  Future<void> _updateReviewApproval(AdminReview review, bool approved) async {
    try {
      await AdminDashboardService.updateReviewApproval(review.id, approved);
      await _loadReviews();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Review ${approved ? 'approved' : 'hidden'} successfully')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to update review: $e')),
      );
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
          _buildFilters(),
          SizedBox(height: 16),
          Expanded(child: _buildReviewsList()),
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
                'Review Management',
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
              Text(
                'Moderate and manage customer reviews',
                style: TextStyle(
                  color: Colors.grey.shade600,
                  fontSize: 16,
                ),
              ),
            ],
          ),
        ),
        ElevatedButton.icon(
          onPressed: _loadReviews,
          icon: Icon(Icons.refresh),
          label: Text('Refresh'),
          style: ElevatedButton.styleFrom(
            backgroundColor: Colors.blue.shade600,
            foregroundColor: Colors.white,
            padding: EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          ),
        ),
      ],
    );
  }

  Widget _buildFilters() {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                flex: 2,
                child: TextField(
                  decoration: InputDecoration(
                    hintText: 'Search reviews by content, user, or product...',
                    prefixIcon: Icon(Icons.search),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                      borderSide: BorderSide(color: Colors.grey.shade300),
                    ),
                    contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  ),
                  onChanged: (value) {
                    _searchQuery = value;
                    _applyFilters();
                  },
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: _approvalFilter,
                  decoration: InputDecoration(
                    labelText: 'Approval Status',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  ),
                  items: [
                    DropdownMenuItem(value: 'all', child: Text('All Reviews')),
                    DropdownMenuItem(value: 'approved', child: Text('Approved')),
                    DropdownMenuItem(value: 'pending', child: Text('Pending')),
                  ],
                  onChanged: (value) {
                    _approvalFilter = value!;
                    _applyFilters();
                  },
                ),
              ),
              SizedBox(width: 16),
              Expanded(
                child: DropdownButtonFormField<int>(
                  value: _ratingFilter,
                  decoration: InputDecoration(
                    labelText: 'Rating Filter',
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                    contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  ),
                  items: [
                    DropdownMenuItem(value: 0, child: Text('All Ratings')),
                    DropdownMenuItem(value: 5, child: Text('5 Stars')),
                    DropdownMenuItem(value: 4, child: Text('4 Stars')),
                    DropdownMenuItem(value: 3, child: Text('3 Stars')),
                    DropdownMenuItem(value: 2, child: Text('2 Stars')),
                    DropdownMenuItem(value: 1, child: Text('1 Star')),
                  ],
                  onChanged: (value) {
                    _ratingFilter = value!;
                    _applyFilters();
                  },
                ),
              ),
            ],
          ),
          SizedBox(height: 12),
          Row(
            children: [
              Spacer(),
              Text(
                '${_filteredReviews.length} of ${_reviews.length} reviews',
                style: TextStyle(
                  color: Colors.grey.shade600,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildReviewsList() {
    if (_loading) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading reviews...'),
          ],
        ),
      );
    }

    if (_filteredReviews.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.star_outline, size: 64, color: Colors.grey.shade400),
            SizedBox(height: 16),
            Text(
              'No reviews found',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w500,
                color: Colors.grey.shade600,
              ),
            ),
            Text(
              'Try adjusting your search or filters',
              style: TextStyle(color: Colors.grey.shade500),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      itemCount: _filteredReviews.length,
      itemBuilder: (context, index) {
        final review = _filteredReviews[index];
        return Container(
          margin: EdgeInsets.only(bottom: 16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
          ),
          child: _buildReviewCard(review),
        );
      },
    );
  }

  Widget _buildReviewCard(AdminReview review) {
    return Padding(
      padding: EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        _buildStarRating(review.rating),
                        SizedBox(width: 12),
                        _buildApprovalBadge(review.isApproved),
                      ],
                    ),
                    SizedBox(height: 8),
                    if (review.title != null) ...[
                      Text(
                        review.title!,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w600,
                          color: Colors.grey.shade900,
                        ),
                      ),
                      SizedBox(height: 4),
                    ],
                    if (review.comment != null) ...[
                      Text(
                        review.comment!,
                        style: TextStyle(
                          color: Colors.grey.shade700,
                          fontSize: 14,
                          height: 1.4,
                        ),
                      ),
                      SizedBox(height: 12),
                    ],
                  ],
                ),
              ),
              Column(
                children: [
                  if (!review.isApproved)
                    ElevatedButton.icon(
                      onPressed: () => _updateReviewApproval(review, true),
                      icon: Icon(Icons.check, size: 16),
                      label: Text('Approve'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.green.shade600,
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      ),
                    )
                  else
                    ElevatedButton.icon(
                      onPressed: () => _updateReviewApproval(review, false),
                      icon: Icon(Icons.visibility_off, size: 16),
                      label: Text('Hide'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.orange.shade600,
                        foregroundColor: Colors.white,
                        padding: EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                      ),
                    ),
                ],
              ),
            ],
          ),
          Divider(color: Colors.grey.shade200),
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Customer',
                      style: TextStyle(
                        color: Colors.grey.shade600,
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    Text(
                      review.user?['full_name'] ?? 'Anonymous',
                      style: TextStyle(
                        fontWeight: FontWeight.w500,
                        color: Colors.grey.shade900,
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
                      'Product',
                      style: TextStyle(
                        color: Colors.grey.shade600,
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    Text(
                      review.product?['name'] ?? 'Unknown Product',
                      style: TextStyle(
                        fontWeight: FontWeight.w500,
                        color: Colors.grey.shade900,
                      ),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    'Submitted',
                    style: TextStyle(
                      color: Colors.grey.shade600,
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  Text(
                    '${review.createdAt.day}/${review.createdAt.month}/${review.createdAt.year}',
                    style: TextStyle(
                      fontWeight: FontWeight.w500,
                      color: Colors.grey.shade900,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildStarRating(int rating) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (index) {
        return Icon(
          index < rating ? Icons.star : Icons.star_border,
          color: Colors.amber.shade600,
          size: 20,
        );
      }),
    );
  }

  Widget _buildApprovalBadge(bool isApproved) {
    return Container(
      padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isApproved ? Colors.green.shade50 : Colors.orange.shade50,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isApproved ? Colors.green.shade200 : Colors.orange.shade200,
        ),
      ),
      child: Text(
        isApproved ? 'APPROVED' : 'PENDING',
        style: TextStyle(
          color: isApproved ? Colors.green.shade800 : Colors.orange.shade800,
          fontSize: 12,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}