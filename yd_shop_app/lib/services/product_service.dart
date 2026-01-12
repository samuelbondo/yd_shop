import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/product_model.dart';
import '../utils/logger.dart';

class ProductService {
  final SupabaseClient _supabase = Supabase.instance.client;

  Future<List<Product>> getProducts({String? categoryId, String? search}) async {
    try {
      final response = await _supabase
          .from('products')
          .select('''
            *,
            vendor:vendor_profiles(business_name),
            category:categories(name),
            images:product_images(image_url, alt_text, is_primary)
          ''')
          .eq('status', 'active')
          .order('created_at', ascending: false);
      
      return response.map<Product>((product) => Product.fromJson(product)).toList();
    } catch (e) {
      Logger.error('Error getting products: $e');
      return [];
    }
  }

  Future<List<Category>> getCategories() async {
    try {
      final response = await _supabase
          .from('categories')
          .select()
          .eq('is_active', true)
          .order('sort_order');

      return response.map<Category>((category) => Category.fromJson(category)).toList();
    } catch (e) {
      Logger.error('Error getting categories: $e');
      return [];
    }
  }

  Future<Product?> getProduct(String productId) async {
    try {
      final response = await _supabase
          .from('products')
          .select('''
            *,
            vendor:vendor_profiles(business_name, rating, total_reviews),
            category:categories(name),
            images:product_images(image_url, alt_text, is_primary),
            reviews:reviews(rating, title, comment, created_at, user:users(full_name))
          ''')
          .eq('id', productId)
          .single();

      return Product.fromJson(response);
    } catch (e) {
      Logger.error('Error getting product: $e');
      return null;
    }
  }
}

class Category {
  final String id;
  final String name;
  final String slug;
  final String? icon;
  final bool isActive;
  final int sortOrder;

  Category({
    required this.id,
    required this.name,
    required this.slug,
    this.icon,
    this.isActive = true,
    this.sortOrder = 0,
  });

  factory Category.fromJson(Map<String, dynamic> json) {
    return Category(
      id: json['id'],
      name: json['name'],
      slug: json['slug'],
      icon: json['icon'],
      isActive: json['is_active'] ?? true,
      sortOrder: json['sort_order'] ?? 0,
    );
  }
}