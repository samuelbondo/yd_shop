// Image optimization service for automatic WebP conversion
export class ImageOptimizationService {
  private static readonly MAX_WIDTH = 1200;
  private static readonly MAX_HEIGHT = 1200;
  private static readonly QUALITY = 0.85;
  private static readonly THUMBNAIL_SIZE = 300;

  // Convert image to WebP format
  static async convertToWebP(file: File): Promise<{
    original: File;
    webp: File;
    thumbnail: File;
  }> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }
      const img = new Image();

      img.onload = () => {
        try {
          // Calculate dimensions
          const { width, height } = this.calculateDimensions(img.width, img.height);
          
          // Set canvas size
          canvas.width = width;
          canvas.height = height;

          // Draw and compress main image
          ctx.drawImage(img, 0, 0, width, height);
          
          // Convert to WebP
          canvas.toBlob(
            (webpBlob) => {
              if (!webpBlob) {
                reject(new Error('Failed to convert to WebP'));
                return;
              }

              // Create thumbnail
              this.createThumbnail(img).then(thumbnailBlob => {
                const webpFile = new File([webpBlob], this.getWebPFileName(file.name), {
                  type: 'image/webp'
                });
                
                const thumbnailFile = new File([thumbnailBlob], this.getThumbnailFileName(file.name), {
                  type: 'image/webp'
                });

                resolve({
                  original: file,
                  webp: webpFile,
                  thumbnail: thumbnailFile
                });
              }).catch(reject);
            },
            'image/webp',
            this.QUALITY
          );
        } catch (error) {
          reject(error);
        }
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }

  // Create thumbnail
  private static createThumbnail(img: HTMLImageElement): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }
      
      canvas.width = this.THUMBNAIL_SIZE;
      canvas.height = this.THUMBNAIL_SIZE;

      // Calculate crop dimensions for square thumbnail
      const size = Math.min(img.width, img.height);
      const x = (img.width - size) / 2;
      const y = (img.height - size) / 2;

      ctx.drawImage(img, x, y, size, size, 0, 0, this.THUMBNAIL_SIZE, this.THUMBNAIL_SIZE);
      
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to create thumbnail'));
        },
        'image/webp',
        this.QUALITY
      );
    });
  }

  // Calculate optimal dimensions
  private static calculateDimensions(width: number, height: number) {
    if (width <= this.MAX_WIDTH && height <= this.MAX_HEIGHT) {
      return { width, height };
    }

    const ratio = Math.min(this.MAX_WIDTH / width, this.MAX_HEIGHT / height);
    return {
      width: Math.round(width * ratio),
      height: Math.round(height * ratio)
    };
  }

  // Generate WebP filename
  private static getWebPFileName(originalName: string): string {
    const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
    return `${nameWithoutExt}.webp`;
  }

  // Generate thumbnail filename
  private static getThumbnailFileName(originalName: string): string {
    const nameWithoutExt = originalName.replace(/\.[^/.]+$/, '');
    return `${nameWithoutExt}_thumb.webp`;
  }

  // Validate image file
  static validateImage(file: File): { valid: boolean; error?: string } {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!validTypes.includes(file.type)) {
      return { valid: false, error: 'Only JPEG, PNG, and WebP images are allowed' };
    }

    if (file.size > maxSize) {
      return { valid: false, error: 'Image size must be less than 10MB' };
    }

    return { valid: true };
  }

  // Batch process multiple images
  static async processImages(files: File[]): Promise<{
    processed: Array<{
      original: File;
      webp: File;
      thumbnail: File;
    }>;
    errors: Array<{ file: string; error: string }>;
  }> {
    const processed = [];
    const errors = [];

    for (const file of files) {
      try {
        const validation = this.validateImage(file);
        if (!validation.valid) {
          errors.push({ file: file.name, error: validation.error! });
          continue;
        }

        const result = await this.convertToWebP(file);
        processed.push(result);
      } catch (error) {
        errors.push({ 
          file: file.name, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        });
      }
    }

    return { processed, errors };
  }
}