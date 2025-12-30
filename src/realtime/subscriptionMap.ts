// Comprehensive Realtime Subscription Map
// This file documents all active realtime subscriptions and their usage

export const REALTIME_SUBSCRIPTION_MAP = {
  // HIGH PRIORITY - Customer Experience
  HIGH_PRIORITY_CUSTOMER: {
    cart_items: {
      tables: ['cart_items'],
      events: ['INSERT', 'UPDATE', 'DELETE'],
      throttleMs: 0,
      usedBy: [
        'CartContext.tsx - Live cart sync across tabs/devices',
        'useCartRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}',
        'session_id=eq.{sessionId}'
      ],
      reason: 'Critical for cart consistency across tabs and devices'
    },
    
    carts: {
      tables: ['carts'],
      events: ['UPDATE'],
      throttleMs: 0,
      usedBy: [
        'useCartsRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}',
        'session_id=eq.{sessionId}'
      ],
      reason: 'Cart state changes (totals, status)'
    },

    orders: {
      tables: ['orders'],
      events: ['INSERT', 'UPDATE'],
      throttleMs: 0,
      usedBy: [
        'OrdersPage.tsx - Live order status updates',
        'useOrdersRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}'
      ],
      reason: 'Critical for order status tracking'
    },

    order_items: {
      tables: ['order_items'],
      events: ['INSERT', 'UPDATE'],
      throttleMs: 0,
      usedBy: [
        'useOrderItemsRealtime hook'
      ],
      filters: [
        'order_id=eq.{orderId}'
      ],
      reason: 'Partial fulfillment and item-level updates'
    },

    order_status_history: {
      tables: ['order_status_history'],
      events: ['INSERT'],
      throttleMs: 0,
      usedBy: [
        'useOrderStatusRealtime hook'
      ],
      filters: [
        'order_id=eq.{orderId}'
      ],
      reason: 'Live order timeline updates'
    },

    notifications: {
      tables: ['notifications'],
      events: ['INSERT', 'UPDATE'],
      throttleMs: 0,
      usedBy: [
        'NotificationCenter.tsx - In-app notifications',
        'useNotificationsRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}'
      ],
      reason: 'Real-time notifications and browser alerts'
    },

    wishlists: {
      tables: ['wishlists'],
      events: ['INSERT', 'DELETE'],
      throttleMs: 0,
      usedBy: [
        'useWishlistsRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}'
      ],
      reason: 'Cross-device wishlist synchronization'
    }
  },

  // MEDIUM PRIORITY - Catalog Updates (Throttled)
  MEDIUM_PRIORITY_CATALOG: {
    products: {
      tables: ['products'],
      events: ['UPDATE'],
      throttleMs: 500,
      usedBy: [
        'Product listing pages',
        'useProductsRealtime hook'
      ],
      filters: [
        'status=eq.approved',
        'vendor_id=eq.{vendorId}'
      ],
      reason: 'Price and stock changes can be frequent, throttled to prevent spam'
    },

    product_variants: {
      tables: ['product_variants'],
      events: ['UPDATE'],
      throttleMs: 500,
      usedBy: [
        'Product detail pages',
        'useProductVariantsRealtime hook'
      ],
      filters: [
        'product_id=eq.{productId}'
      ],
      reason: 'Variant stock and price updates'
    },

    product_images: {
      tables: ['product_images'],
      events: ['INSERT', 'DELETE'],
      throttleMs: 0,
      usedBy: [
        'Product galleries',
        'useProductImagesRealtime hook'
      ],
      filters: [
        'product_id=eq.{productId}'
      ],
      reason: 'Live gallery updates for product images'
    },

    categories: {
      tables: ['categories'],
      events: ['UPDATE'],
      throttleMs: 0,
      usedBy: [
        'Navigation components',
        'useCategoriesRealtime hook'
      ],
      filters: [],
      reason: 'Category name and structure changes'
    }
  },

  // OPTIONAL - Logistics (Heavily Throttled)
  OPTIONAL_LOGISTICS: {
    delivery_tracking: {
      tables: ['delivery_tracking'],
      events: ['INSERT', 'UPDATE'],
      throttleMs: 1000,
      usedBy: [
        'Order tracking pages',
        'useDeliveryRealtime hook'
      ],
      filters: [
        'order_id=eq.{orderId}'
      ],
      reason: 'High-frequency GPS updates, heavily throttled'
    }
  },

  // ADMIN & OPERATIONS
  ADMIN_AND_OPS: {
    vendor_profiles: {
      tables: ['vendor_profiles'],
      events: ['UPDATE'],
      throttleMs: 0,
      usedBy: [
        'Admin dashboard',
        'useVendorProfilesRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}',
        'status=eq.active'
      ],
      reason: 'Vendor status and profile changes'
    },

    vendor_applications: {
      tables: ['vendor_applications'],
      events: ['UPDATE'],
      throttleMs: 0,
      usedBy: [
        'Admin approval workflow',
        'Vendor dashboard',
        'useVendorApplicationsRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}',
        'status=eq.pending'
      ],
      reason: 'Live approval status updates'
    },

    rider_profiles: {
      tables: ['rider_profiles'],
      events: ['UPDATE'],
      throttleMs: 0,
      usedBy: [
        'Delivery management',
        'useRiderProfilesRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}',
        'is_available=eq.true'
      ],
      reason: 'Rider availability status'
    },

    rider_applications: {
      tables: ['rider_applications'],
      events: ['UPDATE'],
      throttleMs: 0,
      usedBy: [
        'Admin review queue',
        'Rider dashboard',
        'useRiderApplicationsRealtime hook'
      ],
      filters: [
        'user_id=eq.{userId}',
        'status=eq.pending'
      ],
      reason: 'Live application review status'
    }
  }
} as const

// Usage Guidelines
export const REALTIME_USAGE_GUIDELINES = {
  DO: [
    'Use feature hooks (useCartRealtime, useOrdersRealtime, etc.)',
    'Apply server-side filters to reduce bandwidth',
    'Clean up subscriptions in useEffect return',
    'Use throttling for high-frequency tables',
    'Check realtimeFlags before subscribing'
  ],
  
  DONT: [
    'Call supabase.channel() directly in components',
    'Subscribe without proper cleanup',
    'Subscribe to analytics or log tables',
    'Create multiple subscriptions for the same data',
    'Subscribe without user/session filters'
  ],

  PERFORMANCE_NOTES: [
    'cart_items: No throttling - critical for UX',
    'products: 500ms throttling - frequent price updates',
    'delivery_tracking: 1000ms throttling - GPS spam prevention',
    'notifications: No throttling - user expects instant alerts'
  ]
}

// Active Subscription Counter (for monitoring)
export function getActiveSubscriptionCount(): number {
  const allTables = Object.values(REALTIME_SUBSCRIPTION_MAP).flatMap(
    category => Object.keys(category)
  )
  return allTables.length
}

// Get subscription config by table name
export function getSubscriptionConfig(tableName: string) {
  for (const category of Object.values(REALTIME_SUBSCRIPTION_MAP)) {
    if (tableName in category) {
      return category[tableName as keyof typeof category]
    }
  }
  return null
}