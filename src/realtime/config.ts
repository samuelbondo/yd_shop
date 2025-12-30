// Centralized Realtime Subscription Configuration
export const realtimeConfig = {
  HIGH_PRIORITY_CUSTOMER: {
    cart_items: {
      events: ['INSERT', 'UPDATE', 'DELETE'] as const,
      throttleMs: 0,
      reason: 'Live cart sync across tabs/devices'
    },
    carts: {
      events: ['UPDATE'] as const,
      throttleMs: 0,
      reason: 'Cart state changes'
    },
    orders: {
      events: ['INSERT', 'UPDATE'] as const,
      throttleMs: 0,
      reason: 'Order status updates'
    },
    order_items: {
      events: ['INSERT', 'UPDATE'] as const,
      throttleMs: 0,
      reason: 'Partial fulfillment updates'
    },
    order_status_history: {
      events: ['INSERT'] as const,
      throttleMs: 0,
      reason: 'Live order timeline'
    },
    notifications: {
      events: ['INSERT', 'UPDATE'] as const,
      throttleMs: 0,
      reason: 'In-app notifications'
    },
    wishlists: {
      events: ['INSERT', 'DELETE'] as const,
      throttleMs: 0,
      reason: 'Cross-device wishlist sync'
    }
  },

  MEDIUM_PRIORITY_CATALOG: {
    products: {
      events: ['UPDATE'] as const,
      throttleMs: 500,
      reason: 'Price/stock changes can be frequent'
    },
    product_variants: {
      events: ['UPDATE'] as const,
      throttleMs: 500,
      reason: 'Variant stock updates'
    },
    product_images: {
      events: ['INSERT', 'DELETE'] as const,
      throttleMs: 0,
      reason: 'Live gallery updates'
    },
    categories: {
      events: ['UPDATE'] as const,
      throttleMs: 0,
      reason: 'Navigation updates'
    }
  },

  OPTIONAL_LOGISTICS: {
    delivery_tracking: {
      events: ['INSERT', 'UPDATE'] as const,
      throttleMs: 1000,
      reason: 'High-frequency location updates'
    }
  },

  ADMIN_AND_OPS: {
    vendor_profiles: {
      events: ['UPDATE'] as const,
      throttleMs: 0,
      reason: 'Vendor status changes'
    },
    vendor_applications: {
      events: ['UPDATE'] as const,
      throttleMs: 0,
      reason: 'Admin approval workflow'
    },
    rider_profiles: {
      events: ['UPDATE'] as const,
      throttleMs: 0,
      reason: 'Rider availability'
    },
    rider_applications: {
      events: ['UPDATE'] as const,
      throttleMs: 0,
      reason: 'Live review queue'
    }
  }
} as const

export type TableName = keyof (
  typeof realtimeConfig.HIGH_PRIORITY_CUSTOMER &
  typeof realtimeConfig.MEDIUM_PRIORITY_CATALOG &
  typeof realtimeConfig.OPTIONAL_LOGISTICS &
  typeof realtimeConfig.ADMIN_AND_OPS
)

export function getTableConfig(table: TableName) {
  return (
    realtimeConfig.HIGH_PRIORITY_CUSTOMER[table] ||
    realtimeConfig.MEDIUM_PRIORITY_CATALOG[table] ||
    realtimeConfig.OPTIONAL_LOGISTICS[table] ||
    realtimeConfig.ADMIN_AND_OPS[table]
  )
}