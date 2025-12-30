import { supabase } from './supabase';
import { ImageOptimizationService } from './imageOptimizationService';
import { sanitize } from './sanitize';

export class OptimizedUploadService {
  private static readonly BUCKET_NAME = 'product-images';
  private static readonly PROFILE_BUCKET = 'profile-images';
  private static readonly ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
  private static readonly MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  
  // Role-based upload permissions
  private static readonly UPLOAD_PERMISSIONS = {
    admin: { canUpload: true, maxFiles: 10, maxSize: 20 * 1024 * 1024, canUploadProfile: true },
    vendor: { canUpload: true, maxFiles: 5, maxSize: 10 * 1024 * 1024, canUploadProfile: false },
    customer: { canUpload: false, maxFiles: 0, maxSize: 0, canUploadProfile: false },
    rider: { canUpload: false, maxFiles: 0, maxSize: 0, canUploadProfile: false }
  };

  // Enhanced validation with optional role checking
  private static validateInputs(
    files: File[], 
    productId: string, 
    userRole?: 'admin' | 'vendor' | 'customer' | 'rider'
  ): { valid: boolean; error?: string } {
    // Optional role-based validation
    if (userRole) {
      const permissions = this.UPLOAD_PERMISSIONS[userRole];
      if (!permissions.canUpload) {
        return { valid: false, error: `Upload not allowed for ${userRole}s` };
      }
      if (files.length > permissions.maxFiles) {
        return { valid: false, error: `Maximum ${permissions.maxFiles} files allowed` };
      }
    }

    // Sanitize productId
    const cleanProductId = sanitize.input(productId);
    if (!cleanProductId || cleanProductId !== productId) {
      return { valid: false, error: 'Invalid product ID' };
    }

    // Validate files
    for (const file of files) {
      const maxSize = userRole ? this.UPLOAD_PERMISSIONS[userRole].maxSize : this.MAX_FILE_SIZE;
      if (file.size > maxSize) {
        const maxSizeMB = Math.round(maxSize / (1024 * 1024));
        return { valid: false, error: `File ${file.name} exceeds ${maxSizeMB}MB limit` };
      }
      
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!ext || !this.ALLOWED_EXTENSIONS.includes(ext)) {
        return { valid: false, error: `File ${file.name} has invalid extension` };
      }
    }

