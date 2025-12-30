import { supabase } from './supabase';
import { CacheService } from './cacheService';

// PRODUCTION STABLE VERSION - 2024-12-29
export class UserService {
  // Change user role (admin only)
  static async changeUserRole(userId: string, newRole: 'customer' | 'vendor' | 'rider' | 'admin') {
    try {
      if (!userId?.trim()) {
        return { success: false, error: 'User ID is required' };
      }

      const { data, error } = await supabase.rpc('admin_change_user_role', {
        user_id: userId,
        new_role: newRole
      });

      if (error) {
        console.error('Error changing user role:', error);
        return { success: false, error: error.message };
      }

      // Clear user cache to force refresh
      CacheService.clear('user_profile');
      CacheService.clear('all_users');

      return { success: true, data };
    } catch (error) {
      console.error('Error in changeUserRole:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Get user profile with role
  static async getUserProfile(userId: string) {
    console.log('🔍 UserService.getUserProfile called for:', userId);
    console.log('🆕 NEW VERSION - Using auth data only!');
    try {
      if (!userId?.trim()) {
        console.log('❌ No userId provided');
        return { data: null, error: { message: 'User ID is required' } };
      }

      const cacheKey = `user_profile_${userId}`;
      const cached = CacheService.get(cacheKey);
      if (cached) {
        console.log('💾 Returning cached user profile:', cached.role);
        return { data: cached, error: null };
      }

      // Get auth user data directly - NO DATABASE QUERY
      console.log('🔄 Getting auth user data directly...');
      const { data: authUser } = await supabase.auth.getUser();
      if (authUser?.user?.id === userId) {
        const userData = {
          id: authUser.user.id,
          email: authUser.user.email,
          full_name: authUser.user.user_metadata?.full_name || authUser.user.email?.split('@')[0] || '',
          role: 'customer',
          created_at: authUser.user.created_at,
          updated_at: authUser.user.updated_at
        };
        console.log('✅ Using auth user data:', userData.role);
        CacheService.set(cacheKey, userData, 5);
        return { data: userData, error: null };
      }

      console.log('❌ No matching auth user found');
      return { data: null, error: { message: 'User not found' } };
    } catch (error) {
      console.error('💥 Exception in getUserProfile:', error);
      return { data: null, error };
    }
  }

  // Get all users (admin only)
  static async getAllUsers() {
    try {
      const { data, error } = await supabase.rpc('get_all_users_admin');

      if (error) {
        console.error('Database error fetching users:', error);
        return { data: [], error };
      }

      // Parse JSON response from function
      const users = data || [];
      return { data: users, error: null };
    } catch (error) {
      console.error('Exception in getAllUsers:', error);
      return { data: [], error };
    }
  }

  // Admin reset password for any user (uses same method as forgot password)
  static async adminResetPassword(userEmail: string) {
    try {
      if (!userEmail?.trim()) {
        return { success: false, error: 'User email is required' };
      }

      // Use the same magic link approach as the forgot password page
      const { error } = await supabase.auth.signInWithOtp({
        email: userEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/reset-password`,
          shouldCreateUser: false
        }
      });

      if (error) {
        console.error('Error sending admin password reset:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      console.error('Error in adminResetPassword:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Update user profile
  static async updateUserProfile(userId: string, updates: {
    full_name?: string;
    phone?: string;
    avatar_url?: string;
  }) {
    try {
      if (!userId?.trim()) {
        return { data: null, error: { message: 'User ID is required' } };
      }

      // Validate inputs
      if (updates.full_name !== undefined && (!updates.full_name?.trim() || updates.full_name.trim().length < 2)) {
        return { data: null, error: { message: 'Full name must be at least 2 characters' } };
      }

      if (updates.phone !== undefined && updates.phone?.trim() && !/^[+]?[0-9\s\-()]{10,}$/.test(updates.phone.trim())) {
        return { data: null, error: { message: 'Please enter a valid phone number' } };
      }

      const { data, error } = await supabase
        .from('users')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) {
        console.error('Error updating user profile:', error);
        return { data: null, error };
      }

      // Clear cache to force refresh
      CacheService.clear(`user_profile_${userId}`);
      CacheService.clear('all_users');

      return { data, error: null };
    } catch (error) {
      console.error('Error in updateUserProfile:', error);
      return { data: null, error };
    }
  }
}