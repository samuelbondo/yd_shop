import 'package:supabase_flutter/supabase_flutter.dart';
import 'dart:io';

class SupabaseService {
  // Supabase configuration matching the web app
  static const String supabaseUrl = 'https://mjopdcgjmjmvnabsoedf.supabase.co';
  static const String supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0ODY4MjIsImV4cCI6MjA4MjA2MjgyMn0.G0nqRJRl8Iay8X0O2Bsv7AiXA6jr6X6XMsJbYg5KBp8';

  final SupabaseClient _client = Supabase.instance.client;

  // Product methods
  Future<String> uploadProductImage(File file, String fileName) async {
    final path = 'products/$fileName';
    await _client.storage.from('product-images').upload(path, file);
    return _client.storage.from('product-images').getPublicUrl(path);
  }

  Future<Map<String, dynamic>?> getVendorProfile(String userId) async {
    final response = await _client
        .from('vendor_profiles')
        .select()
        .eq('user_id', userId)
        .single();
    return response;
  }

  Future<void> createProduct(Map<String, dynamic> productData, List<dynamic> images) async {
    await _client.from('products').insert(productData);
  }

  Future<void> updateProduct(String productId, Map<String, dynamic> productData, List<dynamic> images) async {
    await _client.from('products').update(productData).eq('id', productId);
  }

  Future<void> deleteProduct(String productId) async {
    await _client.from('products').delete().eq('id', productId);
  }

  Future<void> updateProductStatus(String productId, String status) async {
    await _client.from('products').update({'status': status}).eq('id', productId);
  }

  Future<void> approveProduct(String productId, String adminId) async {
    await _client.from('products').update({
      'is_approved': true,
      'approved_by': adminId,
      'approved_at': DateTime.now().toIso8601String(),
    }).eq('id', productId);
  }

  Future<void> getAllProducts(String userId, String? role) async {
    // Stub implementation
  }

  Future<void> getCategories() async {
    // Stub implementation
  }

  Future<void> getActiveVendors() async {
    // Stub implementation
  }