import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { NotificationService, NotificationMetrics as MetricsType, NotificationLog } from '../../lib/notificationService';
import { errorHandler } from '../../lib/errorHandler';
import { BarChart3, TrendingUp, AlertTriangle, CheckCircle, RefreshCw, Calendar, Download } from 'lucide-react';
export default function NotificationMetrics() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<MetricsType | null>(null);
  const [recentLogs, setRecentLogs] = useState<NotificationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'today' | '7days' | '30days'>('today');
  useEffect(() => {
    if (user?.role === 'admin') {
      fetchMetrics();
      fetchRecentLogs();
    }
  }, [user, timeFilter]);
  const fetchMetrics = async () => {
    setLoading(true);
    try {
      const filters = getDateFilters(timeFilter);
      const data = await NotificationService.getNotificationMetrics(filters);
      setMetrics(data);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchMetrics');
    } finally {
      setLoading(false);
    }
  };
  const fetchRecentLogs = async () => {
    try {
      const logs = await NotificationService.getRecentNotificationLogs(20);
      setRecentLogs(logs);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchRecentLogs');
    }
  };
  const refreshData = async () => {
    setRefreshing(true);
    await Promise.all([fetchMetrics(), fetchRecentLogs()]);
    setRefreshing(false);
  };
  const getDateFilters = (filter: string) => {
    const now = new Date();
    const filters: { start_date?: string; end_date?: string } = {};
    switch (filter) {
      case 'today':
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        filters.start_date = today.toISOString();
        break;
      case '7days':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filters.start_date = weekAgo.toISOString();
        break;
      case '30days':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filters.start_date = monthAgo.toISOString();
        break;
    }
    return filters;
  };
  const exportMetrics = () => {
    if (!metrics) return;
    const csvContent = [
      ['Metric', 'Value'],
      ['Total Sent', metrics.total_sent],
      ['Total Failed', metrics.total_failed],
      ['Retry Success Rate', `${(metrics.retry_success_rate * 100).toFixed(1)}%`],
      ['Today Sent', metrics.today_sent],
      ['Today Failed', metrics.today_failed],
      ['Last 7 Days Sent', metrics.last_7_days_sent],
      ['Last 7 Days Failed', metrics.last_7_days_failed],
      ['Last 30 Days Sent', metrics.last_30_days_sent],
      ['Last 30 Days Failed', metrics.last_30_days_failed]
    ].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `notification-metrics-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  if (user?.role !== 'admin') {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">You need admin privileges to access this page.</p>
        </div>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-lg">Loading notification metrics...</div>
      </div>
    );
  }
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Notification Metrics</h1>
          <p className="text-gray-500">Monitor order notification performance</p>
        </div>
        <div className="flex gap-2">
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value as any)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="today">Today</option>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
          </select>
          <button
            onClick={refreshData}
            disabled={refreshing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={exportMetrics}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>
      {/* Metrics Cards */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          <div className="bg-gradient-to-br from-white to-green-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-green-100/50 shadow-lg shadow-green-900/5">
            <div className="flex items-center justify-between mb-2 sm:mb-4">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                <CheckCircle className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
            </div>
            <p className="text-lg sm:text-2xl font-bold text-gray-900">{metrics.total_sent.toLocaleString()}</p>
            <p className="text-gray-600 text-xs sm:text-sm font-medium">Total Sent</p>
          </div>
          <div className="bg-gradient-to-br from-white to-red-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-red-100/50 shadow-lg shadow-red-900/5">
            <div className="flex items-center justify-between mb-2 sm:mb-4">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
                <AlertTriangle className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
            </div>
            <p className="text-lg sm:text-2xl font-bold text-gray-900">{metrics.total_failed.toLocaleString()}</p>
            <p className="text-gray-600 text-xs sm:text-sm font-medium">Total Failed</p>
          </div>
          <div className="bg-gradient-to-br from-white to-blue-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-blue-100/50 shadow-lg shadow-blue-900/5">
            <div className="flex items-center justify-between mb-2 sm:mb-4">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                <TrendingUp className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
            </div>
            <p className="text-lg sm:text-2xl font-bold text-gray-900">{(metrics.retry_success_rate * 100).toFixed(1)}%</p>
            <p className="text-gray-600 text-xs sm:text-sm font-medium">Retry Success Rate</p>
          </div>
          <div className="bg-gradient-to-br from-white to-purple-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-purple-100/50 shadow-lg shadow-purple-900/5">
            <div className="flex items-center justify-between mb-2 sm:mb-4">
              <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <BarChart3 className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
              </div>
            </div>
            <p className="text-lg sm:text-2xl font-bold text-gray-900">{metrics.total_retry_success.toLocaleString()}</p>
            <p className="text-gray-600 text-xs sm:text-sm font-medium">Retry Successes</p>
          </div>
        </div>
      )}
      {/* Time-based Metrics */}
      {metrics && (
        <div className="bg-white rounded-xl border p-6 mb-8">
          <h2 className="text-lg font-semibold mb-4">Time-based Performance</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <h3 className="font-medium text-gray-900 mb-2">Today</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Sent:</span>
                  <span className="font-semibold text-green-600">{metrics.today_sent}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Failed:</span>
                  <span className="font-semibold text-red-600">{metrics.today_failed}</span>
                </div>
              </div>
            </div>
            <div className="text-center">
              <h3 className="font-medium text-gray-900 mb-2">Last 7 Days</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Sent:</span>
                  <span className="font-semibold text-green-600">{metrics.last_7_days_sent}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Failed:</span>
                  <span className="font-semibold text-red-600">{metrics.last_7_days_failed}</span>
                </div>
              </div>
            </div>
            <div className="text-center">
              <h3 className="font-medium text-gray-900 mb-2">Last 30 Days</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Sent:</span>
                  <span className="font-semibold text-green-600">{metrics.last_30_days_sent}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Failed:</span>
                  <span className="font-semibold text-red-600">{metrics.last_30_days_failed}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Recent Notification Logs */}
      <div className="bg-white rounded-xl border p-6">
        <h2 className="text-lg font-semibold mb-4">Recent Notification Logs</h2>
        {recentLogs.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No notification logs found</p>
        ) : (
          <div className="space-y-3">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  {log.status === 'success' ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : log.status === 'failed' ? (
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  ) : (
                    <RefreshCw className="w-5 h-5 text-blue-600" />
                  )}
                  <div>
                    <p className="font-medium">
                      Order {(log as any).orders?.order_number || log.order_id.slice(-8)}
                    </p>
                    <p className="text-sm text-gray-600">
                      Attempt #{log.attempt_number} • {new Date(log.created_at).toLocaleString()}
                    </p>
                    {log.error_message && (
                      <p className="text-sm text-red-600 mt-1">
                        {String(log.error_message || '').replace(/[<>&"']/g, '').substring(0, 200)}
                      </p>
                    )}
                  </div>
                </div>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                  log.status === 'success' ? 'bg-green-100 text-green-800' :
                  log.status === 'failed' ? 'bg-red-100 text-red-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {log.status.replace('_', ' ').toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
