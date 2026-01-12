import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../lib/notifications';
import { VendorStatsService } from '../../lib/vendorStatsService';
import { useSessionHealth } from '../../hooks/useSessionHealth';
import { useSmartRefresh } from '../../hooks/useSmartRefresh';
import { Package, DollarSign, ShoppingCart, TrendingUp, Settings, Bell, BarChart3, User } from 'lucide-react';
import ProductManagement from './ProductManagement';
import VendorOrderManagement from './VendorOrderManagement';
import VendorProfile from './VendorProfile';
import VendorPaymentHistory from './VendorPaymentHistory';
interface VendorDashboardProps {
  onNavigate: (page: string) => void;
}
export default function VendorDashboard({ onNavigate }: VendorDashboardProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [vendorStats, setVendorStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    pendingApproval: 0,
    monthlyGrowth: 0
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Silent session health monitoring
  useSessionHealth(() => {
    // Silently refresh data when session becomes stale
    if (user?.id) {
      fetchVendorStats();
      fetchNotifications();
    }
  });

  // Smart background refresh
  useSmartRefresh('vendor-dashboard', () => {
    if (user?.id) {
      fetchVendorStats();
      fetchNotifications();
    }
  });
  // Show loading while auth is loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  useEffect(() => {
    if (user?.id) {
      fetchNotifications();
      fetchVendorStats();
      notificationService.subscribeToNotifications(user.id, (notification) => {
        setNotifications(prev => [notification.new, ...prev.slice(0, 9)]);
        setUnreadCount(prev => prev + 1);
      });
    }
    return () => {
      if (user?.id) {
        notificationService.unsubscribeFromNotifications(user.id);
      }
    };
  }, [user]);
  const fetchNotifications = async () => {
    if (!user?.id) return;
    const count = await notificationService.getUnreadCount(user.id);
    setUnreadCount(count);
  };

  const fetchVendorStats = async () => {
    if (!user?.id) return;
    setStatsLoading(true);
    try {
      const stats = await VendorStatsService.getVendorStats(user.id);
      setVendorStats(stats);
    } catch (error) {
      console.error('Error fetching vendor stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - Mobile Optimized */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
              <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-full overflow-hidden bg-gray-100 flex-shrink-0">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 sm:w-6 sm:h-6 text-gray-400 m-auto mt-1 sm:mt-1.5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg sm:text-2xl font-bold text-gray-900 truncate">Vendor Dashboard</h1>
                <p className="text-xs sm:text-base text-gray-500 truncate">Welcome, {user?.full_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-600 hover:text-blue-600 touch-manipulation"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
        {/* Streamlined Essential Tabs Only */}
        <div className="flex gap-2 sm:gap-4 mb-6 sm:mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'orders', label: 'Orders', icon: ShoppingCart },
            { id: 'earnings', label: 'Earnings', icon: DollarSign },
            { id: 'profile', label: 'Profile', icon: User },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 rounded-lg font-medium whitespace-nowrap transition touch-manipulation text-sm sm:text-base ${
                activeTab === tab.id 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              <tab.icon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
        {activeTab === 'overview' && (
          <>
            {/* Essential Stats Only */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
              <div className="bg-white rounded-xl p-3 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Package className="w-4 h-4 sm:w-6 sm:h-6 text-blue-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">
                  {statsLoading ? '...' : vendorStats.totalProducts}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">Products</p>
              </div>
              <div className="bg-white rounded-xl p-3 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="w-4 h-4 sm:w-6 sm:h-6 text-green-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">
                  {statsLoading ? '...' : vendorStats.totalOrders}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">Orders</p>
              </div>
              <div className="bg-white rounded-xl p-3 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-4 h-4 sm:w-6 sm:h-6 text-purple-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">
                  {statsLoading ? '...' : formatPrice(vendorStats.totalRevenue)}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">Revenue</p>
              </div>
              <div className="bg-white rounded-xl p-3 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" />
                  </div>
                  {vendorStats.pendingOrders > 0 && (
                    <span className="text-orange-600 text-xs sm:text-sm font-medium">New</span>
                  )}
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">
                  {statsLoading ? '...' : vendorStats.pendingOrders}
                </p>
                <p className="text-gray-500 text-xs sm:text-sm">Pending</p>
              </div>
            </div>
            {vendorStats.pendingApproval > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
                <div className="flex items-center gap-3">
                  <Settings className="w-6 h-6 text-yellow-600" />
                  <div>
                    <h3 className="font-semibold text-yellow-800">Products Awaiting Approval</h3>
                    <p className="text-yellow-700 text-sm">
                      You have {vendorStats.pendingApproval} products waiting for admin approval.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {/* Simple Quick Actions */}
            <div className="bg-white rounded-xl border p-4 sm:p-6">
              <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-3 sm:mb-4">Quick Actions</h2>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                <button 
                  onClick={() => setActiveTab('products')}
                  className="p-3 sm:p-4 border rounded-lg hover:bg-gray-50 text-left touch-manipulation"
                >
                  <Package className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600 mb-2" />
                  <h3 className="font-medium text-sm sm:text-base">Manage Products</h3>
                </button>
                <button 
                  onClick={() => setActiveTab('orders')}
                  className="p-3 sm:p-4 border rounded-lg hover:bg-gray-50 text-left touch-manipulation"
                >
                  <ShoppingCart className="w-6 h-6 sm:w-8 sm:h-8 text-green-600 mb-2" />
                  <h3 className="font-medium text-sm sm:text-base">View Orders</h3>
                </button>
              </div>
            </div>
          </>
        )}
        {activeTab === 'products' && (
          <ProductManagement onNavigate={onNavigate} />
        )}
        {activeTab === 'orders' && (
          <VendorOrderManagement onNavigate={onNavigate} />
        )}
        {activeTab === 'earnings' && (
          <VendorPaymentHistory />
        )}
        {activeTab === 'profile' && (
          <VendorProfile />
        )}
      </div>
      {/* Notifications Panel */}
      {showNotifications && (
        <NotificationPanel 
          notifications={notifications}
          onClose={() => setShowNotifications(false)}
          onMarkAllRead={() => {
            if (user?.id) {
              notificationService.markAllAsRead(user.id);
              setUnreadCount(0);
            }
          }}
        />
      )}
    </div>
  );
}
function NotificationPanel({ notifications, onClose, onMarkAllRead }: any) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Notifications</h2>
          <div className="flex gap-2">
            <button
              onClick={onMarkAllRead}
              className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              Mark All Read
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>
        {notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notification: any) => (
              <div key={notification.id} className={`p-3 rounded-lg border ${
                notification.is_read ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'
              }`}>
                <h4 className="font-medium text-sm">{notification.title}</h4>
                <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(notification.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No notifications</p>
        )}
      </div>
    </div>
  );
}