    return { valid: true };
  }

  // Upload optimized images to Supabase
  static async uploadProductImages(
    files: File[], 
    productId: string,
    onProgress?: (progress: number) => void,
    userRole?: 'admin' | 'vendor' | 'customer' | 'rider'
  ): Promise<{
    success: boolean;
    images: Array<{
      original_url: string;
      webp_url: string;
      thumbnail_url: string;
      file_name: string;
    }>;
    errors: string[];
  }> {
    try {
      // Validate inputs with optional role checking
      const validation = this.validateInputs(files, productId, userRole);
      if (!validation.valid) {
        return { success: false, images: [], errors: [validation.error!] };
      }

      // Process images (convert to WebP)
      onProgress?.(10);
      const { processed, errors } = await ImageOptimizationService.processImages(files);
      
      if (processed.length === 0) {
        return { success: false, images: [], errors: errors.map(e => e.error) };
      }

      const uploadedImages = [];
      const uploadErrors = [...errors.map(e => e.error)];
      
      // Upload each processed image set
      for (let i = 0; i < processed.length; i++) {
        const { original, webp, thumbnail } = processed[i];
        const progress = 10 + ((i + 1) / processed.length) * 80;
        
        try {
          const timestamp = Date.now();
          const sanitizedProductId = sanitize.input(productId);
          const baseName = `${sanitizedProductId}_${timestamp}_${i}`;
          
          // Sanitize file extension
          const fileExt = original.name.split('.').pop()?.toLowerCase();
          const safeExt = this.ALLOWED_EXTENSIONS.includes(fileExt || '') ? fileExt : 'jpg';
          
          // Upload original
          const originalPath = `products/${sanitizedProductId}/original/${baseName}.${safeExt}`;
          const { data: originalData, error: originalError } = await supabase.storage
            .from(this.BUCKET_NAME)
            .upload(originalPath, original);

          if (originalError) throw originalError;

          // Upload WebP
          const webpPath = `products/${sanitizedProductId}/webp/${baseName}.webp`;
          const { data: webpData, error: webpError } = await supabase.storage
            .from(this.BUCKET_NAME)
            .upload(webpPath, webp);

          if (webpError) throw webpError;

          // Upload thumbnail
          const thumbPath = `products/${sanitizedProductId}/thumbnails/${baseName}_thumb.webp`;
          const { data: thumbData, error: thumbError } = await supabase.storage
            .from(this.BUCKET_NAME)
            .upload(thumbPath, thumbnail);

          if (thumbError) throw thumbError;

          // Get public URLs
          const { data: originalUrl } = supabase.storage
            .from(this.BUCKET_NAME)
            .getPublicUrl(originalPath);

          const { data: webpUrl } = supabase.storage
            .from(this.BUCKET_NAME)
            .getPublicUrl(webpPath);

          const { data: thumbnailUrl } = supabase.storage
            .from(this.BUCKET_NAME)
            .getPublicUrl(thumbPath);

          uploadedImages.push({
            original_url: sanitize.url(originalUrl.publicUrl),
            webp_url: sanitize.url(webpUrl.publicUrl),
            thumbnail_url: sanitize.url(thumbnailUrl.publicUrl),
            file_name: sanitize.input(original.name)
          });

          onProgress?.(progress);
        } catch (error) {
          const sanitizedFileName = sanitize.input(original.name);
          const errorMsg = error instanceof Error ? sanitize.log(error.message) : 'Unknown error';
          uploadErrors.push(`Failed to upload ${sanitizedFileName}: ${errorMsg}`);
        }
      }

      onProgress?.(100);
      
      return {
        success: uploadedImages.length > 0,
        images: uploadedImages,
        errors: uploadErrors
      };
    } catch (error) {
      return {
        success: false,
        images: [],
        errors: [error instanceof Error ? error.message : 'Upload failed']
      };
    }
  }

  // Delete images from storage
  static async deleteProductImages(imagePaths: string[]): Promise<{ success: boolean; errors: string[] }> {
    const errors = [];
    
    for (const path of imagePaths) {
      try {
        const { error } = await supabase.storage
          .from(this.BUCKET_NAME)
          .remove([path]);
        
        if (error) {
          errors.push(`Failed to delete ${path}: ${error.message}`);
        }
      } catch (error) {
        errors.push(`Failed to delete ${path}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    return { success: errors.length === 0, errors };
  }

  // Get optimized image URL (prefers WebP, falls back to original)
  static getOptimizedImageUrl(originalUrl: string, webpUrl?: string): string {
    // Sanitize input URLs
    const cleanOriginalUrl = sanitize.url(originalUrl);
    const cleanWebpUrl = webpUrl ? sanitize.url(webpUrl) : undefined;
    
    // Check if browser supports WebP
    if (cleanWebpUrl && this.supportsWebP()) {
      return cleanWebpUrl;
    }
    return cleanOriginalUrl;
  }

  // Check WebP support (cached)
  private static _webpSupported: boolean | null = null;
  private static supportsWebP(): boolean {
    if (this._webpSupported !== null) {
      return this._webpSupported;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    this._webpSupported = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    return this._webpSupported;
  }

  // Batch upload with progress tracking
  static async batchUploadWithProgress(
    fileGroups: Array<{ files: File[]; productId: string }>,
    onOverallProgress?: (progress: number) => void,
    onItemProgress?: (itemIndex: number, progress: number) => void
  ) {
    const results = [];
    
    for (let i = 0; i < fileGroups.length; i++) {
      const { files, productId } = fileGroups[i];
      
      const result = await this.uploadProductImages(
        files,
        productId,
        (progress) => {
          onItemProgress?.(i, progress);
          const overallProgress = ((i / fileGroups.length) * 100) + (progress / fileGroups.length);
          onOverallProgress?.(overallProgress);
        },
        undefined // userRole optional
      );
      
      results.push(result);
    }
    
    return results;
  }
}