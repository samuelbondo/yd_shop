// Persistent cache service using localStorage to prevent repeated API calls
export class CacheService {
  private static readonly CACHE_PREFIX = 'cache_';
  static set(key: string, data: any, ttlMinutes: number = 5) {
    try {
      const cacheEntry = {
        data,
        timestamp: Date.now(),
        expiresAt: Date.now() + (ttlMinutes * 60 * 1000),
        ttl: ttlMinutes * 60 * 1000
      };
      localStorage.setItem(this.CACHE_PREFIX + key, JSON.stringify(cacheEntry));
    } catch (error) {
      console.warn('Failed to set cache:', error);
    }
  }
  static get(key: string) {
    if (typeof window === 'undefined') return null;
    try {
      const cached = localStorage.getItem(this.CACHE_PREFIX + key);
      if (!cached) return null;
      const cacheEntry = JSON.parse(cached);
      if (!cacheEntry || !cacheEntry.expiresAt) return null;
      if (Date.now() > cacheEntry.expiresAt) {
        this.clear(key);
        return null;
      }
      return cacheEntry.data;
    } catch (error) {
      console.warn('Failed to get cache:', error);
      return null;
    }
  }
  static clear(pattern?: string) {
    if (typeof window === 'undefined') return;
    try {
      if (pattern) {
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
          if (key.startsWith(this.CACHE_PREFIX) && key.includes(pattern)) {
            localStorage.removeItem(key);
          }
        });
      } else {
        // Clear all cache entries
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
          if (key.startsWith(this.CACHE_PREFIX)) {
            localStorage.removeItem(key);
          }
        });
      }
    } catch (error) {
      console.warn('Failed to clear cache:', error);
    }
  }
}
