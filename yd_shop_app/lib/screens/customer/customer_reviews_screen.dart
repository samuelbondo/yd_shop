import 'package:flutter/material.dart';
import '../../models/customer_models.dart';
import '../../services/customer_dashboard_service.dart';

class CustomerReviewsScreen extends StatefulWidget {
  final List<ReviewableProduct> reviewableProducts;
  final VoidCallback onReviewSubmitted;

  const CustomerReviewsScreen({
    Key? key,
    required this.reviewableProducts,
    required this.onReviewSubmitted,
  }) : super(key: key);

  @override
  _CustomerReviewsScreenState createState() => _CustomerReviewsScreenState();
}

class _CustomerReviewsScreenState extends State<CustomerReviewsScreen> {
  List<CustomerReview> _customerReviews = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadCustomerReviews();
  }

  Future<void> _loadCustomerReviews() async {
    try {
      final userId = 'current_user_id'; // Get from auth service
      final reviews = await CustomerDashboardService.getCustomerReviews(userId);
      setState(() {
        _customerReviews = reviews;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to load reviews: $e')),
      );
    }
  }

  void _showReviewModal(ReviewableProduct product) {
    showDialog(
      context: context,
      builder: (context) => ReviewModal(
        product: product,
        onReviewSubmitted: () {
          widget.onReviewSubmitted();
          _loadCustomerReviews();
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.all(16),
      child: Column(
        children: [
          _buildHeader(),
          SizedBox(height: 16),
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                children: [
                  if (widget.reviewableProducts.isNotEmpty) ...[
                    _buildReviewableProducts(),
                    SizedBox(height: 24),
                  ],
                  if (_customerReviews.isNotEmpty) _buildExistingReviews(),
                  if (widget.reviewableProducts.isEmpty && _customerReviews.isEmpty)
                    _buildEmptyState(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeader() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.8),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withOpacity(0.5)),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Row(
        children: [
          Container(
            padding: EdgeInsets.all(12),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [Colors.yellow.shade500, Colors.orange.shade500]),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(Icons.star, color: Colors.white, size: 24),
          ),
          SizedBox(width: 16),
          Text(
            'My Reviews',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade900,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildReviewableProducts() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: LinearGradient(colors: [Colors.blue.shade50, Colors.cyan.shade50]),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.blue.shade200),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.blue.shade500,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(Icons.card_giftcard, color: Colors.white, size: 16),
              ),
              SizedBox(width: 12),
              Text(
                'Ready to Review',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.blue.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 8),
          Text(
            'You have ${widget.reviewableProducts.length} delivered products waiting for your valuable feedback.',
            style: TextStyle(color: Colors.blue.shade800),
          ),
          SizedBox(height: 16),
          ...widget.reviewableProducts.map((product) => Container(
            margin: EdgeInsets.only(bottom: 12),
            padding: EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [Colors.white, Colors.grey.shade50]),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade200),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        product.productName,
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                          color: Colors.grey.shade900,
                        ),
                      ),
                      Text(
                        'Order #${product.orderNumber}',
                        style: TextStyle(color: Colors.grey.shade600),
                      ),
                      Text(
                        '${product.orderDate.day}/${product.orderDate.month}/${product.orderDate.year}',
                        style: TextStyle(
                          color: Colors.grey.shade500,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ),
                ElevatedButton(
                  onPressed: () => _showReviewModal(product),
                  child: Text('Write Review'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.yellow.shade500,
                    foregroundColor: Colors.white,
                    padding: EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                  ),
                ),
              ],
            ),
          )),
        ],
      ),
    );
  }

  Widget _buildExistingReviews() {
    return Container(
      padding: EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.8),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withOpacity(0.5)),
        boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 8)],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: Colors.green.shade500,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Icon(Icons.star, color: Colors.white, size: 16),
              ),
              SizedBox(width: 12),
              Text(
                'Your Reviews (${_customerReviews.length})',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.bold,
                  color: Colors.grey.shade900,
                ),
              ),
            ],
          ),
          SizedBox(height: 16),
          ..._customerReviews.map((review) => Container(
            margin: EdgeInsets.only(bottom: 16),
            padding: EdgeInsets.all(16),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [Colors.white, Colors.grey.shade50]),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.grey.shade200),
            ),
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
                              Text(
                                review.product?['name'] ?? 'Product',
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.grey.shade900,
                                ),
                              ),
                              SizedBox(width: 8),
                              Container(
                                padding: EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: review.isApproved ? Colors.green.shade100 : Colors.yellow.shade100,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Text(
                                  review.isApproved ? 'Approved' : 'Pending',
                                  style: TextStyle(
                                    color: review.isApproved ? Colors.green.shade700 : Colors.yellow.shade700,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                          if (review.vendorProfile?['business_name'] != null)
                            Text(
                              'Vendor: ${review.vendorProfile!['business_name']}',
                              style: TextStyle(
                                color: Colors.grey.shade600,
                                fontSize: 14,
                              ),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
                SizedBox(height: 12),
                Row(
                  children: [
                    ...List.generate(5, (index) => Icon(
                      index < review.rating ? Icons.star : Icons.star_border,
                      color: Colors.yellow.shade600,
                      size: 16,
                    )),
                    SizedBox(width: 8),
                    Text(
                      '${review.createdAt.day}/${review.createdAt.month}/${review.createdAt.year}',
                      style: TextStyle(
                        color: Colors.grey.shade600,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
                if (review.title != null) ...[
                  SizedBox(height: 8),
                  Text(
                    review.title!,
                    style: TextStyle(
                      fontWeight: FontWeight.w600,
                      color: Colors.grey.shade900,
                    ),
                  ),
                ],
                if (review.comment != null) ...[
                  SizedBox(height: 8),
                  Text(
                    review.comment!,
                    style: TextStyle(color: Colors.grey.shade700),
                  ),
                ],
              ],
            ),
          )),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 96,
            height: 96,
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: [Colors.yellow.shade100, Colors.orange.shade100]),
              borderRadius: BorderRadius.circular(24),
            ),
            child: Icon(Icons.star, size: 48, color: Colors.yellow.shade500),
          ),
          SizedBox(height: 24),
          Text(
            'No reviews yet',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Colors.grey.shade900,
            ),
          ),
          SizedBox(height: 8),
          Text(
            'Purchase and receive products to share your experience',
            style: TextStyle(color: Colors.grey.shade600),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }
}

