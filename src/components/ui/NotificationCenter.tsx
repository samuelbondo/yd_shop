import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { notificationService } from '../../lib/notifications';
import { errorHandler } from '../../lib/errorHandler';
import { useNotificationsRealtime } from '../../realtime/hooks';
import { Bell, X, Check, AlertCircle, Package, DollarSign, Truck, Settings, Gift, Eye, MarkAsRead } from 'lucide-react';

interface Notification {
  id: string;
  type: 'order' | 'payment' | 'delivery' | 'system' | 'promotion';
  title: string;
  message: string;
  data?: Record<string, any>;
  is_read: boolean;
  created_at: string;
}

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function NotificationCenter({ isOpen, onClose }: NotificationCenterProps) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (isOpen && user?.id) {
      fetchNotifications();
    }
  }, [isOpen, user?.id]);

  // Add realtime subscription for notifications with server-side filtering
  useNotificationsRealtime<Notification>(
    // onInsert
    (notification) => {
      setNotifications(prev => [notification, ...prev])
      setUnreadCount(prev => prev + 1)
      
      // Browser notification with sanitized content
      if (Notification.permission === 'granted') {
        const sanitizedTitle = String(notification.title || '').replace(/[\r\n]/g, ' ').slice(0, 100)
        const sanitizedMessage = String(notification.message || '').replace(/[\r\n]/g, ' ').slice(0, 200)
        
        new Notification(sanitizedTitle, {
          body: sanitizedMessage,
          icon: '/favicon.ico'
        })
      }
    },
    // onUpdate
    (notification) => {
      setNotifications(prev => prev.map(n => n.id === notification.id ? notification : n))
      
      if (notification.is_read) {
        setUnreadCount(prev => Math.max(0, prev - 1))
      }
    },
    // filter - subscribe only to user's notifications
    user?.id ? `user_id=eq.${user.id}` : undefined
  );

  const fetchNotifications = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      
      setNotifications(data || []);
      
      const unread = await notificationService.getUnreadCount(user.id);
      setUnreadCount(unread);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchNotifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      await errorHandler.handleApiError(error, 'markAsRead');
    }
  };

  const markAllAsRead = async () => {
    if (!user?.id) return;
    
    try {
      await notificationService.markAllAsRead(user.id);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (error) {
      await errorHandler.handleApiError(error, 'markAllAsRead');
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order': return <Package className="w-5 h-5 text-blue-600" />;
      case 'payment': return <DollarSign className="w-5 h-5 text-green-600" />;
      case 'delivery': return <Truck className="w-5 h-5 text-orange-600" />;
      case 'system': return <Settings className="w-5 h-5 text-gray-600" />;
      case 'promotion': return <Gift className="w-5 h-5 text-purple-600" />;
      default: return <Bell className="w-5 h-5 text-gray-600" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'order': return 'bg-blue-50 border-blue-200';
      case 'payment': return 'bg-green-50 border-green-200';
      case 'delivery': return 'bg-orange-50 border-orange-200';
      case 'system': return 'bg-gray-50 border-gray-200';
      case 'promotion': return 'bg-purple-50 border-purple-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notification.is_read;
    return notification.type === filter;
  });

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    
    // Handle navigation based on notification type and data
    if (notification.data?.orderId) {
      // Navigate to order details
      onClose();
      // onNavigate('orders'); // This would be passed as prop
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-start justify-center pt-16 z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-blue-50 to-purple-50">
          <div className="flex items-center gap-3">
            <Bell className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">Notifications</h2>
              <p className="text-sm text-gray-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-1"
              >
                <Check className="w-4 h-4" />
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 p-4 border-b bg-gray-50 overflow-x-auto">
          {[
            { id: 'all', label: 'All', count: notifications.length },
            { id: 'unread', label: 'Unread', count: unreadCount },
            { id: 'order', label: 'Orders', count: notifications.filter(n => n.type === 'order').length },
            { id: 'payment', label: 'Payments', count: notifications.filter(n => n.type === 'payment').length },
            { id: 'delivery', label: 'Delivery', count: notifications.filter(n => n.type === 'delivery').length },
            { id: 'system', label: 'System', count: notifications.filter(n => n.type === 'system').length },
          ].map((filterOption) => (
            <button
              key={filterOption.id}
              onClick={() => setFilter(filterOption.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition ${
                filter === filterOption.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-blue-50'
              }`}
            >
              {filterOption.label}
              {filterOption.count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-xs ${
                  filter === filterOption.id
                    ? 'bg-white/20'
                    : 'bg-gray-100 text-gray-600'
                }`}>
                  {filterOption.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        <div className="overflow-y-auto max-h-96">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredNotifications.length > 0 ? (
            <div className="divide-y">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition ${
                    !notification.is_read ? 'bg-blue-50/50' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${getNotificationColor(notification.type)}`}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className={`font-medium ${
                            !notification.is_read ? 'text-gray-900' : 'text-gray-700'
                          }`}>
                            {notification.title}
                          </h3>
                          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                            {notification.message}
                          </p>
                          <p className="text-xs text-gray-500 mt-2">
                            {new Date(notification.created_at).toLocaleString()}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-2 ml-2">
                          {!notification.is_read && (
                            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              markAsRead(notification.id);
                            }}
                            className="p-1 hover:bg-gray-200 rounded transition opacity-0 group-hover:opacity-100"
                          >
                            <Eye className="w-4 h-4 text-gray-500" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Bell className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notifications</h3>
              <p className="text-gray-500">
                {filter === 'all' 
                  ? "You're all caught up! No notifications to show."
                  : `No ${filter} notifications found.`
                }
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              Showing {filteredNotifications.length} of {notifications.length} notifications
            </span>
            <button
              onClick={() => {
                // Request notification permission if not granted
                if (Notification.permission === 'default') {
                  Notification.requestPermission();
                }
              }}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              Enable browser notifications
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Notification Bell Component for Header
export function NotificationBell({ onClick }: { onClick: () => void }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user?.id) {
      fetchUnreadCount();
      subscribeToUpdates();
    }
  }, [user?.id]);

  const fetchUnreadCount = async () => {
    if (!user?.id) return;
    
    try {
      const count = await notificationService.getUnreadCount(user.id);
      setUnreadCount(count);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchUnreadCount');
    }
  };

  const subscribeToUpdates = () => {
    if (!user?.id) return;
    
    notificationService.subscribeToNotifications(user.id, () => {
      fetchUnreadCount();
    });
  };

  return (
    <button
      onClick={onClick}
      className="relative p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
    >
      <Bell className="w-6 h-6" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}