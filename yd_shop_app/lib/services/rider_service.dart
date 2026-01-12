import 'dart:io';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/rider_models.dart';
import '../utils/logger.dart';

class RiderService {
  final SupabaseClient _supabase = Supabase.instance.client;
  
  Future<RiderProfile?> getRiderProfile(String userId) async {
    try {
      final response = await _supabase
          .from('rider_profiles')
          .select()
          .eq('user_id', userId)
          .single();
      
      return RiderProfile.fromJson(response);
    } catch (e) {
      Logger.error('Error getting rider profile: $e');
      return null;
    }
  }

  Future<RiderStats> getRiderStats(String userId) async {
    try {
      final riderProfile = await getRiderProfile(userId);
      if (riderProfile == null) return RiderStats();

      final today = DateTime.now();
      final startOfDay = DateTime(today.year, today.month, today.day);
      final endOfDay = startOfDay.add(const Duration(days: 1));

      final todayDeliveries = await _supabase
          .from('orders')
          .select('id, delivery_fee')
          .eq('rider_id', riderProfile.id)
          .eq('status', 'delivered')
          .gte('updated_at', startOfDay.toIso8601String())
          .lt('updated_at', endOfDay.toIso8601String());

      final totalDeliveries = await _supabase
          .from('orders')
          .select('id, delivery_fee')
          .eq('rider_id', riderProfile.id)
          .eq('status', 'delivered');

      final todayEarnings = todayDeliveries.fold<double>(
        0.0, 
        (sum, order) => sum + (order['delivery_fee'] ?? 0.0).toDouble()
      );

      final totalEarnings = totalDeliveries.fold<double>(
        0.0, 
        (sum, order) => sum + (order['delivery_fee'] ?? 0.0).toDouble()
      );

      return RiderStats(
        todayDeliveries: todayDeliveries.length,
        totalDeliveries: totalDeliveries.length,
        todayEarnings: todayEarnings,
        totalEarnings: totalEarnings,
        rating: riderProfile.rating,
      );
    } catch (e) {
      Logger.error('Error getting rider stats: $e');
      return RiderStats();
    }
  }

  Future<List<DeliveryOrder>> getAssignedDeliveries(String userId) async {
    try {
      final riderProfile = await getRiderProfile(userId);
      if (riderProfile == null) return [];

      final response = await _supabase
          .from('orders')
          .select('''
            *,
            vendor:vendor_profiles(business_name),
            items:order_items(
              product_name, 
              quantity, 
              unit_price, 
              total_price,
              selected_image_id,
              selected_image:product_images(image_url, alt_text, brand, color, type)
            )
          ''')
          .eq('rider_id', riderProfile.id)
          .inFilter('status', ['ready_for_pickup', 'out_for_delivery'])
          .order('created_at', ascending: false);

      return response.map<DeliveryOrder>((order) => DeliveryOrder.fromJson(order)).toList();
    } catch (e) {
      Logger.error('Error getting assigned deliveries: $e');
      return [];
    }
  }

  Future<List<DeliveryOrder>> getAvailableDeliveries() async {
    try {
      final response = await _supabase
          .from('orders')
          .select('''
            *,
            vendor:vendor_profiles(business_name),
            items:order_items(
              product_name, 
              quantity, 
              unit_price, 
              total_price,
              selected_image_id,
              selected_image:product_images(image_url, alt_text, brand, color, type)
            )
          ''')
          .eq('status', 'ready_for_pickup')
          .isFilter('rider_id', null)
          .order('created_at', ascending: false);

      return response.map<DeliveryOrder>((order) => DeliveryOrder.fromJson(order)).toList();
    } catch (e) {
      Logger.error('Error getting available deliveries: $e');
      return [];
    }
  }

  Future<bool> acceptDelivery(String orderId, String userId) async {
    try {
      final riderProfile = await getRiderProfile(userId);
      if (riderProfile == null) return false;

      await _supabase
          .from('orders')
          .update({'rider_id': riderProfile.id})
          .eq('id', orderId);

      return true;
    } catch (e) {
      Logger.error('Error accepting delivery: $e');
      return false;
    }
  }