class ReviewModal extends StatefulWidget {
  final ReviewableProduct product;
  final VoidCallback onReviewSubmitted;

  const ReviewModal({
    Key? key,
    required this.product,
    required this.onReviewSubmitted,
  }) : super(key: key);

  @override
  _ReviewModalState createState() => _ReviewModalState();
}

class _ReviewModalState extends State<ReviewModal> {
  int _rating = 0;
  final _titleController = TextEditingController();
  final _commentController = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _titleController.dispose();
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _submitReview() async {
    if (_rating == 0) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Please select a rating')),
      );
      return;
    }

    setState(() => _submitting = true);

    try {
      await CustomerDashboardService.submitReview(
        productId: widget.product.productId,
        orderId: widget.product.orderId,
        rating: _rating,
        title: _titleController.text.trim().isEmpty ? null : _titleController.text.trim(),
        comment: _commentController.text.trim().isEmpty ? null : _commentController.text.trim(),
      );

      Navigator.pop(context);
      widget.onReviewSubmitted();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Review submitted successfully!')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to submit review: $e')),
      );
    } finally {
      setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Dialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: Container(
        padding: EdgeInsets.all(24),
        constraints: BoxConstraints(maxWidth: 500, maxHeight: 600),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    'Write Review',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Colors.grey.shade900,
                    ),
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.pop(context),
                  icon: Icon(Icons.close),
                ),
              ],
            ),
            SizedBox(height: 16),
            Text(
              widget.product.productName,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: Colors.grey.shade800,
              ),
            ),
            Text(
              'Order #${widget.product.orderNumber}',
              style: TextStyle(color: Colors.grey.shade600, fontSize: 14),
            ),
            SizedBox(height: 24),
            Text(
              'Rating *',
              style: TextStyle(
                fontWeight: FontWeight.w500,
                color: Colors.grey.shade700,
              ),
            ),
            SizedBox(height: 8),
            Row(
              children: List.generate(5, (index) => GestureDetector(
                onTap: () => setState(() => _rating = index + 1),
                child: Icon(
                  index < _rating ? Icons.star : Icons.star_border,
                  color: Colors.yellow.shade600,
                  size: 32,
                ),
              )),
            ),
            SizedBox(height: 20),
            TextField(
              controller: _titleController,
              decoration: InputDecoration(
                labelText: 'Review Title (Optional)',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
              ),
            ),
            SizedBox(height: 16),
            TextField(
              controller: _commentController,
              decoration: InputDecoration(
                labelText: 'Your Review (Optional)',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                ),
                alignLabelWithHint: true,
              ),
              maxLines: 4,
            ),
            SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () => Navigator.pop(context),
                    child: Text('Cancel'),
                  ),
                ),
                SizedBox(width: 12),
                Expanded(
                  child: ElevatedButton(
                    onPressed: _submitting ? null : _submitReview,
                    child: _submitting
                        ? SizedBox(
                            width: 16,
                            height: 16,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : Text('Submit Review'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.yellow.shade500,
                      foregroundColor: Colors.white,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}