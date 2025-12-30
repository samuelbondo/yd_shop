type Role = 'user' | 'vendor' | 'admin' | 'rider'

const ROLE_PERMISSIONS: Record<Role, string[]> = {
  user: [
    'cart_items',
    'carts',
    'orders',
    'order_items',
    'order_status_history',
    'notifications',
    'wishlists',
    'products',
    'product_variants',
    'product_images',
    'categories',
    'delivery_tracking'
  ],
  vendor: [
    'vendor_profiles',
    'vendor_applications',
    'orders',
    'order_items',
    'products',
    'product_variants',
    'product_images'
  ],
  rider: [
    'rider_profiles',
    'rider_applications',
    'delivery_tracking',
    'orders'
  ],
  admin: [
    '*' // admins can see everything
  ]
}

export function canSubscribe(role: Role, table: string): boolean {
  const permissions = ROLE_PERMISSIONS[role]
  if (!permissions) {
    return false
  }
  
  return permissions.includes('*') || permissions.includes(table)
}