  Future<bool> updateDeliveryStatus(String orderId, String newStatus, String userId) async {
    try {
      await _supabase.rpc('update_order_status', params: {
        'order_id': orderId,
        'new_status': newStatus,
        'notes': 'Status updated by rider to $newStatus'
      });

      return true;
    } catch (e) {
      Logger.error('Error updating delivery status: $e');
      return false;
    }
  }

  Future<String?> uploadDeliveryPhoto(String orderId, File imageFile) async {
    try {
      final fileName = '${orderId}-delivery-${DateTime.now().millisecondsSinceEpoch}.jpg';
      final filePath = 'delivery-photos/$fileName';

      await _supabase.storage
          .from('delivery-photos')
          .upload(filePath, imageFile);

      final publicUrl = _supabase.storage
          .from('delivery-photos')
          .getPublicUrl(filePath);

      await _supabase
          .from('orders')
          .update({'delivery_photo_url': publicUrl})
          .eq('id', orderId);

      return publicUrl;
    } catch (e) {
      Logger.error('Error uploading delivery photo: $e');
      return null;
    }
  }

  Future<List<DeliveryOrder>> getDeliveryHistory(String userId, {String? dateFilter}) async {
    try {
      final riderProfile = await getRiderProfile(userId);
      if (riderProfile == null) return [];

      var query = _supabase
          .from('orders')
          .select('''
            id, order_number, customer_name, delivery_fee, total,
            created_at, updated_at, status,
            vendor:vendor_profiles(business_name)
          ''')
          .eq('rider_id', riderProfile.id)
          .eq('status', 'delivered')
          .order('updated_at', ascending: false);

      if (dateFilter != null && dateFilter != 'all') {
        final now = DateTime.now();
        DateTime startDate;
        
        switch (dateFilter) {
          case 'today':
            startDate = DateTime(now.year, now.month, now.day);
            break;
          case 'week':
            startDate = now.subtract(const Duration(days: 7));
            break;
          case 'month':
            startDate = now.subtract(const Duration(days: 30));
            break;
          default:
            startDate = now.subtract(const Duration(days: 365));
        }
        
        query = query.gte('updated_at', startDate.toIso8601String());
      }

      final response = await query;
      return response.map<DeliveryOrder>((order) => DeliveryOrder.fromJson(order)).toList();
    } catch (e) {
      Logger.error('Error getting delivery history: $e');
      return [];
    }
  }

  Future<bool> updateRiderProfile(String userId, Map<String, dynamic> profileData) async {
    try {
      await _supabase
          .from('users')
          .update({
            'full_name': profileData['full_name'],
            'phone': profileData['phone'],
            'avatar_url': profileData['avatar_url'],
            'updated_at': DateTime.now().toIso8601String(),
          })
          .eq('id', userId);

      await _supabase
          .from('rider_profiles')
          .upsert({
            'user_id': userId,
            'vehicle_type': profileData['vehicle_type'],
            'vehicle_plate': profileData['vehicle_plate'],
            'license_number': profileData['license_number'],
            'location_id': profileData['location_id'],
            'id_card_url': profileData['id_card_url'],
            'license_url': profileData['license_url'],
            'updated_at': DateTime.now().toIso8601String(),
          });

      return true;
    } catch (e) {
      Logger.error('Error updating rider profile: $e');
      return false;
    }
  }

  Future<String?> uploadFile(File file, String bucket, String path) async {
    try {
      await _supabase.storage.from(bucket).upload(path, file);
      return _supabase.storage.from(bucket).getPublicUrl(path);
    } catch (e) {
      Logger.error('Error uploading file: $e');
      return null;
    }
  }

  Future<List<Location>> getLocations() async {
    try {
      final response = await _supabase
          .from('locations')
          .select()
          .eq('is_active', true)
          .order('district');

      return response.map<Location>((location) => Location.fromJson(location)).toList();
    } catch (e) {
      Logger.error('Error getting locations: $e');
      return [];
    }
  }

  RealtimeChannel subscribeToOrderUpdates(Function(Map<String, dynamic>) onUpdate) {
    return _supabase
        .channel('delivery-updates')
        .onPostgresChanges(
          event: PostgresChangeEvent.all,
          schema: 'public',
          table: 'orders',
          callback: (payload) => onUpdate(payload.newRecord),
        )
        .subscribe();
  }
}