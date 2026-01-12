import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'widgets/app_header.dart';
import 'widgets/app_footer.dart';
import 'widgets/feedback_form.dart';
import 'screens/product_detail_page.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  await Supabase.initialize(
    url: 'https://mjopdcgjmjmvnabsoedf.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0ODY4MjIsImV4cCI6MjA4MjA2MjgyMn0.G0nqRJRl8Iay8X0O2Bsv7AiXA6jr6X6XMsJbYg5KBp8',
  );

  runApp(const YDShopApp());
}

class YDShopApp extends StatelessWidget {
  const YDShopApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'YD Shop - Rwanda Student Marketplace',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        primarySwatch: Colors.blue,
        primaryColor: const Color(0xFF2563EB),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2563EB),
          brightness: Brightness.light,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          foregroundColor: Colors.black,
          elevation: 1,
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF2563EB),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8),
            ),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFF2563EB)),
          ),
        ),
      ),
      home: const AppLayout(),
    );
  }
}

class AppLayout extends StatefulWidget {
  const AppLayout({super.key});

  @override
  State<AppLayout> createState() => _AppLayoutState();
}

class _AppLayoutState extends State<AppLayout> {
  String _currentPage = 'home';
  Map<String, dynamic>? _selectedProduct;
  int _cartCount = 0;
  int _notificationCount = 0;
  
  // Data
  List<Map<String, dynamic>> _products = [];
  List<Map<String, dynamic>> _categories = [];
  List<Map<String, dynamic>> _testimonials = [];
  
  // Loading states
  bool _productsLoading = true;
  bool _categoriesLoading = true;
  bool _testimonialsLoading = true;
  
  // Search and filters
  String _searchQuery = '';
  String? _selectedCategory;
  String _sortBy = 'featured';
  
  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      // Load products using exact same query as web app
      final productsResponse = await Supabase.instance.client
          .from('products')
          .select(`
            *,
            category:categories(id, name),
            product_images(
              id,
              image_url,
              webp_url,
              alt_text,
              is_primary,
              sort_order
            ),
            vendor:vendor_profiles(
              id,
              business_name,
              rating,
              total_sales
            )
          `)
          .eq('status', 'active')
          .eq('is_approved', true)
          .order('created_at', ascending: false)
          .limit(50);
      
      // Load categories
      final categoriesResponse = await Supabase.instance.client
          .from('categories')
          .select('id, name, slug, description, icon')
          .eq('is_active', true)
          .order('sort_order')
          .limit(20);
      
      // Load testimonials
      final reviewsResponse = await Supabase.instance.client
          .rpc('get_admin_reviews');

