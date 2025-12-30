export class ImageUtils {
  /**
   * Validates if a URL is a valid image URL
   */
  static isValidImageUrl(url: string): boolean {
    if (!url || typeof url !== 'string') return false;
    
    // Check if it's a data URL
    if (url.startsWith('data:image/')) return true;
    
    // Check if it's a valid HTTP/HTTPS URL
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  /**
   * Gets the best available image URL from a product image object
   */
  static getBestImageUrl(image: any): string {
    if (!image) return '/placeholder.svg';
    
    // Priority: webp_url > thumbnail_url > image_url
    return image.webp_url || image.thumbnail_url || image.image_url || '/placeholder.svg';
  }

  /**
   * Gets the primary image from an array of product images
   */
  static getPrimaryImage(images: any[]): any | null {
    if (!Array.isArray(images) || images.length === 0) return null;
    
    // Find primary image or return first image
    return images.find(img => img?.is_primary) || images[0];
  }

  /**
   * Sorts images by sort_order
   */
  static sortImages(images: any[]): any[] {
    if (!Array.isArray(images)) return [];
    
    return images.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  }

  /**
   * Creates a placeholder image data URL
   */
  static createPlaceholder(width: number = 200, height: number = 200, text: string = 'No Image'): string {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return '/placeholder.svg';
    
    // Background
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(0, 0, width, height);
    
    // Text
    ctx.fillStyle = '#6b7280';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2);
    
    return canvas.toDataURL();
  }

  /**
   * Optimizes image URL for display (adds query parameters for caching, etc.)
   */
  static optimizeImageUrl(url: string, options: { width?: number; height?: number; quality?: number } = {}): string {
    if (!this.isValidImageUrl(url)) return '/placeholder.svg';
    
    // For data URLs, return as-is
    if (url.startsWith('data:')) return url;
    
    try {
      const urlObj = new URL(url);
      
      // Add optimization parameters if supported
      if (options.width) urlObj.searchParams.set('w', options.width.toString());
      if (options.height) urlObj.searchParams.set('h', options.height.toString());
      if (options.quality) urlObj.searchParams.set('q', options.quality.toString());
      
      return urlObj.toString();
    } catch {
      return url;
    }
  }
}