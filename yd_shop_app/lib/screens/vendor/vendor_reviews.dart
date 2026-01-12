import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/auth_service.dart';
import '../../services/supabase_service.dart';

class VendorReviews extends StatefulWidget {
  const VendorReviews({Key? key}) : super(key: key);
  @override
  State<VendorReviews> createState() => _VendorReviewsState();
}

class _VendorReviewsState extends State<VendorReviews> {
  final AuthService _authService = AuthService();
  final SupabaseService _supabaseService = SupabaseService();
  
  List<Map<String, dynamic>> _reviews = [];
  bool _loading = true;
  String _filterRating = 'all';
  String _sortBy = 'newest';
  
  double _averageRating = 0.0;
  Map<int, int> _ratingCounts = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};

  @override
  void initState() {
    super.initState();
    _loadReviews();
  }

  Future<void> _loadReviews() async {
    final user = _authService.currentUser;
    if (user == null) return;
    
    setState(() => _loading = true);
    
    try {
      final vendorProfile = await _supabaseService.getVendorProfile(user.id);
      if (vendorProfile == null) return;
      
      var query = Supabase.instance.client
          .from('product_reviews')
          .select('''
            *,
            product:products(name, image_url),
            customer:profiles(full_name, avatar_url)
          ''')
          .eq('vendor_id', vendorProfile['id']);
      
      // Apply rating filter
      if (_filterRating != 'all') {
        query = query.eq('rating', int.parse(_filterRating));
      }
      
      // Apply sorting
      switch (_sortBy) {
        case 'newest':
          query = query.order('created_at', ascending: false);
          break;
        case 'oldest':
          query = query.order('created_at', ascending: true);
          break;
        case 'highest':
          query = query.order('rating', ascending: false);
          break;
        case 'lowest':
          query = query.order('rating', ascending: true);
          break;
      }
      
      final response = await query;
      final reviews = List<Map<String, dynamic>>.from(response);
      
      // Calculate statistics
      if (reviews.isNotEmpty) {
        final totalRating = reviews.fold<double>(0, (sum, review) => sum + review['rating']);
        _averageRating = totalRating / reviews.length;
        
        _ratingCounts = {5: 0, 4: 0, 3: 0, 2: 0, 1: 0};
        for (final review in reviews) {
          final rating = review['rating'] as int;
          _ratingCounts[rating] = (_ratingCounts[rating] ?? 0) + 1;
        }
      }
      
      setState(() {
        _reviews = reviews;
        _loading = false;
      });
    } catch (e) {
      print('Error loading reviews: $e');
      setState(() => _loading = false);
    }
  }

  Widget _buildRatingStars(int rating, {double size = 16}) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (index) {
        return Icon(
          index < rating ? Icons.star : Icons.star_border,
          color: Colors.amber,
          size: size,
        );
      }),
    );
  }

  Widget _buildRatingBar(int rating, int count, int total) {
    final percentage = total > 0 ? count / total : 0.0;
    
    return Row(
      children: [
        Text('$rating'),
        const SizedBox(width: 8),
        Icon(Icons.star, color: Colors.amber, size: 16),
        const SizedBox(width: 8),
        Expanded(
          child: LinearProgressIndicator(
            value: percentage,
            backgroundColor: Colors.grey[300],
            valueColor: AlwaysStoppedAnimation<Color>(Colors.amber),
          ),
        ),
        const SizedBox(width: 8),
        Text('$count', style: const TextStyle(fontSize: 12)),
      ],
    );
  }

  String _formatDate(String dateString) {
    try {
      final date = DateTime.parse(dateString);
      final now = DateTime.now();
      final difference = now.difference(date);
      
      if (difference.inDays == 0) {
        if (difference.inHours == 0) {
          return '${difference.inMinutes}m ago';
        }
        return '${difference.inHours}h ago';
      } else if (difference.inDays < 7) {
        return '${difference.inDays}d ago';
      } else {
        return '${date.day}/${date.month}/${date.year}';
      }
    } catch (e) {
      return 'Unknown';
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(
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

    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Customer Reviews',
                      style: TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    Text(
                      '${_reviews.length} reviews',
                      style: const TextStyle(color: Colors.grey),
                    ),
                  ],
                ),
                ElevatedButton.icon(
                  onPressed: _loadReviews,
                  icon: const Icon(Icons.refresh),
                  label: const Text('Refresh'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue[600],
                    foregroundColor: Colors.white,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 24),
            
            // Rating Overview
            if (_reviews.isNotEmpty) ...[
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.grey[300]!),
                ),
                child: Column(
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Column(
                            children: [
                              Text(
                                _averageRating.toStringAsFixed(1),
                                style: const TextStyle(
                                  fontSize: 48,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              _buildRatingStars(_averageRating.round(), size: 20),
                              const SizedBox(height: 8),
                              Text(
                                'Based on ${_reviews.length} reviews',
                                style: const TextStyle(
                                  color: Colors.grey,
                                  fontSize: 12,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 24),
                        Expanded(
                          flex: 2,
                          child: Column(
                            children: [
                              for (int i = 5; i >= 1; i--)
                                Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 2),
                                  child: _buildRatingBar(
                                    i,
                                    _ratingCounts[i] ?? 0,
                                    _reviews.length,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),
            ],
            
            // Filters
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey[300]!),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Filter & Sort',
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Row(
                    children: [
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _filterRating,
                          decoration: const InputDecoration(
                            labelText: 'Filter by Rating',
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Ratings')),
                            DropdownMenuItem(value: '5', child: Text('5 Stars')),
                            DropdownMenuItem(value: '4', child: Text('4 Stars')),
                            DropdownMenuItem(value: '3', child: Text('3 Stars')),
                            DropdownMenuItem(value: '2', child: Text('2 Stars')),
                            DropdownMenuItem(value: '1', child: Text('1 Star')),
                          ],
                          onChanged: (value) {
                            setState(() => _filterRating = value!);
                            _loadReviews();
                          },
                        ),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: DropdownButtonFormField<String>(
                          value: _sortBy,
                          decoration: const InputDecoration(
                            labelText: 'Sort by',
                            border: OutlineInputBorder(),
                            contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                          ),
                          items: const [
                            DropdownMenuItem(value: 'newest', child: Text('Newest First')),
                            DropdownMenuItem(value: 'oldest', child: Text('Oldest First')),
                            DropdownMenuItem(value: 'highest', child: Text('Highest Rating')),
                            DropdownMenuItem(value: 'lowest', child: Text('Lowest Rating')),
                          ],
                          onChanged: (value) {
                            setState(() => _sortBy = value!);
                            _loadReviews();
                          },
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            
            // Reviews List
            if (_reviews.isEmpty)
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(40),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: Colors.grey[300]!),
                ),
                child: const Column(
                  children: [
                    Icon(Icons.star_border, size: 64, color: Colors.grey),
                    SizedBox(height: 16),
                    Text(
                      'No reviews yet',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                        color: Colors.grey,
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      'Reviews from customers will appear here',
                      style: TextStyle(color: Colors.grey),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              )
            else
              Column(
                children: _reviews.map((review) => Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 16),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.grey[300]!),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Review Header
                      Row(
                        children: [
                          CircleAvatar(
                            radius: 20,
                            backgroundColor: Colors.grey[200],
                            backgroundImage: review['customer']?['avatar_url'] != null
                                ? NetworkImage(review['customer']['avatar_url'])
                                : null,
                            child: review['customer']?['avatar_url'] == null
                                ? const Icon(Icons.person, color: Colors.grey)
                                : null,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  review['customer']?['full_name'] ?? 'Anonymous Customer',
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                    fontSize: 14,
                                  ),
                                ),
                                Row(
                                  children: [
                                    _buildRatingStars(review['rating']),
                                    const SizedBox(width: 8),
                                    Text(
                                      _formatDate(review['created_at']),
                                      style: const TextStyle(
                                        color: Colors.grey,
                                        fontSize: 12,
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
                      
                      // Product Info
                      if (review['product'] != null) ...[
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.grey[50],
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: [
                              if (review['product']['image_url'] != null)
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(4),
                                  child: Image.network(
                                    review['product']['image_url'],
                                    width: 32,
                                    height: 32,
                                    fit: BoxFit.cover,
                                    errorBuilder: (context, error, stackTrace) =>
                                        const Icon(Icons.image_not_supported, size: 32),
                                  ),
                                ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  review['product']['name'] ?? 'Unknown Product',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w500,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 12),
                      ],
                      
                      // Review Comment
                      if (review['comment'] != null && review['comment'].toString().isNotEmpty)
                        Text(
                          review['comment'],
                          style: const TextStyle(fontSize: 14),
                        ),
                      
                      // Review Images
                      if (review['image_urls'] != null && review['image_urls'].toString().isNotEmpty) ...[
                        const SizedBox(height: 12),
                        SizedBox(
                          height: 80,
                          child: ListView.builder(
                            scrollDirection: Axis.horizontal,
                            itemCount: review['image_urls'].toString().split(',').length,
                            itemBuilder: (context, index) {
                              final imageUrl = review['image_urls'].toString().split(',')[index].trim();
                              return Container(
                                margin: const EdgeInsets.only(right: 8),
                                child: ClipRRect(
                                  borderRadius: BorderRadius.circular(8),
                                  child: Image.network(
                                    imageUrl,
                                    width: 80,
                                    height: 80,
                                    fit: BoxFit.cover,
                                    errorBuilder: (context, error, stackTrace) =>
                                        Container(
                                          width: 80,
                                          height: 80,
                                          color: Colors.grey[200],
                                          child: const Icon(Icons.image_not_supported),
                                        ),
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                      ],
                      
                      // Admin Status
                      if (review['is_approved'] == true) ...[
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.green[100],
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.verified, size: 12, color: Colors.green[700]),
                              const SizedBox(width: 4),
                              Text(
                                'Approved',
                                style: TextStyle(
                                  fontSize: 10,
                                  color: Colors.green[700],
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                )).toList(),
              ),
          ],
        ),
      ),
    );
  }
}