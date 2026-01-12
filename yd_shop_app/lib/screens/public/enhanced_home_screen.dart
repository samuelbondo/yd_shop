import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:shimmer/shimmer.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:pull_to_refresh/pull_to_refresh.dart';
import '../../services/product_service.dart';
import '../../services/realtime_service.dart';
import '../../models/product_model.dart';
import '../../widgets/product_card.dart';
import 'dart:async';

class EnhancedHomeScreen extends StatefulWidget {
  final Function(String) onNavigate;

  const EnhancedHomeScreen({super.key, required this.onNavigate});

  @override
  State<EnhancedHomeScreen> createState() => _EnhancedHomeScreenState();
}

class _EnhancedHomeScreenState extends State<EnhancedHomeScreen>
    with TickerProviderStateMixin {
  final RefreshController _refreshController = RefreshController();
  final RealtimeService _realtimeService = RealtimeService();
  final ProductService _productService = ProductService();
  
  late AnimationController _bannerController;
  late AnimationController _fadeController;
  late Animation<double> _bannerAnimation;
  late Animation<double> _fadeAnimation;
  
  List<Product> _products = [];
  List<Product> _featuredProducts = [];
  List<HomeCategory> _categories = [];
  List<Testimonial> _testimonials = [];
  
  bool _productsLoading = true;
  bool _categoriesLoading = true;
  bool _testimonialsLoading = true;
  
  String _searchQuery = '';
  String? _selectedCategory;
  String _sortBy = 'featured';
  RangeValues _priceRange = const RangeValues(0, 2000000);
  
  int _currentBannerIndex = 0;
  Timer? _bannerTimer;
  
  final List<BannerSlide> _bannerSlides = [
    BannerSlide(
      title: 'Welcome to YD Shop',
      subtitle: "Rwanda's fastest-growing student marketplace",
      buttonText: 'Shop Now',
      backgroundImage: 'assets/images/banner1.jpg',
      textColor: Colors.white,
    ),
    BannerSlide(
      title: 'Fast Delivery',
      subtitle: 'Get your orders delivered within hours',
      buttonText: 'Order Now',
      backgroundImage: 'assets/images/banner2.jpg',
      textColor: Colors.white,
    ),
    BannerSlide(
      title: 'Best Prices',
      subtitle: 'Student-friendly prices on all products',
      buttonText: 'Browse Deals',
      backgroundImage: 'assets/images/banner3.jpg',
      textColor: Colors.white,
    ),
  ];

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
    _loadData();
    _setupRealtime();
    _startBannerTimer();
  }

  void _initializeAnimations() {
    _bannerController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );
    
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 600),
      vsync: this,
    );
    
    _bannerAnimation = CurvedAnimation(
      parent: _bannerController,
      curve: Curves.easeInOut,
    );
    
    _fadeAnimation = CurvedAnimation(
      parent: _fadeController,
      curve: Curves.easeIn,
    );
    
    _bannerController.forward();
    _fadeController.forward();
  }

  void _setupRealtime() {
    _realtimeService.productUpdates.listen((update) {
      if (mounted) {
        _loadProducts(); // Refresh products on real-time update
      }
    });
  }

  void _startBannerTimer() {
    _bannerTimer = Timer.periodic(const Duration(seconds: 5), (timer) {
      if (mounted) {
        setState(() {
          _currentBannerIndex = (_currentBannerIndex + 1) % _bannerSlides.length;
        });
      }
    });
  }

  Future<void> _loadData() async {
    await Future.wait([
      _loadProducts(),
      _loadCategories(),
      _loadTestimonials(),
    ]);
  }

  Future<void> _loadProducts() async {
    try {
      final result = await _productService.getProducts();
      if (result.isNotEmpty) {
        if (mounted) {
          setState(() {
            _products = result.where((p) => p.status == 'active').toList();
            _featuredProducts = _products.where((p) => p.isFeatured).toList();
            _productsLoading = false;
          });
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _productsLoading = false);
      }
    }
  }

  Future<void> _loadCategories() async {
    try {
      final result = await _productService.getCategories();
      if (result.isNotEmpty) {
        if (mounted) {
          setState(() {
            _categories = result.map((cat) => HomeCategory(id: cat.id, name: cat.name)).toList();
            _categoriesLoading = false;
          });
        }
      }
    } catch (e) {
      if (mounted) {
        setState(() => _categoriesLoading = false);
      }
    }
  }

  Future<void> _loadTestimonials() async {
    try {
      final response = await Supabase.instance.client.rpc('get_admin_reviews');
      final testimonials = (response as List<dynamic>)
          .where((r) => r['is_approved'] && r['rating'] >= 4 && r['comment'] != null)
          .take(3)
          .map((r) => Testimonial(
                id: r['id'],
                customerName: r['customer_name'] ?? 'Verified Customer',
                customerLocation: 'Rwanda',
                testimonialText: r['comment'],
                rating: r['rating'],
              ))
          .toList();
      
      if (mounted) {
        setState(() {
          _testimonials = testimonials;
          _testimonialsLoading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() => _testimonialsLoading = false);
      }
    }
  }

  void _onRefresh() async {
    await _loadData();
    _refreshController.refreshCompleted();
  }

  List<Product> get _filteredProducts {
    var result = List<Product>.from(_products);
    
    if (_searchQuery.isNotEmpty) {
      result = result.where((p) =>
          p.name.toLowerCase().contains(_searchQuery.toLowerCase()) ||
          p.description.toLowerCase().contains(_searchQuery.toLowerCase())).toList();
    }
    
    if (_selectedCategory != null) {
      result = result.where((p) => p.categoryId == _selectedCategory).toList();
    }
    
    result = result.where((p) =>
        p.price >= _priceRange.start && p.price <= _priceRange.end).toList();
    
    switch (_sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price.compareTo(b.price));
        break;
      case 'price-high':
        result.sort((a, b) => b.price.compareTo(a.price));
        break;
      case 'rating':
        result.sort((a, b) => b.rating.compareTo(a.rating));
        break;
      case 'newest':
        result.sort((a, b) => b.createdAt.compareTo(a.createdAt));
        break;
      case 'featured':
      default:
        result.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    }
    
    return result;
  }

  @override
  void dispose() {
    _bannerController.dispose();
    _fadeController.dispose();
    _bannerTimer?.cancel();
    _refreshController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFFF8FAFC), Color(0xFFE0F2FE)],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: SmartRefresher(
          controller: _refreshController,
          onRefresh: _onRefresh,
          header: const WaterDropMaterialHeader(
            backgroundColor: Color(0xFF3B82F6),
            color: Colors.white,
          ),
          child: CustomScrollView(
            slivers: [
              _buildAppBar(),
              _buildBanner(),
              _buildCategories(),
              _buildFeaturedProducts(),
              _buildSearchAndFilters(),
              _buildProductGrid(),
              _buildTestimonials(),
              _buildFooter(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildAppBar() {
    return SliverAppBar(
      expandedHeight: 0,
      floating: true,
      pinned: true,
      backgroundColor: Colors.white,
      elevation: 0,
      flexibleSpace: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
          ),
        ),
      ),
      title: Row(
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(8),
              image: const DecorationImage(
                image: AssetImage('assets/images/logo.jpeg'),
                fit: BoxFit.cover,
              ),
            ),
          ),
          const SizedBox(width: 12),
          const Text(
            'YD Shop',
            style: TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
              fontSize: 20,
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          onPressed: () => widget.onNavigate('cart'),
          icon: const Icon(Icons.shopping_cart, color: Colors.white),
        ),
        IconButton(
          onPressed: () => widget.onNavigate('auth'),
          icon: const Icon(Icons.person, color: Colors.white),
        ),
      ],
    );
  }

  Widget _buildBanner() {
    return SliverToBoxAdapter(
      child: AnimatedBuilder(
        animation: _bannerAnimation,
        builder: (context, child) {
          return Transform.scale(
            scale: _bannerAnimation.value,
            child: Container(
              height: 200,
              margin: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.2),
                    blurRadius: 20,
                    offset: const Offset(0, 10),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: Stack(
                  children: [
                    PageView.builder(
                      itemCount: _bannerSlides.length,
                      onPageChanged: (index) {
                        setState(() => _currentBannerIndex = index);
                      },
                      itemBuilder: (context, index) {
                        final slide = _bannerSlides[index];
                        return Container(
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                const Color(0xFF3B82F6).withOpacity(0.8),
                                const Color(0xFF1D4ED8).withOpacity(0.9),
                              ],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                          ),
                          child: Padding(
                            padding: const EdgeInsets.all(24),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Text(
                                  slide.title,
                                  style: TextStyle(
                                    color: slide.textColor,
                                    fontSize: 28,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  slide.subtitle,
                                  style: TextStyle(
                                    color: slide.textColor.withOpacity(0.9),
                                    fontSize: 16,
                                  ),
                                ),
                                const SizedBox(height: 16),
                                ElevatedButton(
                                  onPressed: () {},
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: Colors.white,
                                    foregroundColor: const Color(0xFF3B82F6),
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 24,
                                      vertical: 12,
                                    ),
                                    shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                  ),
                                  child: Text(
                                    slide.buttonText,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                    Positioned(
                      bottom: 16,
                      left: 0,
                      right: 0,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: _bannerSlides.asMap().entries.map((entry) {
                          return Container(
                            width: _currentBannerIndex == entry.key ? 24 : 8,
                            height: 8,
                            margin: const EdgeInsets.symmetric(horizontal: 4),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(4),
                              color: _currentBannerIndex == entry.key
                                  ? Colors.white
                                  : Colors.white.withOpacity(0.5),
                            ),
                          );
                        }).toList(),
                      ),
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

  Widget _buildCategories() {
    return SliverToBoxAdapter(
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                'Categories',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF111827),
                ),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 100,
              child: _categoriesLoading
                  ? _buildCategoriesShimmer()
                  : ListView.builder(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: _categories.length,
                      itemBuilder: (context, index) {
                        final category = _categories[index];
                        final isSelected = _selectedCategory == category.id;
                        
                        return GestureDetector(
                          onTap: () {
                            setState(() {
                              _selectedCategory = isSelected ? null : category.id;
                            });
                          },
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 300),
                            margin: const EdgeInsets.only(right: 12),
                            padding: const EdgeInsets.all(16),
                            width: 80,
                            decoration: BoxDecoration(
                              gradient: isSelected
                                  ? const LinearGradient(
                                      colors: [Color(0xFF3B82F6), Color(0xFF1D4ED8)],
                                    )
                                  : null,
                              color: isSelected ? null : Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: isSelected
                                    ? Colors.transparent
                                    : const Color(0xFFE5E7EB),
                              ),
                              boxShadow: [
                                BoxShadow(
                                  color: isSelected
                                      ? const Color(0xFF3B82F6).withOpacity(0.3)
                                      : Colors.black.withOpacity(0.05),
                                  blurRadius: isSelected ? 12 : 4,
                                  offset: const Offset(0, 4),
                                ),
                              ],
                            ),
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(
                                  _getCategoryIcon(category.name),
                                  color: isSelected
                                      ? Colors.white
                                      : const Color(0xFF6B7280),
                                  size: 24,
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  category.name,
                                  style: TextStyle(
                                    color: isSelected
                                        ? Colors.white
                                        : const Color(0xFF374151),
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                  textAlign: TextAlign.center,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildCategoriesShimmer() {
    return ListView.builder(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      itemCount: 6,
      itemBuilder: (context, index) {
        return Shimmer.fromColors(
          baseColor: Colors.grey[300]!,
          highlightColor: Colors.grey[100]!,
          child: Container(
            margin: const EdgeInsets.only(right: 12),
            width: 80,
            height: 100,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
            ),
          ),
        );
      },
    );
  }

  Widget _buildFeaturedProducts() {
    if (_featuredProducts.isEmpty && !_productsLoading) {
      return const SliverToBoxAdapter(child: SizedBox.shrink());
    }

    return SliverToBoxAdapter(
      child: Container(
        margin: const EdgeInsets.symmetric(vertical: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                'Featured Products',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF111827),
                ),
              ),
            ),
            const SizedBox(height: 12),
            SizedBox(
              height: 280,
              child: _productsLoading
                  ? _buildProductsShimmer()
                  : ListView.builder(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      itemCount: _featuredProducts.length,
                      itemBuilder: (context, index) {
                        return Container(
                          width: 200,
                          margin: const EdgeInsets.only(right: 16),
                          child: ProductCard(
                            product: _featuredProducts[index],
                            onTap: () {},
                          ),
                        );
                      },
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSearchAndFilters() {
    return SliverToBoxAdapter(
      child: Container(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            Row(
              children: [
                Expanded(
                  child: TextField(
                    onChanged: (value) => setState(() => _searchQuery = value),
                    decoration: InputDecoration(
                      hintText: 'Search products...',
                      prefixIcon: const Icon(Icons.search, color: Color(0xFF9CA3AF)),
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: Color(0xFFD1D5DB)),
                      ),
                      focusedBorder: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: const BorderSide(color: Color(0xFF3B82F6), width: 2),
                      ),
                      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFF3F4F6),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: DropdownButton<String>(
                    value: _sortBy,
                    underline: const SizedBox(),
                    items: const [
                      DropdownMenuItem(value: 'featured', child: Text('Featured')),
                      DropdownMenuItem(value: 'price-low', child: Text('Price: Low to High')),
                      DropdownMenuItem(value: 'price-high', child: Text('Price: High to Low')),
                      DropdownMenuItem(value: 'rating', child: Text('Rating')),
                      DropdownMenuItem(value: 'newest', child: Text('Newest')),
                    ],
                    onChanged: (value) => setState(() => _sortBy = value!),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildProductGrid() {
    final products = _filteredProducts;

    if (products.isEmpty && !_productsLoading) {
      return const SliverToBoxAdapter(
        child: Center(
          child: Padding(
            padding: EdgeInsets.all(32),
            child: Column(
              children: [
                Icon(Icons.search_off, size: 64, color: Color(0xFF9CA3AF)),
                SizedBox(height: 16),
                Text(
                  'No products found',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                    color: Color(0xFF111827),
                  ),
                ),
                SizedBox(height: 8),
                Text(
                  'Try adjusting your search or filters',
                  style: TextStyle(color: Color(0xFF6B7280)),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return SliverPadding(
      padding: const EdgeInsets.all(16),
      sliver: _productsLoading
          ? _buildProductGridShimmer()
          : SliverGrid(
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                crossAxisCount: 2,
                crossAxisSpacing: 16,
                mainAxisSpacing: 16,
                childAspectRatio: 0.75,
              ),
              delegate: SliverChildBuilderDelegate(
                (context, index) {
                  return ProductCard(
                    product: products[index],
                    onTap: () {},
                  );
                },
                childCount: products.length,
              ),
            ),
    );
  }

  Widget _buildProductsShimmer() {
    return ListView.builder(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      itemCount: 4,
      itemBuilder: (context, index) {
        return Shimmer.fromColors(
          baseColor: Colors.grey[300]!,
          highlightColor: Colors.grey[100]!,
          child: Container(
            width: 200,
            margin: const EdgeInsets.only(right: 16),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(16),
            ),
          ),
        );
      },
    );
  }

  Widget _buildProductGridShimmer() {
    return SliverGrid(
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 16,
        mainAxisSpacing: 16,
        childAspectRatio: 0.75,
      ),
      delegate: SliverChildBuilderDelegate(
        (context, index) {
          return Shimmer.fromColors(
            baseColor: Colors.grey[300]!,
            highlightColor: Colors.grey[100]!,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
              ),
            ),
          );
        },
        childCount: 6,
      ),
    );
  }

  Widget _buildTestimonials() {
    if (_testimonials.isEmpty && !_testimonialsLoading) {
      return const SliverToBoxAdapter(child: SizedBox.shrink());
    }

    return SliverToBoxAdapter(
      child: Container(
        margin: const EdgeInsets.all(16),
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.05),
              blurRadius: 20,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'What Our Customers Say',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.bold,
                color: Color(0xFF111827),
              ),
            ),
            const SizedBox(height: 16),
            if (_testimonialsLoading)
              _buildTestimonialsShimmer()
            else
              Column(
                children: _testimonials.map((testimonial) {
                  return Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: const Color(0xFFF9FAFB),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFE5E7EB)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 20,
                              backgroundColor: const Color(0xFF3B82F6),
                              child: Text(
                                testimonial.customerName[0].toUpperCase(),
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    testimonial.customerName,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                      color: Color(0xFF111827),
                                    ),
                                  ),
                                  Text(
                                    testimonial.customerLocation,
                                    style: const TextStyle(
                                      color: Color(0xFF6B7280),
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Row(
                              children: List.generate(5, (index) {
                                return Icon(
                                  Icons.star,
                                  size: 16,
                                  color: index < testimonial.rating
                                      ? const Color(0xFFF59E0B)
                                      : const Color(0xFFD1D5DB),
                                );
                              }),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        Text(
                          testimonial.testimonialText,
                          style: const TextStyle(
                            color: Color(0xFF374151),
                            fontSize: 14,
                          ),
                        ),
                      ],
                    ),
                  );
                }).toList(),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildTestimonialsShimmer() {
    return Column(
      children: List.generate(3, (index) {
        return Shimmer.fromColors(
          baseColor: Colors.grey[300]!,
          highlightColor: Colors.grey[100]!,
          child: Container(
            margin: const EdgeInsets.only(bottom: 16),
            height: 100,
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
            ),
          ),
        );
      }),
    );
  }

  Widget _buildFooter() {
    return const SliverToBoxAdapter(
      child: Container(
        padding: EdgeInsets.all(24),
        child: Column(
          children: [
            Text(
              "YD Shop - Rwanda's Student Marketplace",
              style: TextStyle(
                color: Color(0xFF6B7280),
                fontSize: 14,
                fontWeight: FontWeight.w600,
              ),
            ),
            SizedBox(height: 8),
            Text(
              'Fast delivery • Best prices • Trusted vendors',
              style: TextStyle(
                color: Color(0xFF9CA3AF),
                fontSize: 12,
              ),
            ),
          ],
        ),
      ),
    );
  }

  IconData _getCategoryIcon(String categoryName) {
    switch (categoryName.toLowerCase()) {
      case 'electronics':
        return Icons.phone_android;
      case 'fashion':
        return Icons.checkroom;
      case 'books':
        return Icons.book;
      case 'food':
        return Icons.restaurant;
      case 'sports':
        return Icons.sports_soccer;
      default:
        return Icons.category;
    }
  }
}

class BannerSlide {
  final String title;
  final String subtitle;
  final String buttonText;
  final String backgroundImage;
  final Color textColor;

  BannerSlide({
    required this.title,
    required this.subtitle,
    required this.buttonText,
    required this.backgroundImage,
    required this.textColor,
  });
}

class HomeCategory {
  final String id;
  final String name;

  HomeCategory({required this.id, required this.name});
}

class Testimonial {
  final String id;
  final String customerName;
  final String customerLocation;
  final String testimonialText;
  final int rating;

  Testimonial({
    required this.id,
    required this.customerName,
    required this.customerLocation,
    required this.testimonialText,
    required this.rating,
  });
}