      setState(() {
        // Transform products exactly like web app
        _products = (productsResponse as List).map((product) => {
          final productMap = Map<String, dynamic>.from(product);
          // Sort images by sort_order like web app
          if (productMap['product_images'] != null) {
            final images = List<Map<String, dynamic>>.from(productMap['product_images']);
            images.sort((a, b) => (a['sort_order'] ?? 0).compareTo(b['sort_order'] ?? 0));
            productMap['images'] = images;
            productMap['product_images'] = images;
          } else {
            productMap['images'] = [];
            productMap['product_images'] = [];
          }
          return productMap;
        }).toList();
        
        _categories = List<Map<String, dynamic>>.from(categoriesResponse);
        
        // Transform testimonials exactly like web app
        if (reviewsResponse != null && reviewsResponse.isNotEmpty) {
          _testimonials = (reviewsResponse as List)
              .where((r) => r['is_approved'] == true && r['rating'] >= 4 && r['comment'] != null)
              .take(3)
              .map((review) => {
                return {
                  'id': review['id'],
                  'customer_name': review['customer_name'] ?? 'Verified Customer',
                  'customer_location': 'Rwanda',
                  'customer_avatar_url': null,
                  'testimonial_text': review['comment'],
                  'rating': review['rating']
                };
              })
              .toList();
        }
        
        _productsLoading = false;
        _categoriesLoading = false;
        _testimonialsLoading = false;
      });
    } catch (e) {
      print('Error loading data: $e');
      setState(() {
        _productsLoading = false;
        _categoriesLoading = false;
        _testimonialsLoading = false;
      });
    }
  }

  void _handleNavigate(String page) {
    setState(() {
      _currentPage = page;
      _selectedProduct = null;
    });
  }

  void _handleViewProduct(Map<String, dynamic> product) {
    setState(() {
      _selectedProduct = product;
      _currentPage = 'product-detail';
    });
  }

  Widget _renderPage() {
    switch (_currentPage) {
      case 'home':
        return _buildHomePage();
      case 'product-detail':
        if (_selectedProduct != null) {
          return ProductDetailPage(
            product: _selectedProduct!,
            onBack: () => _handleNavigate('home'),
            onNavigate: _handleNavigate,
          );
        }
        return _buildHomePage();
      case 'cart':
        return _buildCartPage();
      case 'orders':
        return _buildOrdersPage();
      case 'help':
        return _buildHelpPage();
      case 'become-vendor':
        return _buildBecomeVendorPage();
      case 'become-rider':
        return _buildBecomeRiderPage();
      case 'auth':
        return _buildAuthPage();
      case 'customer-dashboard':
        return _buildCustomerDashboardPage();
      default:
        return _buildHomePage();
    }
  }

  bool _showHeaderFooter() {
    return !['auth', 'auth-callback', 'create-account', 'forgot-password', 'reset-password', 'change-email', 'signup'].contains(_currentPage);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          Column(
            children: [
              // Header
              if (_showHeaderFooter())
                AppHeader(
                  onNavigate: _handleNavigate,
                  currentPage: _currentPage,
                  cartCount: _cartCount,
                  notificationCount: _notificationCount,
                ),
              
              // Main content
              Expanded(
                child: _renderPage(),
              ),
              
              // Footer
              if (_showHeaderFooter())
                AppFooter(
                  onNavigate: _handleNavigate,
                ),
            ],
          ),
          
          // Floating feedback button
          if (_showHeaderFooter())
            const FloatingFeedbackButton(),
        ],
      ),
    );
  }

  Widget _buildHomePage() {
    return SingleChildScrollView(
      child: Column(
        children: [
          // Hero Banner
          _buildHeroBanner(),
          
          // Features Section
          _buildFeaturesSection(),
          
          // Categories Section
          _buildCategoriesSection(),
          
          // Featured Products
          if (_products.where((p) => p['is_featured'] == true).isNotEmpty)
            _buildFeaturedProductsSection(),
          
          // All Products Section
          _buildAllProductsSection(),
          
          // CTA Section
          _buildCTASection(),
          
          // Testimonials
          _buildTestimonialsSection(),
        ],
      ),
    );
  }

  Widget _buildHeroBanner() {
    return Container(
      height: 300,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF059669)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text(
                'Welcome to YD Shop',
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              const Text(
                "Rwanda's fastest-growing student marketplace",
                style: TextStyle(
                  fontSize: 16,
                  color: Colors.white,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 32),
              ElevatedButton(
                onPressed: () {
                  // Scroll to products section
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: const Color(0xFF2563EB),
                  padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 16),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                child: const Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text('Shop Now'),
                    SizedBox(width: 8),
                    Icon(Icons.arrow_forward),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFeaturesSection() {
    final features = [
      {'icon': Icons.local_shipping, 'title': 'Fast Delivery', 'desc': 'Same-day in Nyanza & Huye'},
      {'icon': Icons.security, 'title': 'Secure Payment', 'desc': 'MTN & Airtel'},
      {'icon': Icons.access_time, 'title': '24/7 Support', 'desc': 'WhatsApp: +250794047261'},
      {'icon': Icons.credit_card, 'title': 'Best Prices', 'desc': 'Affordable for students'},
    ];

    return Container(
      padding: const EdgeInsets.all(24),
      color: Colors.white,
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          childAspectRatio: 2.5,
        ),
        itemCount: features.length,
        itemBuilder: (context, index) {
          final feature = features[index];
          return Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: const Color(0xFF2563EB).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  feature['icon'] as IconData,
                  color: const Color(0xFF2563EB),
                  size: 24,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      feature['title'] as String,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 14,
                      ),
                    ),
                    Text(
                      feature['desc'] as String,
                      style: const TextStyle(
                        color: Colors.grey,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildCategoriesSection() {
    return Container(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Categories',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 16),
          _categoriesLoading
              ? _buildCategoriesLoading()
              : _buildCategoriesGrid(),
        ],
      ),
    );
  }

  Widget _buildCategoriesLoading() {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 1,
      ),
      itemCount: 8,
      itemBuilder: (context, index) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.grey[200],
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Center(
            child: CircularProgressIndicator(),
          ),
        );
      },
    );
  }

  Widget _buildCategoriesGrid() {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 4,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 1,
      ),
      itemCount: _categories.length,
      itemBuilder: (context, index) {
        final category = _categories[index];
        final isSelected = _selectedCategory == category['id'];
        
        return GestureDetector(
          onTap: () {
            setState(() {
              _selectedCategory = isSelected ? null : category['id'];
            });
          },
          child: Container(
            decoration: BoxDecoration(
              color: isSelected ? const Color(0xFF2563EB) : Colors.white,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: isSelected ? const Color(0xFF2563EB) : Colors.grey[300]!,
              ),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: isSelected 
                        ? Colors.white.withOpacity(0.2) 
                        : const Color(0xFF2563EB).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Center(
                    child: Text(
                      _getCategoryIcon(category['icon']),
                      style: const TextStyle(fontSize: 20),
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  category['name'],
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                    color: isSelected ? Colors.white : Colors.black,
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
    );
  }

  String _getCategoryIcon(String? icon) {
    switch (icon) {
      case 'smartphone': return '📱';
      case 'shirt': return '👕';
      case 'shopping-basket': return '🛒';
      case 'home': return '🏠';
      case 'book-open': return '📚';
      case 'heart': return '💄';
      case 'dumbbell': return '🏋️';
      case 'wrench': return '🔧';
      default: return '📦';
    }
  }

  Widget _buildFeaturedProductsSection() {
    final featuredProducts = _products.where((p) => p['is_featured'] == true).toList();
    
    return Container(
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [Colors.orange[50]!, Colors.yellow[50]!],
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'HOT DEALS',
                style: TextStyle(
                  color: Colors.orange[600],
                  fontWeight: FontWeight.w600,
                  fontSize: 12,
                  letterSpacing: 1,
                ),
              ),
              const Text(
                'Featured',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          SizedBox(
            height: 280,
            child: ListView.builder(
              scrollDirection: Axis.horizontal,
              itemCount: featuredProducts.take(6).length,
              itemBuilder: (context, index) {
                final product = featuredProducts[index];
                return Container(
                  width: 180,
                  margin: const EdgeInsets.only(right: 12),
                  child: _buildProductCard(product),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAllProductsSection() {
    final filteredProducts = _getFilteredProducts();
    
    return Container(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'All Products',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text(
                    '${filteredProducts.length} products',
                    style: const TextStyle(color: Colors.grey),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 16),
          
          // Search bar
          TextField(
            decoration: const InputDecoration(
              hintText: 'Search products...',
              prefixIcon: Icon(Icons.search),
              border: OutlineInputBorder(),
            ),
            onChanged: (value) {
              setState(() {
                _searchQuery = value;
              });
            },
          ),
          const SizedBox(height: 16),
          
          // Products grid
          _productsLoading
              ? _buildProductsLoading()
              : filteredProducts.isEmpty
                  ? _buildNoProducts()
                  : _buildProductsGrid(filteredProducts),
        ],
      ),
    );
  }

  List<Map<String, dynamic>> _getFilteredProducts() {
    List<Map<String, dynamic>> result = [..._products];
    
    if (_searchQuery.isNotEmpty) {
      final query = _searchQuery.toLowerCase();
      result = result.where((p) =>
          p['name'].toString().toLowerCase().contains(query) ||
          (p['description']?.toString().toLowerCase().contains(query) ?? false) ||
          (p['category']?['name']?.toString().toLowerCase().contains(query) ?? false)
      ).toList();
    }
    
    if (_selectedCategory != null) {
      result = result.where((p) => p['category_id'] == _selectedCategory).toList();
    }
    
    switch (_sortBy) {
      case 'price-low':
        result.sort((a, b) => (a['price'] ?? 0).compareTo(b['price'] ?? 0));
        break;
      case 'price-high':
        result.sort((a, b) => (b['price'] ?? 0).compareTo(a['price'] ?? 0));
        break;
      case 'rating':
        result.sort((a, b) => (b['rating'] ?? 0).compareTo(a['rating'] ?? 0));
        break;
      case 'newest':
        result.sort((a, b) => DateTime.parse(b['created_at']).compareTo(DateTime.parse(a['created_at'])));
        break;
      case 'featured':
      default:
        result.sort((a, b) => (b['is_featured'] == true ? 1 : 0).compareTo(a['is_featured'] == true ? 1 : 0));
    }
    
    return result;
  }

  Widget _buildProductsLoading() {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.75,
      ),
      itemCount: 6,
      itemBuilder: (context, index) {
        return Container(
          decoration: BoxDecoration(
            color: Colors.grey[200],
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Center(
            child: CircularProgressIndicator(),
          ),
        );
      },
    );
  }

  Widget _buildNoProducts() {
    return Center(
      child: Column(
        children: [
          const Icon(
            Icons.search_off,
            size: 64,
            color: Colors.grey,
          ),
          const SizedBox(height: 16),
          const Text(
            'No products found',
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Try adjusting your search or filters',
            style: TextStyle(color: Colors.grey),
          ),
          const SizedBox(height: 16),
          ElevatedButton(
            onPressed: () {
              setState(() {
                _selectedCategory = null;
                _searchQuery = '';
              });
            },
            child: const Text('Clear Filters'),
          ),
        ],
      ),
    );
  }

  Widget _buildProductsGrid(List<Map<String, dynamic>> products) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.75,
      ),
      itemCount: products.length,
      itemBuilder: (context, index) {
        final product = products[index];
        return _buildProductCard(product);
      },
    );
  }

  Widget _buildProductCard(Map<String, dynamic> product) {
    // Get primary image exactly like web app
    String? primaryImageUrl;
    final images = product['images'] as List? ?? product['product_images'] as List? ?? [];
    if (images.isNotEmpty) {
      // Find primary image first
      final primaryImage = images.firstWhere(
        (img) => img['is_primary'] == true,
        orElse: () => images.first,
      );
      primaryImageUrl = primaryImage['webp_url'] ?? primaryImage['image_url'];
    }
    
    return GestureDetector(
      onTap: () => _handleViewProduct(product),
      child: Card(
        elevation: 2,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Container(
                decoration: BoxDecoration(
                  color: Colors.grey[200],
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(12),
                  ),
                ),
                child: primaryImageUrl != null
                    ? ClipRRect(
                        borderRadius: const BorderRadius.vertical(
                          top: Radius.circular(12),
                        ),
                        child: Image.network(
                          primaryImageUrl,
                          width: double.infinity,
                          height: double.infinity,
                          fit: BoxFit.cover,
                          errorBuilder: (context, error, stackTrace) {
                            return const Center(
                              child: Icon(
                                Icons.image,
                                size: 40,
                                color: Colors.grey,
                              ),
                            );
                          },
                        ),
                      )
                    : const Center(
                        child: Icon(
                          Icons.image,
                          size: 40,
                          color: Colors.grey,
                        ),
                      ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Featured badge like web app
                  if (product['is_featured'] == true)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(
                        color: Colors.orange[100],
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        'FEATURED',
                        style: TextStyle(
                          color: Colors.orange[800],
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  if (product['is_featured'] == true) const SizedBox(height: 4),
                  
                  Text(
                    product['name'] ?? '',
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 14,
                    ),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                  const SizedBox(height: 4),
                  
                  // Category like web app
                  if (product['category'] != null)
                    Text(
                      product['category']['name'] ?? '',
                      style: TextStyle(
                        color: Colors.grey[600],
                        fontSize: 12,
                      ),
                    ),
                  const SizedBox(height: 4),
                  
                  // Rating like web app
                  if (product['rating'] != null && product['rating'] > 0)
                    Row(
                      children: [
                        ...List.generate(
                          5,
                          (index) => Icon(
                            index < (product['rating'] ?? 0).floor()
                                ? Icons.star
                                : Icons.star_border,
                            size: 12,
                            color: Colors.amber,
                          ),
                        ),
                        const SizedBox(width: 4),
                        Text(
                          '(${product['rating']?.toStringAsFixed(1) ?? '0.0'})',
                          style: const TextStyle(
                            fontSize: 10,
                            color: Colors.grey,
                          ),
                        ),
                      ],
                    ),
                  const SizedBox(height: 4),
                  
                  Text(
                    _formatPrice(product['price']),
                    style: const TextStyle(
                      color: Color(0xFF2563EB),
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                    ),
                  ),
                  const SizedBox(height: 8),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () {
                        setState(() {
                          _cartCount++;
                        });
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(
                            content: Text('Added ${product['name']} to cart!'),
                            backgroundColor: const Color(0xFF2563EB),
                          ),
                        );
                      },
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 8),
                      ),
                      child: const Text(
                        'Add to Cart',
                        style: TextStyle(fontSize: 12),
                      ),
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

  String _formatPrice(dynamic price) {
    if (price == null) return '0 RWF';
    final amount = price is String ? double.tryParse(price) ?? 0.0 : price.toDouble();
    return '${amount.toStringAsFixed(0).replaceAllMapped(
      RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
      (Match m) => '${m[1]},',
    )} RWF';
  }

  Widget _buildCTASection() {
    return Container(
      padding: const EdgeInsets.all(32),
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF059669)],
        ),
      ),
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
              fontSize: 16,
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
                  onPressed: () => _handleNavigate('become-vendor'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.white,
                    foregroundColor: const Color(0xFF2563EB),
                    padding: const EdgeInsets.symmetric(vertical: 16),
                  ),
                  child: const Text(
                    'Apply as Vendor',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton(
                  onPressed: () => _handleNavigate('become-rider'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white,
                    side: const BorderSide(color: Colors.white, width: 2),
                    padding: const EdgeInsets.symmetric(vertical: 16),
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
    );
  }

  Widget _buildTestimonialsSection() {
    return Container(
      padding: const EdgeInsets.all(24),
      color: Colors.grey[50],
      child: Column(
        children: [
          const Text(
            'What Our Customers Say',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          const Text(
            'Trusted by students and locals across Rwanda',
            style: TextStyle(color: Colors.grey),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 24),
          _testimonialsLoading
              ? _buildTestimonialsLoading()
              : _buildTestimonialsGrid(),
        ],
      ),
    );
  }

  Widget _buildTestimonialsLoading() {
    return Column(
      children: List.generate(3, (index) => Container(
        margin: const EdgeInsets.only(bottom: 16),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.grey.withOpacity(0.1),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: const Center(child: CircularProgressIndicator()),
      )),
    );
  }

  Widget _buildTestimonialsGrid() {
    return Column(
      children: _testimonials.map((testimonial) {
        return Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            boxShadow: [
              BoxShadow(
                color: Colors.grey.withOpacity(0.1),
                blurRadius: 4,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: List.generate(testimonial['rating'] ?? 5, (index) => 
                  const Icon(
                    Icons.star,
                    color: Colors.amber,
                    size: 16,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                '"${testimonial['testimonial_text']}"',
                style: const TextStyle(
                  fontSize: 14,
                  color: Colors.grey,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  CircleAvatar(
                    radius: 20,
                    backgroundColor: const Color(0xFF2563EB).withOpacity(0.1),
                    child: Text(
                      testimonial['customer_name'][0].toUpperCase(),
                      style: const TextStyle(
                        color: Color(0xFF2563EB),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        testimonial['customer_name'],
                        style: const TextStyle(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        testimonial['customer_location'],
                        style: const TextStyle(
                          color: Colors.grey,
                          fontSize: 12,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        );
      }).toList(),
    );
  }

  // Placeholder pages
  Widget _buildCartPage() {
    return const Center(
      child: Text(
        'Cart Page',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildOrdersPage() {
    return const Center(
      child: Text(
        'Orders Page',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildHelpPage() {
    return const Center(
      child: Text(
        'Help Center',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildBecomeVendorPage() {
    return const Center(
      child: Text(
        'Become a Vendor',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildBecomeRiderPage() {
    return const Center(
      child: Text(
        'Become a Rider',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildAuthPage() {
    return const Center(
      child: Text(
        'Authentication',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }

  Widget _buildCustomerDashboardPage() {
    return const Center(
      child: Text(
        'Customer Dashboard',
        style: TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
      ),
    );
  }
}