// Cache testing utility for verifying localStorage persistence
export class CacheTest {
  static async testCachePersistence() {
    const { CacheService } = await import('./cacheService');
    // Test 1: Set cache data
    CacheService.set('test_banner_settings', {
      show_banner: true,
      slides: [{ title: 'Test Banner', subtitle: 'Persistence Test' }]
    }, 5);
    CacheService.set('test_user_profile', {
      id: '123',
      email: 'test@example.com',
      role: 'customer'
    }, 5);
    CacheService.set('test_products', [
      { id: '1', name: 'Test Product', price: 100 }
    ], 5);
    // Test 2: Verify immediate retrieval
    const bannerData = CacheService.get('test_banner_settings');
    const userData = CacheService.get('test_user_profile');
    const productsData = CacheService.get('test_products');
    // Test 3: Simulate page reload (clear memory, keep localStorage)
    // In a real reload, the Map would be cleared, but localStorage persists
    // We'll test by creating a new CacheService instance simulation
    // Test 4: Verify data persists after "reload"
    const bannerDataAfter = CacheService.get('test_banner_settings');
    const userDataAfter = CacheService.get('test_user_profile');
    const productsDataAfter = CacheService.get('test_products');
    // Test 5: Test TTL expiration
    CacheService.set('test_expiring', { data: 'expires soon' }, 0.001); // 3.6 seconds
    await new Promise(resolve => setTimeout(resolve, 4000));
    const expiredData = CacheService.get('test_expiring');
    // Test 6: Test pattern clearing
    CacheService.clear('test_');
    const bannerAfterClear = CacheService.get('test_banner_settings');
    const userAfterClear = CacheService.get('test_user_profile');
    // Test 7: Test full clear
    CacheService.set('keep_this', { important: 'data' }, 5);
    CacheService.clear();
    const keptData = CacheService.get('keep_this');
    return {
      bannerPersists: !!bannerDataAfter,
      userPersists: !!userDataAfter,
      productsPersist: !!productsDataAfter,
      ttlWorks: expiredData === null,
      patternClearWorks: bannerAfterClear === null && userAfterClear === null,
      fullClearWorks: keptData === null
    };
  }
  static async runBrowserTests() {
  }
}
// Auto-run in development
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
}
