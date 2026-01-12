import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../services/auth_service.dart';
import '../../services/product_service.dart' as product_service;
import '../../models/product_model.dart';
import '../../widgets/product_card.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final product_service.ProductService _productService = product_service.ProductService();
  final TextEditingController _searchController = TextEditingController();
  List<Product> _products = [];
  List<Category> _categories = [];
  bool _loading = true;
  String _selectedCategory = '';

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final products = await _productService.getProducts();
      final categories = await _productService.getCategories();
      
      setState(() {
        _products = products;
        _categories = categories;
        _loading = false;
      });
    } catch (e) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            // Header
            Container(
              padding: const EdgeInsets.all(16),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF16A085), Color(0xFF1ABC9C)],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                ),
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      Image.asset('assets/images/logo.jpeg', height: 30),
                      const SizedBox(width: 8),
                      const Text(
                        'YD Shop',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const Spacer(),
                      Consumer<AuthService>(
                        builder: (context, authService, child) {
                          return Text(
                            'Hi, ${authService.user?.fullName?.split(' ').first ?? 'User'}!',
                            style: const TextStyle(color: Colors.white),
                          );
                        },
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  // Search bar
                  TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      hintText: 'Search products...',
                      prefixIcon: const Icon(Icons.search),
                      filled: true,
                      fillColor: Colors.white,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(25),
                        borderSide: BorderSide.none,
                      ),
                    ),
                    onChanged: _onSearchChanged,
                  ),
                ],
              ),
            ),
            
            // Categories
            if (_categories.isNotEmpty) ...[
              Container(
                height: 100,
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: ListView.builder(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  itemCount: _categories.length,
                  itemBuilder: (context, index) {
                    final category = _categories[index];
                    final isSelected = _selectedCategory == category.id;
                    
                    return GestureDetector(
                      onTap: () => _selectCategory(category.id),
                      child: Container(
                        width: 80,
                        margin: const EdgeInsets.only(right: 12),
                        child: Column(
                          children: [
                            Container(
                              width: 60,
                              height: 60,
                              decoration: BoxDecoration(
                                color: isSelected ? const Color(0xFF16A085) : Colors.grey[200],
                                borderRadius: BorderRadius.circular(30),
                              ),
                              child: Icon(
                                _getCategoryIcon(category.name),
                                color: isSelected ? Colors.white : Colors.grey[600],
                                size: 30,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              category.name,
                              style: TextStyle(
                                fontSize: 10,
                                color: isSelected ? const Color(0xFF16A085) : Colors.grey[600],
                                fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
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
              const Divider(height: 1),
            ],
            
            // Products
            Expanded(
              child: _loading
                  ? const Center(child: CircularProgressIndicator())
                  : _products.isEmpty
                      ? const Center(
                          child: Text(
                            'No products available',
                            style: TextStyle(color: Colors.grey),
                          ),
                        )
                      : GridView.builder(
                          padding: const EdgeInsets.all(16),
                          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: 2,
                            crossAxisSpacing: 12,
                            mainAxisSpacing: 12,
                            childAspectRatio: 0.75,
                          ),
                          itemCount: _products.length,
                          itemBuilder: (context, index) {
                            return ProductCard(product: _products[index]);
                          },
                        ),
            ),
          ],
        ),
      ),
    );
  }

  void _onSearchChanged(String query) {
    // Implement search functionality
    setState(() {
      if (query.isEmpty) {
        _loadData();
      } else {
        _products = _products
            .where((product) =>
                product.name.toLowerCase().contains(query.toLowerCase()))
            .toList();
      }
    });
  }

  void _selectCategory(String categoryId) {
    setState(() {
      _selectedCategory = _selectedCategory == categoryId ? '' : categoryId;
      if (_selectedCategory.isEmpty) {
        _loadData();
      } else {
        _products = _products
            .where((product) => product.categoryId == categoryId)
            .toList();
      }
    });
  }

  IconData _getCategoryIcon(String categoryName) {
    switch (categoryName.toLowerCase()) {
      case 'electronics':
        return Icons.phone_android;
      case 'fashion':
        return Icons.checkroom;
      case 'food & groceries':
        return Icons.local_grocery_store;
      case 'home & living':
        return Icons.home;
      case 'books & stationery':
        return Icons.book;
      case 'health & beauty':
        return Icons.favorite;
      case 'sports & fitness':
        return Icons.fitness_center;
      case 'services':
        return Icons.build;
      default:
        return Icons.category;
    }
  }
}

class Category {
  final String id;
  final String name;
  final String slug;
  final String? icon;

  Category({
    required this.id,
    required this.name,
    required this.slug,
    this.icon,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'],
      name: json['name'],
      slug: json['slug'],
      icon: json['icon'],
    );
  }
}