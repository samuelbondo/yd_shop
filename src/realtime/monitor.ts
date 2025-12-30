import React from 'react'
import { supabase } from '@/lib/supabase'
import { REALTIME_SUBSCRIPTION_MAP } from './subscriptionMap'

interface RealtimeMetrics {
  connectionStatus: 'connected' | 'disconnected' | 'connecting' | 'error'
  activeSubscriptions: number
  lastHeartbeat: Date | null
  errorCount: number
  reconnectAttempts: number
}

class RealtimeMonitor {
  private metrics: RealtimeMetrics = {
    connectionStatus: 'disconnected',
    activeSubscriptions: 0,
    lastHeartbeat: null,
    errorCount: 0,
    reconnectAttempts: 0
  }

  private listeners: Array<(metrics: RealtimeMetrics) => void> = []
  private heartbeatInterval: NodeJS.Timeout | null = null

  constructor() {
    this.startMonitoring()
  }

  private startMonitoring() {
    // Simple connection status tracking
    this.updateMetrics({ connectionStatus: 'connected', lastHeartbeat: new Date() })
    this.startHeartbeat()
  }

  private startHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
    }

    this.heartbeatInterval = setInterval(() => {
      this.updateMetrics({ lastHeartbeat: new Date() })
    }, 30000)
  }

  private updateMetrics(updates: Partial<RealtimeMetrics>) {
    this.metrics = { ...this.metrics, ...updates }
    this.notifyListeners()
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.metrics))
  }

  private resetReconnectAttempts() {
    this.updateMetrics({ reconnectAttempts: 0, errorCount: 0 })
  }

  getMetrics(): RealtimeMetrics {
    return { ...this.metrics }
  }

  onMetricsChange(listener: (metrics: RealtimeMetrics) => void) {
    this.listeners.push(listener)
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener)
    }
  }

  incrementSubscriptionCount() {
    this.updateMetrics({ 
      activeSubscriptions: this.metrics.activeSubscriptions + 1 
    })
  }

  decrementSubscriptionCount() {
    this.updateMetrics({ 
      activeSubscriptions: Math.max(0, this.metrics.activeSubscriptions - 1) 
    })
  }

  isHealthy(): boolean {
    const { connectionStatus, errorCount } = this.metrics
    return connectionStatus === 'connected' && errorCount < 5
  }

  getDiagnostics() {
    const configuredTables = Object.values(REALTIME_SUBSCRIPTION_MAP)
      .flatMap(category => Object.keys(category))
    
    return {
      ...this.metrics,
      configuredTables: configuredTables.length,
      isHealthy: this.isHealthy(),
      uptime: this.metrics.lastHeartbeat 
        ? Date.now() - this.metrics.lastHeartbeat.getTime() 
        : 0
    }
  }

  async reconnect() {
    this.updateMetrics({ 
      connectionStatus: 'connecting',
      reconnectAttempts: this.metrics.reconnectAttempts + 1 
    })
    
    // Simple reconnection simulation
    setTimeout(() => {
      this.updateMetrics({ connectionStatus: 'connected' })
    }, 1000)
  }

  destroy() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
    }
    this.listeners = []
  }
}

export const realtimeMonitor = new RealtimeMonitor()

export function useRealtimeMonitor() {
  const [metrics, setMetrics] = React.useState<RealtimeMetrics>(
    realtimeMonitor.getMetrics()
  )

  React.useEffect(() => {
    const unsubscribe = realtimeMonitor.onMetricsChange(setMetrics)
    return unsubscribe
  }, [])

  return {
    metrics,
    isHealthy: realtimeMonitor.isHealthy(),
    diagnostics: realtimeMonitor.getDiagnostics(),
    reconnect: realtimeMonitor.reconnect.bind(realtimeMonitor)
  }
}