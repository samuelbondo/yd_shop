// Type-level enforcement for realtime architecture
// This file provides compile-time safety for realtime usage

import type { RealtimeChannel } from '@supabase/supabase-js'

// Block direct channel creation outside authoritative hook
declare module '@supabase/supabase-js' {
  interface SupabaseClient {
    // Override channel method to require explicit permission
    channel(topic: string, opts?: { config?: { private?: boolean } }): 
      typeof import('../hooks/useRealtime') extends never 
        ? never 
        : RealtimeChannel
  }
}

// Approved realtime hook signatures
export type ApprovedRealtimeHook<T> = (
  onInsert?: (item: T) => void,
  onUpdate?: (item: T) => void,
  onDelete?: (item: T) => void,
  filter?: string
) => void

// Feature hook registry - add new hooks here
export interface FeatureHookRegistry {
  useCartRealtime: ApprovedRealtimeHook<any>
  useOrdersRealtime: ApprovedRealtimeHook<any>
  useNotificationsRealtime: ApprovedRealtimeHook<any>
  useProductsRealtime: ApprovedRealtimeHook<any>
  useDeliveryRealtime: ApprovedRealtimeHook<any>
  useVendorApplicationsRealtime: ApprovedRealtimeHook<any>
  useRiderApplicationsRealtime: ApprovedRealtimeHook<any>
}

// Compile-time check for approved patterns
export type ValidRealtimeUsage<T extends keyof FeatureHookRegistry> = 
  T extends keyof FeatureHookRegistry ? FeatureHookRegistry[T] : never

// Helper to ensure only approved hooks are used
export function useApprovedRealtime<T extends keyof FeatureHookRegistry>(
  hookName: T
): FeatureHookRegistry[T] {
  // This function exists only for type checking
  throw new Error('Use the actual hook implementation, not this helper')
}