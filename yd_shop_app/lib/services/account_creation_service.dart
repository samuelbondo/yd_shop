import 'package:supabase_flutter/supabase_flutter.dart';
import '../services/supabase_service.dart';
import '../utils/logger.dart';

class AccountCreationService {
  static final SupabaseClient _supabase = SupabaseService.client;

  /// Validate account creation token (mirrors web validateToken)
  static Future<Map<String, dynamic>> validateToken(String token) async {
    try {
      final response = await _supabase
          .from('account_creation_tokens')
          .select('*')
          .eq('token', token)
          .eq('used', false)
          .single();

      if (response == null) {
        return {'success': false, 'error': 'Invalid or expired token'};
      }

      // Check if token is expired
      final expiresAt = DateTime.parse(response['expires_at']);
      if (expiresAt.isBefore(DateTime.now())) {
        return {'success': false, 'error': 'Token has expired'};
      }

      return {'success': true, 'tokenData': response};
    } catch (error) {
      Logger.error('Token validation error: $error');
      return {'success': false, 'error': 'Invalid or expired token'};
    }
  }

  /// Create account for approved vendor/rider (mirrors web createApprovedAccount)
  static Future<Map<String, dynamic>> createApprovedAccount(
    String token,
    String password,
    String fullName,
  ) async {
    try {
      // Validate token first
      final tokenValidation = await validateToken(token);
      if (tokenValidation['success'] != true || tokenValidation['tokenData'] == null) {
        return {'success': false, 'error': tokenValidation['error']};
      }

      final tokenData = tokenValidation['tokenData'];

      // Create auth user
      final authResponse = await _supabase.auth.signUp(
        email: tokenData['email'],
        password: password,
        data: {
          'full_name': fullName,
          'role': tokenData['role'],
          'approved': true,
        },
      );

      if (authResponse.user == null) {
        return {'success': false, 'error': 'Failed to create user account'};
      }

      // Mark token as used
      await _supabase
          .from('account_creation_tokens')
          .update({'used': true})
          .eq('token', token);

      // Get application data to create profile
      Map<String, dynamic>? applicationData;
      if (tokenData['role'] == 'vendor') {
        final appResponse = await _supabase
            .from('vendor_applications')
            .select('*')
            .eq('id', tokenData['application_id'])
            .single();
        applicationData = appResponse;
      } else {
        final appResponse = await _supabase
            .from('rider_applications')
            .select('*')
            .eq('id', tokenData['application_id'])
            .single();
        applicationData = appResponse;
      }

      // Create role-specific profile
      if (tokenData['role'] == 'vendor' && applicationData != null) {
        await _supabase.from('vendor_profiles').insert({
          'user_id': authResponse.user!.id,
          'business_name': applicationData['business_name'],
          'business_description': applicationData['business_description'],
          'business_type': applicationData['business_type'],
          'location_id': applicationData['location_id'],
          'address': applicationData['address'],
          'momo_number': applicationData['momo_number'],
          'momo_name': applicationData['momo_name'],
          'is_verified': true,
        });
      } else if (tokenData['role'] == 'rider' && applicationData != null) {
        await _supabase.from('rider_profiles').insert({
          'user_id': authResponse.user!.id,
          'location_id': applicationData['location_id'],
          'address': applicationData['address'],
          'vehicle_type': applicationData['vehicle_type'],
          'vehicle_plate': applicationData['vehicle_plate'],
          'is_verified': true,
        });
      }

      return {'success': true};
    } catch (error) {
      Logger.error('Account creation error: $error');
      return {'success': false, 'error': error.toString()};
    }
  }
}