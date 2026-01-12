import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../../services/product_service.dart' as product_service;
import '../../models/product_model.dart';
import '../product_detail_page.dart';

class HomeScreenMirror extends StatefulWidget {
  final Function(String) onNavigate;
  
  const HomeScreenMirror({super.key, required this.onNavigate});

  @override
  State<HomeScreenMirror> createState() => _HomeScreenMirrorState();
}

class _HomeScreenMirrorState extends State<HomeScreenMirror> {
  final product_service.ProductService _productService = product_service.ProductService();
  final TextEditingController _searchController = TextEditingController();
  List<Product> _products = [];
  List<Product> _filteredProducts = [];
  List<product_service.Category> _categories = [];
  List<Map<String, dynamic>> _testimonials = [];
  Map<String, dynamic> _bannerSettings = {
    'show_banner': true,
    'slides': [{
      'title': 'Welcome to Young Devs Market',
      'subtitle': "Rwanda's fastest-growing student marketplace",
      'button_text': 'Shop Now'
    }]
  };
  bool _loading = true;
  bool _showMobileMenu = false;
  bool _testimonialsLoading = true;
  String? _selectedCategoryId;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      // Load banner settings from Supabase
      final bannerData = await Supabase.instance.client
          .from('system_settings')
          .select('*')
          .eq('key', 'banner_settings')
          .maybeSingle();
      
      if (bannerData != null && bannerData['value'] != null) {
        setState(() {
          _bannerSettings = {..._bannerSettings, ...bannerData['value']};
        });
      }
      
      final products = await _productService.getProducts();
      final categories = await _productService.getCategories();
      
      // Load testimonials from reviews
      try {
        final response = await Supabase.instance.client.rpc('get_admin_reviews');
        if (response != null && response is List) {
          final testimonials = response
              .where((r) => r['is_approved'] == true && r['rating'] >= 4 && r['comment'] != null)
              .take(3)
              .map((review) => {
                'id': review['id'],
                'customer_name': review['customer_name'] ?? 'Verified Customer',
                'customer_location': 'Rwanda',
                'testimonial_text': review['comment'],
                'rating': review['rating']
              })
              .toList();
          setState(() {
            _testimonials = testimonials;
            _testimonialsLoading = false;
          });
        }
      } catch (e) {
        setState(() => _testimonialsLoading = false);
      }
      
      setState(() {
        _products = products.where((p) => p.status == 'active' && p.isApproved).toList();
        _filteredProducts = _products;
        _categories = categories;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
    }
  }

  void _filterProducts() {
    setState(() {
      _filteredProducts = _products.where((product) {
        // Search filter
        bool matchesSearch = _searchQuery.isEmpty ||
            product.name.toLowerCase().contains(_searchQuery.toLowerCase()) ||
            product.description.toLowerCase().contains(_searchQuery.toLowerCase());
        
        // Category filter
        bool matchesCategory = _selectedCategoryId == null ||
            product.categoryId == _selectedCategoryId;
        
        return matchesSearch && matchesCategory;
      }).toList();
    });
  }

  void _onSearchChanged(String query) {
    _searchQuery = query;
    _filterProducts();
  }

  void _onCategorySelected(String? categoryId) {
    _selectedCategoryId = categoryId;
    _filterProducts();
  }

