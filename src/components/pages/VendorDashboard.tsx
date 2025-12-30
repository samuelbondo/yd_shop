import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../lib/notifications';
import { Package, DollarSign, ShoppingCart, TrendingUp, Plus, Settings, Bell, BarChart3, Star, CreditCard, User } from 'lucide-react';
import ProductManagement from './ProductManagement';
import VendorOrderManagement from './VendorOrderManagement';
import VendorReviews from './VendorReviews';
import VendorProfile from './VendorProfile';
import VendorAnalytics from './VendorAnalytics';
import VendorPaymentSettings from './VendorPaymentSettings';
import VendorCommissionView from './VendorCommissionView';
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

  // Mock vendor stats - in production, fetch from database
  const vendorStats = {
    totalProducts: 12,
    totalOrders: 156,
    totalRevenue: 2450000,
    pendingOrders: 8,
    pendingApproval: 3, // Products pending admin approval
    monthlyGrowth: 15.5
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
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-100">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-gray-400 m-auto mt-1.5" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Vendor Dashboard</h1>
                <p className="text-gray-500">Welcome back, {user?.full_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-600 hover:text-blue-600"
              >
                <Bell className="w-6 h-6" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'products', label: 'Products', icon: Package },
            { id: 'orders', label: 'Orders', icon: ShoppingCart },
            { id: 'analytics', label: 'Analytics', icon: TrendingUp },
            { id: 'commission', label: 'Commission', icon: DollarSign },
            { id: 'payment-history', label: 'Earnings', icon: TrendingUp },
            { id: 'reviews', label: 'Reviews', icon: Star },
            { id: 'payments', label: 'Payments', icon: CreditCard },
            { id: 'profile', label: 'Profile', icon: User },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition ${
                activeTab === tab.id 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              <div className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <Package className="w-6 h-6 text-blue-600" />
                  </div>
                  <span className="text-green-600 text-sm font-medium">+12%</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{vendorStats.totalProducts}</p>
                <p className="text-gray-500 text-sm">Total Products</p>
              </div>
              <div className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="w-6 h-6 text-green-600" />
                  </div>
                  <span className="text-green-600 text-sm font-medium">+8%</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{vendorStats.totalOrders}</p>
                <p className="text-gray-500 text-sm">Total Orders</p>
              </div>
              <div className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-purple-600" />
                  </div>
                  <span className="text-green-600 text-sm font-medium">+{vendorStats.monthlyGrowth}%</span>
                </div>
                <p className="text-2xl font-bold text-gray-900">{formatPrice(vendorStats.totalRevenue)}</p>
                <p className="text-gray-500 text-sm">Total Revenue</p>
              </div>
              <div className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <TrendingUp className="w-6 h-6 text-orange-600" />
                  </div>
                  {vendorStats.pendingApproval > 0 && (
                    <span className="text-orange-600 text-sm font-medium">Pending</span>
                  )}
                </div>
                <p className="text-2xl font-bold text-gray-900">{vendorStats.pendingOrders}</p>
                <p className="text-gray-500 text-sm">Pending Orders</p>
              </div>
              
              {/* New Approval Status Card */}
              <div className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                    <Settings className="w-6 h-6 text-yellow-600" />
                  </div>
                  {vendorStats.pendingApproval > 0 && (
                    <span className="text-yellow-600 text-sm font-medium">Review</span>
                  )}
                </div>
                <p className="text-2xl font-bold text-gray-900">{vendorStats.pendingApproval}</p>
                <p className="text-gray-500 text-sm">Awaiting Approval</p>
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

            <div className="bg-white rounded-xl border p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <button 
                  onClick={() => setActiveTab('products')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <Package className="w-8 h-8 text-blue-600 mb-2" />
                  <h3 className="font-medium">Manage Products</h3>
                  <p className="text-sm text-gray-500">Add, edit, or remove products</p>
                </button>
                <button 
                  onClick={() => setActiveTab('orders')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <ShoppingCart className="w-8 h-8 text-green-600 mb-2" />
                  <h3 className="font-medium">View Orders</h3>
                  <p className="text-sm text-gray-500">Process and track orders</p>
                </button>
                <button 
                  onClick={() => setActiveTab('analytics')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <TrendingUp className="w-8 h-8 text-purple-600 mb-2" />
                  <h3 className="font-medium">Sales Analytics</h3>
                  <p className="text-sm text-gray-500">View performance insights</p>
                </button>
                <button 
                  onClick={() => setActiveTab('payments')}
                  className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                >
                  <CreditCard className="w-8 h-8 text-orange-600 mb-2" />
                  <h3 className="font-medium">Payment Settings</h3>
                  <p className="text-sm text-gray-500">Configure MoMo payments</p>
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

        {activeTab === 'commission' && (
          <VendorCommissionView />
        )}

        {activeTab === 'payment-history' && (
          <VendorPaymentHistory />
        )}

        {activeTab === 'analytics' && (
          <VendorAnalytics />
        )}

        {activeTab === 'reviews' && (
          <VendorReviews />
        )}

        {activeTab === 'payments' && (
          <VendorPaymentSettings />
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
