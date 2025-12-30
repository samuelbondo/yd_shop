import { supabase } from './supabase';
import { ImageOptimizationService } from './imageOptimizationService';
import { sanitize } from './sanitize';

export class AdminProfileService {
  private static readonly PROFILE_BUCKET = 'user-avatars';
  private static readonly MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  private static readonly ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];

  // Upload admin profile image
  static async uploadProfileImage(
    file: File,
    userId: string,
    onProgress?: (progress: number) => void
  ): Promise<{ success: boolean; imageUrl?: string; error?: string }> {
    try {
      console.log('Starting profile image upload for user:', userId);
      
      // Validate file
      if (file.size > this.MAX_FILE_SIZE) {
        return { success: false, error: 'File size exceeds 5MB limit' };
      }

      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ext || !this.ALLOWED_EXTENSIONS.includes(ext)) {
        return { success: false, error: 'Invalid file type. Use JPG, PNG, or WebP' };
      }

      onProgress?.(10);

      // Process image
      const { processed } = await ImageOptimizationService.processImages([file]);
      if (processed.length === 0) {
        return { success: false, error: 'Failed to process image' };
      }

      onProgress?.(50);

      const { webp } = processed[0];
      const sanitizedUserId = sanitize.input(userId);
      const timestamp = Date.now();
      const profilePath = `profiles/${sanitizedUserId}/avatar_${timestamp}.webp`;

      console.log('Uploading to path:', profilePath);

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from(this.PROFILE_BUCKET)
        .upload(profilePath, webp, { upsert: true });

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw uploadError;
      }

      onProgress?.(80);

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(this.PROFILE_BUCKET)
        .getPublicUrl(profilePath);

      const imageUrl = sanitize.url(urlData.publicUrl);
      console.log('Generated image URL:', imageUrl);

      // Update user profile
      const { error: updateError } = await supabase
        .from('users')
        .update({ 
          avatar_url: imageUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (updateError) {
        console.error('Database update error:', updateError);
        throw updateError;
      }

      onProgress?.(100);
      console.log('Profile image upload completed successfully');

      return { success: true, imageUrl };
    } catch (error) {
      console.error('Profile image upload failed:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Upload failed' 
      };
    }
  }

  // Update admin profile
  static async updateProfile(
    userId: string,
    profileData: {
      full_name?: string;
      phone?: string;
      avatar_url?: string;
      bio?: string;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const sanitizedData = {
        ...(profileData.full_name && { full_name: sanitize.input(profileData.full_name) }),
        ...(profileData.phone && { phone: sanitize.input(profileData.phone) }),
        ...(profileData.avatar_url && { avatar_url: sanitize.url(profileData.avatar_url) }),
        ...(profileData.bio && { bio: sanitize.input(profileData.bio) }),
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('users')
        .update(sanitizedData)
        .eq('id', userId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Update failed' 
      };
    }
  }

  // Get admin profile
  static async getProfile(userId: string) {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, email, full_name, phone, avatar_url, bio, role, created_at, updated_at')
        .eq('id', userId)
        .eq('role', 'admin')
        .single();

      if (error) throw error;

      return { success: true, data };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch profile' 
      };
    }
  }

  // Delete profile image
  static async deleteProfileImage(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current avatar URL to extract path
      const { data: user } = await supabase
        .from('users')
        .select('avatar_url')
        .eq('id', userId)
        .single();

      if (user?.avatar_url) {
        // Extract path from URL
        const url = new URL(user.avatar_url);
        const path = url.pathname.split('/').slice(-2).join('/'); // Get last two segments

        // Delete from storage
        await supabase.storage
          .from(this.PROFILE_BUCKET)
          .remove([path]);
      }

      // Update user record
      const { error } = await supabase
        .from('users')
        .update({ 
          avatar_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Delete failed' 
      };
    }
  }
}