import { useEffect, useRef, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useRealtimeEnabled } from '@/realtime/RealtimeProvider'
import { getTableConfig, type TableName } from '@/realtime/config'
import { useThrottledCallback } from '@/realtime/throttle'
import type { RealtimeChannel } from '@supabase/supabase-js'

type RealtimeConfig<T> = {
  table: TableName
  schema?: string
  onInsert?: (row: T) => void
  onUpdate?: (row: T) => void
  onDelete?: (row: T) => void
  filter?: string
  enabled?: boolean
}

export function useRealtime<T>({
  table,
  schema = 'public',
  onInsert,
  onUpdate,
  onDelete,
  filter,
  enabled = true
}: RealtimeConfig<T>) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const globalEnabled = useRealtimeEnabled()
  
  // Get table configuration
  const tableConfig = getTableConfig(table)
  const { events, throttleMs } = tableConfig

  // Apply throttling if configured
  const throttledOnInsert = useThrottledCallback(
    onInsert || (() => {}), 
    throttleMs
  )
  const throttledOnUpdate = useThrottledCallback(
    onUpdate || (() => {}), 
    throttleMs
  )
  const throttledOnDelete = useThrottledCallback(
    onDelete || (() => {}), 
    throttleMs
  )

  // Stabilize callbacks
  const stableOnInsert = useCallback(
    throttleMs > 0 ? throttledOnInsert : (onInsert || (() => {})), 
    [throttleMs, throttledOnInsert, onInsert]
  )
  const stableOnUpdate = useCallback(
    throttleMs > 0 ? throttledOnUpdate : (onUpdate || (() => {})), 
    [throttleMs, throttledOnUpdate, onUpdate]
  )
  const stableOnDelete = useCallback(
    throttleMs > 0 ? throttledOnDelete : (onDelete || (() => {})), 
    [throttleMs, throttledOnDelete, onDelete]
  )

  useEffect(() => {
    if (!enabled || !globalEnabled) return

    const sanitizedTable = String(table).replace(/[\r\n]/g, '')
    const channelName = `realtime:${sanitizedTable}${filter ? `:${filter}` : ''}`
    const channel = supabase.channel(channelName)

    // Subscribe only to configured events
    events.forEach(event => {
      channel.on(
        'postgres_changes',
        { event, schema, table: sanitizedTable, filter },
        payload => {
          try {
            if (event === 'INSERT' && onInsert) {
              stableOnInsert(payload.new as T)
            }
            if (event === 'UPDATE' && onUpdate) {
              stableOnUpdate(payload.new as T)
            }
            if (event === 'DELETE' && onDelete) {
              stableOnDelete(payload.old as T)
            }
          } catch (error) {
            console.error('Realtime handler error')
          }
        }
      )
    })

    channel.subscribe()
    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [table, schema, filter, enabled, globalEnabled, stableOnInsert, stableOnUpdate, stableOnDelete])
}