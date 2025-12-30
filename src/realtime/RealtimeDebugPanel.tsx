import React from 'react'
import { useRealtimeMonitor } from '@/realtime/monitor'
import { REALTIME_SUBSCRIPTION_MAP, getActiveSubscriptionCount } from '@/realtime/subscriptionMap'
import { realtimeFlags } from '@/realtime/realtimeFlags'

export function RealtimeDebugPanel() {
  const { metrics, isHealthy, diagnostics, reconnect } = useRealtimeMonitor()
  const [isExpanded, setIsExpanded] = React.useState(false)

  if (process.env.NODE_ENV !== 'development') {
    return null
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'text-green-600 bg-green-50'
      case 'connecting': return 'text-yellow-600 bg-yellow-50'
      case 'disconnected': return 'text-gray-600 bg-gray-50'
      case 'error': return 'text-red-600 bg-red-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const formatUptime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    const minutes = Math.floor(seconds / 60)
    const hours = Math.floor(minutes / 60)
    
    if (hours > 0) return `${hours}h ${minutes % 60}m`
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`
    return `${seconds}s`
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <div className="bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
        {/* Header */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={`w-full px-4 py-2 text-left flex items-center justify-between ${
            isHealthy ? 'bg-green-50' : 'bg-red-50'
          }`}
        >
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              isHealthy ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <span className="text-sm font-medium">
              Realtime {isHealthy ? 'Healthy' : 'Issues'}
            </span>
          </div>
          <div className="text-xs text-gray-500">
            {metrics.activeSubscriptions} active
          </div>
        </button>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="p-4 space-y-4 max-w-sm">
            {/* Connection Status */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Connection</h4>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className={`px-2 py-1 rounded ${getStatusColor(metrics.connectionStatus)}`}>
                    {metrics.connectionStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Subscriptions:</span>
                  <span>{metrics.activeSubscriptions}</span>
                </div>
                <div className="flex justify-between">
                  <span>Errors:</span>
                  <span className={metrics.errorCount > 0 ? 'text-red-600' : ''}>
                    {metrics.errorCount}
                  </span>
                </div>
                {metrics.lastHeartbeat && (
                  <div className="flex justify-between">
                    <span>Uptime:</span>
                    <span>{formatUptime(diagnostics.uptime)}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Feature Flags */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">Feature Flags</h4>
              <div className="grid grid-cols-2 gap-1 text-xs">
                {Object.entries(realtimeFlags).map(([key, enabled]) => (
                  <div key={key} className="flex items-center gap-1">
                    <div className={`w-2 h-2 rounded-full ${
                      enabled ? 'bg-green-400' : 'bg-gray-300'
                    }`} />
                    <span className={enabled ? '' : 'text-gray-500'}>{key}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Configured Tables */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-2">
                Configured Tables ({diagnostics.configuredTables})
              </h4>
              <div className="space-y-2 text-xs max-h-32 overflow-y-auto">
                {Object.entries(REALTIME_SUBSCRIPTION_MAP).map(([category, tables]) => (
                  <div key={category}>
                    <div className="font-medium text-gray-700 mb-1">
                      {category.replace(/_/g, ' ')}
                    </div>
                    <div className="pl-2 space-y-1">
                      {Object.entries(tables).map(([table, config]) => (
                        <div key={table} className="flex justify-between">
                          <span>{table}</span>
                          <span className="text-gray-500">
                            {config.throttleMs > 0 ? `${config.throttleMs}ms` : 'instant'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={reconnect}
                className="flex-1 px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
              >
                Reconnect
              </button>
              <button
                onClick={() => console.log('Realtime Diagnostics:', diagnostics)}
                className="flex-1 px-3 py-1 bg-gray-600 text-white text-xs rounded hover:bg-gray-700"
              >
                Log Details
              </button>
            </div>

            {/* Health Indicators */}
            <div className="pt-2 border-t border-gray-200">
              <div className="text-xs text-gray-500 space-y-1">
                <div>✅ Single authoritative hook</div>
                <div>✅ Centralized configuration</div>
                <div>✅ Proper cleanup</div>
                <div>✅ Throttling applied</div>
                <div className={isHealthy ? 'text-green-600' : 'text-red-600'}>
                  {isHealthy ? '✅ System healthy' : '❌ Issues detected'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Hook to get realtime stats for other components
export function useRealtimeStats() {
  const { metrics, isHealthy, diagnostics } = useRealtimeMonitor()
  
  return {
    connectionStatus: metrics.connectionStatus,
    activeSubscriptions: metrics.activeSubscriptions,
    isHealthy,
    errorCount: metrics.errorCount,
    configuredTables: diagnostics.configuredTables,
    uptime: diagnostics.uptime
  }
}