  String _formatPrice(double price) {
    return '${price.toStringAsFixed(0)} RWF';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      body: Column(
        children: [
          // Header
          _buildHeader(),
          // Main content
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                children: [
                  // Hero Banner
                  if (_bannerSettings['show_banner'] == true) _buildHeroBanner(),
                  
                  // Features
                  _buildFeatures(),
                  
                  // Categories
                  _buildCategories(),
                  
                  // Products
                  _buildProducts(),
                  
                  // CTA Section
                  _buildCTASection(),
                  
                  // Testimonials
                  _buildTestimonials(),
                  
                  // Footer
                  _buildFooter(),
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
      color: Colors.white,
      child: SafeArea(
        child: Column(
          children: [
            // Top bar
            Container(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF2563EB), Color(0xFF1D4ED8)],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                ),
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Row(
                      children: [
                        Icon(Icons.location_on, color: Colors.white, size: 16),
                        SizedBox(width: 4),
                        Text(
                          'Delivering to Nyanza, Huye, Kigali',
                          style: TextStyle(color: Colors.white, fontSize: 12),
                        ),
                      ],
                    ),
                    Row(
                      children: [
                        _buildTopBarLink('Shop'),
                        const Text(' | ', style: TextStyle(color: Colors.white, fontSize: 12)),
                        _buildTopBarLink('Help'),
                        const Text(' | ', style: TextStyle(color: Colors.white, fontSize: 12)),
                        _buildTopBarLink('Sell'),
                        const Text(' | ', style: TextStyle(color: Colors.white, fontSize: 12)),
                        _buildTopBarLink('Rider'),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            // Main header
            Container(
              padding: const EdgeInsets.all(16),
              decoration: const BoxDecoration(
                color: Colors.white,
                border: Border(bottom: BorderSide(color: Color(0xFFE5E7EB))),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      // Logo
                      GestureDetector(
                        onTap: () {},
                        child: Row(
                          children: [
                            Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(8),
                                image: const DecorationImage(
                                  image: AssetImage('assets/images/logo.jpeg'),
                                  fit: BoxFit.cover,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'YD Shop',
                                  style: TextStyle(
                                    fontSize: 20,
                                    fontWeight: FontWeight.bold,
                                    color: Color(0xFF111827),
                                  ),
                                ),
                                Text(
                                  "Rwanda's Student Marketplace",
                                  style: TextStyle(
                                    fontSize: 12,
                                    color: Color(0xFF6B7280),
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const Spacer(),
                      // Right side icons
                      Row(
                        children: [
                          // Notifications
                          IconButton(
                            onPressed: () {},
                            icon: Stack(
                              children: [
                                const Icon(Icons.notifications_outlined, size: 24),
                                Positioned(
                                  right: 0,
                                  top: 0,
                                  child: Container(
                                    width: 8,
                                    height: 8,
                                    decoration: const BoxDecoration(
                                      color: Colors.red,
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          // Cart
                          IconButton(
                            onPressed: () => widget.onNavigate('cart'),
                            icon: Stack(
                              children: [
                                const Icon(Icons.shopping_cart_outlined, size: 24),
                                Positioned(
                                  right: 0,
                                  top: 0,
                                  child: Container(
                                    width: 16,
                                    height: 16,
                                    decoration: const BoxDecoration(
                                      color: Colors.orange,
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Center(
                                      child: Text(
                                        '2',
                                        style: TextStyle(
                                          color: Colors.white,
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          // User/Sign In
                          ElevatedButton(
                            onPressed: () => widget.onNavigate('auth'),
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF2563EB),
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(8),
                              ),
                            ),
                            child: const Text('Sign In'),
                          ),
                          // Mobile menu
                          IconButton(
                            onPressed: () {
                              setState(() {
                                _showMobileMenu = !_showMobileMenu;
                              });
                            },
                            icon: Icon(_showMobileMenu ? Icons.close : Icons.menu),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  // Search bar
                  Container(
                    decoration: BoxDecoration(
                      border: Border.all(color: const Color(0xFFD1D5DB)),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _searchController,
                            onChanged: _onSearchChanged,
                            decoration: const InputDecoration(
                              hintText: 'Search products, vendors...',
                              border: InputBorder.none,
                              contentPadding: EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                            ),
                          ),
                        ),
                        Container(
                          margin: const EdgeInsets.all(4),
                          child: ElevatedButton(
                            onPressed: () {},
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF2563EB),
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(6),
                              ),
                              minimumSize: const Size(48, 40),
                            ),
                            child: const Icon(Icons.search, size: 20),
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            // Category navigation
            Container(
              color: const Color(0xFFF9FAFB),
              child: SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                child: Row(
                  children: [
                    _buildCategoryNavItem('All Products', true),
                    ..._categories.take(6).map((category) => 
                      _buildCategoryNavItem(category.name, false)
                    ),
                    _buildCategoryNavItem('Deals', false, isDeals: true),
                  ],
                ),
              ),
            ),
            // Mobile menu
            if (_showMobileMenu)
              Container(
                color: Colors.white,
                child: Column(
                  children: [
                    _buildMobileMenuItem('Shop All Products'),
                    _buildMobileMenuItem('Help Center'),
                    _buildMobileMenuItem('Sell on YD Shop'),
                    _buildMobileMenuItem('Become a Rider'),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBarLink(String text) {
    return GestureDetector(
      onTap: () {
        switch (text.toLowerCase()) {
          case 'shop':
            widget.onNavigate('home');
            break;
          case 'help':
            widget.onNavigate('help');
            break;
          case 'sell':
            widget.onNavigate('become-vendor');
            break;
          case 'rider':
            widget.onNavigate('become-rider');
            break;
        }
      },
      child: Text(
        text,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 12,
          decoration: TextDecoration.none,
        ),
      ),
    );
  }

  Widget _buildCategoryNavItem(String text, bool isActive, {bool isDeals = false}) {
    return Container(
      margin: const EdgeInsets.only(right: 24),
      child: GestureDetector(
        onTap: () {},
        child: Text(
          text,
          style: TextStyle(
            fontSize: 14,
            fontWeight: isActive ? FontWeight.w600 : FontWeight.normal,
            color: isDeals 
                ? const Color(0xFFEA580C)
                : isActive 
                    ? const Color(0xFF2563EB)
                    : const Color(0xFF374151),
          ),
        ),
      ),
    );
  }

  Widget _buildMobileMenuItem(String text) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: GestureDetector(
        onTap: () {
          setState(() {
            _showMobileMenu = false;
          });
          switch (text) {
            case 'Shop All Products':
              widget.onNavigate('home');
              break;
            case 'Help Center':
              widget.onNavigate('help');
              break;
            case 'Sell on YD Shop':
              widget.onNavigate('become-vendor');
              break;
            case 'Become a Rider':
              widget.onNavigate('become-rider');
              break;
          }
        },
        child: Text(
          text,
          style: const TextStyle(
            fontSize: 16,
            color: Color(0xFF374151),
          ),
        ),
      ),
    );
  }

  Widget _buildHeroBanner() {
    final slide = _bannerSettings['slides'][0];
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF059669)],
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 64, horizontal: 16),
        child: Column(
          children: [
            Text(
              slide['title'] ?? 'Welcome to Young Devs Market',
              style: const TextStyle(
                fontSize: 32,
                fontWeight: FontWeight.bold,
                color: Colors.white,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            Text(
              slide['subtitle'] ?? "Rwanda's fastest-growing student marketplace",
              style: TextStyle(
                fontSize: 18,
                color: Colors.white.withOpacity(0.9),
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 32),
            ElevatedButton(
              onPressed: () {},
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xFF2563EB),
                padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 16),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    slide['button_text'] ?? 'Shop Now',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(width: 8),
                  const Text('→'),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildFeatures() {
    final features = [
      {'icon': '🚚', 'title': 'Fast Delivery', 'subtitle': 'Same-day in Nyanza & Huye'},
      {'icon': '🔒', 'title': 'Secure Payment', 'subtitle': 'MTN & Airtel Money'},
      {'icon': '⏰', 'title': '24/7 Support', 'subtitle': 'WhatsApp: +250794047261'},
      {'icon': '💰', 'title': 'Best Prices', 'subtitle': 'Affordable for students'},
    ];

    return Container(
      color: Colors.white,
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 16),
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 24,
          mainAxisSpacing: 24,
          childAspectRatio: 1.2,
        ),
        itemCount: features.length,
        itemBuilder: (context, index) {
          final feature = features[index];
          return Column(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: const Color(0xFFDBEAFE),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Center(
                  child: Text(
                    feature['icon']!,
                    style: const TextStyle(fontSize: 24),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                feature['title']!,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 16,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 4),
              Text(
                feature['subtitle']!,
                style: const TextStyle(
                  fontSize: 12,
                  color: Color(0xFF6B7280),
                ),
                textAlign: TextAlign.center,
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildCategories() {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 32, horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Categories',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF111827),
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          _categories.isEmpty
              ? _buildCategorySkeleton()
              : SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 4),
                  child: Row(
                    children: _categories.map((category) {
                      final isSelected = _selectedCategoryId == category.id;
                      return Container(
                        margin: const EdgeInsets.only(right: 16),
                        child: GestureDetector(
                          onTap: () {
                            _onCategorySelected(isSelected ? null : category.id);
                            if (!isSelected) {
                              // Scroll to products section
                              Future.delayed(const Duration(milliseconds: 100), () {
                                // Find products section and scroll to it
                              });
                            }
                          },
                          child: Container(
                            width: 80,
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: isSelected ? const Color(0xFF2563EB) : Colors.white,
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: isSelected ? const Color(0xFF2563EB) : const Color(0xFFE5E7EB),
                              ),
                            ),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  width: 40,
                                  height: 40,
                                  decoration: BoxDecoration(
                                    color: isSelected 
                                        ? Colors.white.withOpacity(0.2)
                                        : const Color(0xFFDBEAFE),
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: Center(
                                    child: Text(
                                      _getCategoryEmoji(category.name),
                                      style: const TextStyle(fontSize: 20),
                                    ),
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  category.name,
                                  style: TextStyle(
                                    fontSize: 10,
                                    fontWeight: FontWeight.w500,
                                    color: isSelected ? Colors.white : const Color(0xFF111827),
                                  ),
                                  textAlign: TextAlign.center,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
        ],
      ),
    );
  }

  Widget _buildCategorySkeleton() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 4),
      child: Row(
        children: List.generate(8, (index) => 
          Container(
            width: 80,
            margin: const EdgeInsets.only(right: 16),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFE5E7EB),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: const Color(0xFFD1D5DB),
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  width: 40,
                  height: 12,
                  decoration: BoxDecoration(
                    color: const Color(0xFFD1D5DB),
                    borderRadius: BorderRadius.circular(6),
                  ),
                ),
              ],
            ),
          )
        ),
      ),
    );
  }

  Widget _buildProducts() {
    return Container(
      color: const Color(0xFFF9FAFB),
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Featured Products',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: Color(0xFF111827),
            ),
          ),
          const SizedBox(height: 32),
          _products.isEmpty
              ? _buildProductSkeleton()
              : GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    crossAxisSpacing: 24,
                    mainAxisSpacing: 24,
                    childAspectRatio: 0.75,
                  ),
                  itemCount: _products.length > 8 ? 8 : _products.length,
                  itemBuilder: (context, index) {
                    final product = _products[index];
                    return GestureDetector(
                      onTap: () {
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (context) => ProductDetailPage(product: product),
                          ),
                        );
                      },
                      child: Container(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: const Color(0xFFE5E7EB)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            // Product Image
                            Expanded(
                              child: Container(
                                width: double.infinity,
                                decoration: const BoxDecoration(
                                  color: Color(0xFFE5E7EB),
                                  borderRadius: BorderRadius.vertical(
                                    top: Radius.circular(8),
                                  ),
                                ),
                                child: product.primaryImageUrl.isNotEmpty
                                    ? CachedNetworkImage(
                                        imageUrl: product.primaryImageUrl,
                                        fit: BoxFit.cover,
                                        placeholder: (context, url) => const Center(
                                          child: CircularProgressIndicator(),
                                        ),
                                        errorWidget: (context, url, error) => const Center(
                                          child: Text(
                                            'No Image',
                                            style: TextStyle(color: Color(0xFF9CA3AF)),
                                          ),
                                        ),
                                      )
                                    : const Center(
                                        child: Text(
                                          'No Image',
                                          style: TextStyle(color: Color(0xFF9CA3AF)),
                                        ),
                                      ),
                              ),
                            ),
                            // Product Details
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    product.name,
                                    style: const TextStyle(
                                      fontWeight: FontWeight.w600,
                                      fontSize: 14,
                                    ),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    product.description,
                                    style: const TextStyle(
                                      fontSize: 12,
                                      color: Color(0xFF6B7280),
                                    ),
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    _formatPrice(product.price),
                                    style: const TextStyle(
                                      fontWeight: FontWeight.bold,
                                      color: Color(0xFF2563EB),
                                      fontSize: 14,
                                    ),
                                  ),
                                  if (product.stockQuantity <= 5) ...[
                                    const SizedBox(height: 4),
                                    Text(
                                      'Only ${product.stockQuantity} left!',
                                      style: const TextStyle(
                                        fontSize: 10,
                                        color: Color(0xFFF59E0B),
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                ),
        ],
      ),
    );
  }

  Widget _buildProductSkeleton() {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 24,
        mainAxisSpacing: 24,
        childAspectRatio: 0.75,
      ),
      itemCount: 8,
      itemBuilder: (context, index) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: const Color(0xFFE5E7EB)),
          ),
          child: Column(
            children: [
              Expanded(
                child: Container(
                  width: double.infinity,
                  decoration: const BoxDecoration(
                    color: Color(0xFFE5E7EB),
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(8),
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      height: 16,
                      decoration: BoxDecoration(
                        color: const Color(0xFFE5E7EB),
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      height: 12,
                      width: 100,
                      decoration: BoxDecoration(
                        color: const Color(0xFFE5E7EB),
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      height: 16,
                      width: 80,
                      decoration: BoxDecoration(
                        color: const Color(0xFFE5E7EB),
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildCTASection() {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF059669)],
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 64, horizontal: 16),
        child: Column(
          children: [
            const Text(
              'Ready to Start Selling?',
              style: TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.bold,
                color: Colors.white,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            const Text(
              'Join hundreds of vendors on YD Shop and reach thousands of customers across Rwanda.',
              style: TextStyle(
                fontSize: 18,
                color: Colors.white,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 32),
            Column(
              children: [
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton(
                    onPressed: () => widget.onNavigate('become-vendor'),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: const Color(0xFF2563EB),
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: const Text(
                      'Apply as Vendor',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton(
                    onPressed: () => widget.onNavigate('become-rider'),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.white,
                      side: const BorderSide(color: Colors.white, width: 2),
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                    child: const Text(
                      'Become a Rider',
                      style: TextStyle(fontWeight: FontWeight.w600),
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

  Widget _buildTestimonials() {
    return Container(
      color: const Color(0xFFF9FAFB),
      padding: const EdgeInsets.symmetric(vertical: 64, horizontal: 16),
      child: Column(
        children: [
          const Text(
            'What Our Customers Say',
            style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.bold,
              color: Color(0xFF111827),
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 16),
          const Text(
            'Trusted by students and locals across Rwanda',
            style: TextStyle(
              fontSize: 16,
              color: Color(0xFF6B7280),
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 48),
          _testimonialsLoading
              ? _buildTestimonialsSkeleton()
              : _testimonials.isEmpty
                  ? _buildDefaultTestimonials()
                  : Column(
                      children: _testimonials.map((testimonial) => 
                        _buildTestimonialCard(testimonial)
                      ).toList(),
                    ),
        ],
      ),
    );
  }

  Widget _buildTestimonialsSkeleton() {
    return Column(
      children: List.generate(3, (index) => 
        Container(
          margin: const EdgeInsets.only(bottom: 24),
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: const Color(0xFFE5E7EB)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: List.generate(5, (i) => 
                  Container(
                    width: 20,
                    height: 20,
                    margin: const EdgeInsets.only(right: 4),
                    decoration: BoxDecoration(
                      color: const Color(0xFFE5E7EB),
                      borderRadius: BorderRadius.circular(4),
                    ),
                  )
                ),
              ),
              const SizedBox(height: 16),
              Container(
                height: 16,
                decoration: BoxDecoration(
                  color: const Color(0xFFE5E7EB),
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              const SizedBox(height: 8),
              Container(
                height: 16,
                width: 200,
                decoration: BoxDecoration(
                  color: const Color(0xFFE5E7EB),
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: const BoxDecoration(
                      color: Color(0xFFE5E7EB),
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        width: 80,
                        height: 16,
                        decoration: BoxDecoration(
                          color: const Color(0xFFE5E7EB),
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Container(
                        width: 60,
                        height: 12,
                        decoration: BoxDecoration(
                          color: const Color(0xFFE5E7EB),
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        )
      ),
    );
  }

  Widget _buildDefaultTestimonials() {
    final defaultTestimonials = [
      {
        'customer_name': 'Jean Claude',
        'customer_location': 'Huye, Rwanda',
        'testimonial_text': 'Great platform! Fast delivery and quality products. Highly recommended for students.',
        'rating': 5
      },
      {
        'customer_name': 'Marie Uwimana',
        'customer_location': 'Nyanza, Rwanda',
        'testimonial_text': 'Amazing service and affordable prices. Perfect for our daily needs.',
        'rating': 5
      },
      {
        'customer_name': 'David Nkurunziza',
        'customer_location': 'Kigali, Rwanda',
        'testimonial_text': 'Reliable vendors and quick support. YD Shop is my go-to marketplace.',
        'rating': 5
      },
    ];
    
    return Column(
      children: defaultTestimonials.map((testimonial) => 
        _buildTestimonialCard(testimonial)
      ).toList(),
    );
  }

  Widget _buildTestimonialCard(Map<String, dynamic> testimonial) {
    return Container(
      margin: const EdgeInsets.only(bottom: 24),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: const Color(0xFFE5E7EB)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Rating stars
          Row(
            children: List.generate(5, (index) => 
              Icon(
                index < (testimonial['rating'] ?? 5) 
                    ? Icons.star 
                    : Icons.star_border,
                color: const Color(0xFFFBBF24),
                size: 20,
              )
            ),
          ),
          const SizedBox(height: 16),
          // Testimonial text
          Text(
            '"${testimonial['testimonial_text']}"',
            style: const TextStyle(
              fontSize: 16,
              color: Color(0xFF6B7280),
              height: 1.5,
            ),
          ),
          const SizedBox(height: 16),
          // Customer info
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: const BoxDecoration(
                  color: Color(0xFFDBEAFE),
                  shape: BoxShape.circle,
                ),
                child: Center(
                  child: Text(
                    (testimonial['customer_name'] ?? 'V')[0].toUpperCase(),
                    style: const TextStyle(
                      color: Color(0xFF2563EB),
                      fontWeight: FontWeight.w600,
                      fontSize: 16,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 12),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    testimonial['customer_name'] ?? 'Verified Customer',
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      color: Color(0xFF111827),
                      fontSize: 14,
                    ),
                  ),
                  Text(
                    testimonial['customer_location'] ?? 'Rwanda',
                    style: const TextStyle(
                      fontSize: 12,
                      color: Color(0xFF6B7280),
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

  Widget _buildFooter() {
    return Container(
      color: const Color(0xFF111827),
      padding: const EdgeInsets.symmetric(vertical: 48, horizontal: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Main footer content
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Company Info
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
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
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                          color: Colors.white,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Multi-vendor e-commerce platform for Rwanda.',
                    style: TextStyle(
                      color: Color(0xFF9CA3AF),
                      fontSize: 14,
                      height: 1.5,
                    ),
                  ),
                  const SizedBox(height: 8),
                  const Text(
                    'Connecting people across Rwanda with affordable products and reliable delivery services. Shop electronics, fashion, groceries, and more from trusted local vendors.',
                    style: TextStyle(
                      color: Color(0xFF9CA3AF),
                      fontSize: 14,
                      height: 1.5,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 32),
              // Quick Links
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Quick Links',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 16),
                  _buildFooterLink('Shop All'),
                  _buildFooterLink('Sell on YD Shop'),
                  _buildFooterLink('Become a Rider'),
                  _buildFooterLink("Today's Deals"),
                ],
              ),
              const SizedBox(height: 32),
              // Customer Service
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Customer Service',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 16),
                  _buildFooterLink('Help Center'),
                  _buildFooterLink('Track Order'),
                  _buildFooterLink('Returns & Refunds'),
                  _buildFooterLink('Payment Methods'),
                  _buildFooterLink('FAQs'),
                ],
              ),
              const SizedBox(height: 32),
              // Contact Us
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Contact Us',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 16),
                  _buildContactItem(
                    Icons.location_on,
                    'Nyanza, Southern Province, Rwanda',
                    const Color(0xFF60A5FA),
                  ),
                  _buildContactItem(
                    Icons.phone,
                    '+250 794 047 261',
                    const Color(0xFF60A5FA),
                  ),
                  _buildContactItem(
                    Icons.email,
                    'info@youngdevsofficial.com',
                    const Color(0xFF60A5FA),
                  ),
                  _buildContactItem(
                    Icons.chat,
                    'Available 24/7 on WhatsApp',
                    const Color(0xFF4ADE80),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 32),
          // Bottom Bar
          Container(
            padding: const EdgeInsets.only(top: 24),
            decoration: const BoxDecoration(
              border: Border(
                top: BorderSide(color: Color(0xFF374151)),
              ),
            ),
            child: Column(
              children: [
                const Text(
                  '© 2026 YD Shop. All rights reserved.',
                  style: TextStyle(
                    color: Color(0xFF9CA3AF),
                    fontSize: 14,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    GestureDetector(
                      onTap: () {},
                      child: const Text(
                        'Privacy Policy',
                        style: TextStyle(
                          color: Color(0xFF9CA3AF),
                          fontSize: 14,
                        ),
                      ),
                    ),
                    const SizedBox(width: 24),
                    GestureDetector(
                      onTap: () {},
                      child: const Text(
                        'Terms of Service',
                        style: TextStyle(
                          color: Color(0xFF9CA3AF),
                          fontSize: 14,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFooterLink(String text) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: GestureDetector(
        onTap: () {
          switch (text) {
            case 'Shop All':
              widget.onNavigate('home');
              break;
            case 'Sell on YD Shop':
              widget.onNavigate('become-vendor');
              break;
            case 'Become a Rider':
              widget.onNavigate('become-rider');
              break;
            case 'Help Center':
            case 'Track Order':
            case 'Returns & Refunds':
            case 'Payment Methods':
            case 'FAQs':
              widget.onNavigate('help');
              break;
          }
        },
        child: Text(
          text,
          style: const TextStyle(
            color: Color(0xFF9CA3AF),
            fontSize: 14,
          ),
        ),
      ),
    );
  }

  Widget _buildContactItem(IconData icon, String text, Color iconColor) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            icon,
            color: iconColor,
            size: 16,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                color: Color(0xFF9CA3AF),
                fontSize: 14,
                height: 1.5,
              ),
            ),
          ),
        ],
      ),
    );
  }

  String _getCategoryEmoji(String categoryName) {
    switch (categoryName.toLowerCase()) {
      case 'electronics':
        return '📱';
      case 'fashion':
        return '👕';
      case 'food & groceries':
        return '🛒';
      case 'home & living':
        return '🏠';
      case 'books & stationery':
        return '📚';
      case 'health & beauty':
        return '💄';
      case 'sports & fitness':
        return '🏋️';
      case 'services':
        return '🔧';
      default:
        return '📦';
    }
  }
}
