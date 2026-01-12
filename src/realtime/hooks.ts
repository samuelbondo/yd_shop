import { useRealtime } from '@/hooks/useRealtime'
import { realtimeFlags } from './realtimeFlags'
// Cart Realtime Hook - wraps authoritative useRealtime
export function useCartRealtime<T>(
  onInsert?: (item: T) => void,
  onUpdate?: (item: T) => void,
  onDelete?: (item: T) => void,
  filter?: string,
  enabled?: boolean
) {
  useRealtime<T>({
    table: 'cart_items',
    enabled: enabled !== undefined ? enabled && realtimeFlags.cart : realtimeFlags.cart,
    onInsert,
    onUpdate,
    onDelete,
    filter
  })
}
// Cart State Hook
export function useCartsRealtime<T>(
  onUpdate?: (cart: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'carts',
    enabled: realtimeFlags.cart,
    onUpdate,
    filter
  })
}
// Orders Hook
export function useOrdersRealtime<T>(
  onInsert?: (order: T) => void,
  onUpdate?: (order: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'orders',
    enabled: realtimeFlags.orders,
    onInsert,
    onUpdate,
    filter
  })
}
// Order Items Hook
export function useOrderItemsRealtime<T>(
  onInsert?: (item: T) => void,
  onUpdate?: (item: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'order_items',
    enabled: realtimeFlags.orders,
    onInsert,
    onUpdate,
    filter
  })
}
// Order Status History Hook
export function useOrderStatusRealtime<T>(
  onInsert?: (status: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'order_status_history',
    enabled: realtimeFlags.orders,
    onInsert,
    filter
  })
}
// Notifications Hook
export function useNotificationsRealtime<T>(
  onInsert?: (notification: T) => void,
  onUpdate?: (notification: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'notifications',
    enabled: realtimeFlags.notifications,
    onInsert,
    onUpdate,
    filter
  })
}
// Wishlists Hook
export function useWishlistsRealtime<T>(
  onInsert?: (item: T) => void,
  onDelete?: (item: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'wishlists',
    enabled: realtimeFlags.wishlist,
    onInsert,
    onDelete,
    filter
  })
}
// Products Hook (throttled)
export function useProductsRealtime<T>(
  onUpdate?: (product: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'products',
    enabled: realtimeFlags.catalog,
    onUpdate,
    filter
  })
}
// Product Variants Hook (throttled)
export function useProductVariantsRealtime<T>(
  onUpdate?: (variant: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'product_variants',
    enabled: realtimeFlags.catalog,
    onUpdate,
    filter
  })
}
// Product Images Hook
export function useProductImagesRealtime<T>(
  onInsert?: (image: T) => void,
  onDelete?: (image: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'product_images',
    enabled: realtimeFlags.catalog,
    onInsert,
    onDelete,
    filter
  })
}
// Categories Hook
export function useCategoriesRealtime<T>(
  onUpdate?: (category: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'categories',
    enabled: realtimeFlags.catalog,
    onUpdate,
    filter
  })
}
// Delivery Tracking Hook (heavily throttled)
export function useDeliveryRealtime<T>(
  onInsert?: (tracking: T) => void,
  onUpdate?: (tracking: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'delivery_tracking',
    enabled: realtimeFlags.logistics,
    onInsert,
    onUpdate,
    filter
  })
}
// Vendor Profiles Hook
export function useVendorProfilesRealtime<T>(
  onUpdate?: (profile: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'vendor_profiles',
    enabled: realtimeFlags.vendor,
    onUpdate,
    filter
  })
}
// Vendor Applications Hook
export function useVendorApplicationsRealtime<T>(
  onUpdate?: (application: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'vendor_applications',
    enabled: realtimeFlags.vendor,
    onUpdate,
    filter
  })
}
// Rider Profiles Hook
export function useRiderProfilesRealtime<T>(
  onUpdate?: (profile: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'rider_profiles',
    enabled: realtimeFlags.rider,
    onUpdate,
    filter
  })
}
// Rider Applications Hook
export function useRiderApplicationsRealtime<T>(
  onUpdate?: (application: T) => void,
  filter?: string
) {
  useRealtime<T>({
    table: 'rider_applications',
    enabled: realtimeFlags.rider,
    onUpdate,
    filter
  })
}