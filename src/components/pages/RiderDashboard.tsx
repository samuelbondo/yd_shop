import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../lib/notifications';
import { Package, DollarSign, Truck, MapPin, ToggleLeft, ToggleRight, BarChart3, Settings, Bell, User } from 'lucide-react';
import DeliveryManagement from './DeliveryManagement';
import RiderProfile from './RiderProfile';
import RiderPaymentHistory from './RiderPaymentHistory';

interface RiderDashboardProps {
  onNavigate: (page: string) => void;
}

export default function RiderDashboard({ onNavigate }: RiderDashboardProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [isAvailable, setIsAvailable] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const [riderStats, setRiderStats] = useState({
    todayDeliveries: 0,
    totalDeliveries: 0,
    todayEarnings: 0,
    totalEarnings: 0,
    rating: 0
  });
  const [loading, setLoading] = useState(true);

  // Show loading while auth is loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (user?.id) {
      fetchRiderStats();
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

  const fetchRiderStats = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      // Get rider profile
      const { data: riderProfile } = await supabase
        .from('rider_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!riderProfile) {
        setLoading(false);
        return;
      }

      // Get today's date range
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

      // Fetch delivery stats
      const [todayDeliveries, totalDeliveries] = await Promise.all([
        supabase
          .from('orders')
          .select('id, total, delivery_fee')
          .eq('rider_id', riderProfile.id)
          .eq('status', 'delivered')
          .gte('updated_at', startOfDay.toISOString())
          .lt('updated_at', endOfDay.toISOString()),
        supabase
          .from('orders')
          .select('id, total, delivery_fee')
          .eq('rider_id', riderProfile.id)
          .eq('status', 'delivered')
      ]);

      // Calculate earnings (assuming rider gets delivery fee)
      const todayEarnings = todayDeliveries.data?.reduce((sum, order) => sum + (order.delivery_fee || 0), 0) || 0;
      const totalEarnings = totalDeliveries.data?.reduce((sum, order) => sum + (order.delivery_fee || 0), 0) || 0;

      // Get rating (mock for now - would need reviews table)
      const rating = 4.8; // TODO: Calculate from actual reviews

      setRiderStats({
        todayDeliveries: todayDeliveries.data?.length || 0,
        totalDeliveries: totalDeliveries.data?.length || 0,
        todayEarnings,
        totalEarnings,
        rating
      });
    } catch (error) {
      console.error('Error fetching rider stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    if (!user?.id) return;
    const count = await notificationService.getUnreadCount(user.id);
    setUnreadCount(count);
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
      <div className="bg-gradient-to-r from-green-600 to-green-700 text-white">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full overflow-hidden bg-white/20 backdrop-blur-sm border-2 border-white/30">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-6 h-6 text-white m-auto mt-1.5" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold">Rider Dashboard</h1>
                <p className="text-green-100">Welcome, {user?.full_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-white hover:text-green-200"
              >
                <Bell className="w-6 h-6" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-2">
                <span className="text-sm">Availability:</span>
                <button 
                  onClick={() => setIsAvailable(!isAvailable)}
                  className="flex items-center gap-2"
                >
                  {isAvailable ? (
                    <ToggleRight className="w-10 h-10 text-white" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-green-300" />
                  )}
                  <span className={`font-medium ${isAvailable ? 'text-white' : 'text-green-300'}`}>
                    {isAvailable ? 'Online' : 'Offline'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
          {[
            { id: 'overview', label: 'Overview', icon: BarChart3 },
            { id: 'deliveries', label: 'Deliveries', icon: Truck },
            { id: 'earnings', label: 'Earnings', icon: DollarSign },
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium whitespace-nowrap transition ${
                activeTab === tab.id 
                  ? 'bg-green-600 text-white' 
                  : 'bg-white text-gray-600 hover:bg-gray-100 border'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="text-lg">Loading rider statistics...</div>
              </div>
            ) : (
              <>
                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                  <div className="bg-white rounded-xl p-4 border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <Truck className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{riderStats.todayDeliveries}</p>
                        <p className="text-xs text-gray-500">Today's Deliveries</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-4 border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Package className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{riderStats.totalDeliveries}</p>
                        <p className="text-xs text-gray-500">Total Deliveries</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-4 border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-yellow-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{formatPrice(riderStats.todayEarnings)}</p>
                        <p className="text-xs text-gray-500">Today's Earnings</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-4 border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{formatPrice(riderStats.totalEarnings)}</p>
                        <p className="text-xs text-gray-500">Total Earnings</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white rounded-xl p-4 border">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <span className="text-orange-600 font-bold">★</span>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{riderStats.rating}</p>
                        <p className="text-xs text-gray-500">Rating</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border p-6">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <button 
                      onClick={() => setActiveTab('deliveries')}
                      className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                    >
                      <Truck className="w-8 h-8 text-green-600 mb-2" />
                      <h3 className="font-medium">Manage Deliveries</h3>
                      <p className="text-sm text-gray-500">View and update delivery status</p>
                    </button>
                    <button 
                      onClick={() => setIsAvailable(!isAvailable)}
                      className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                    >
                      <MapPin className="w-8 h-8 text-blue-600 mb-2" />
                      <h3 className="font-medium">Toggle Availability</h3>
                      <p className="text-sm text-gray-500">Currently {isAvailable ? 'Online' : 'Offline'}</p>
                    </button>
                    <button 
                      onClick={() => setActiveTab('settings')}
                      className="p-4 border rounded-lg hover:bg-gray-50 text-left"
                    >
                      <Settings className="w-8 h-8 text-purple-600 mb-2" />
                      <h3 className="font-medium">Settings</h3>
                      <p className="text-sm text-gray-500">Update profile and preferences</p>
                    </button>
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'deliveries' && (
          <DeliveryManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'earnings' && (
          <RiderPaymentHistory />
        )}

        {activeTab === 'profile' && (
          <RiderProfile />
        )}

        {activeTab === 'settings' && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Rider Settings</h2>
            <p className="text-gray-500 text-center py-8">Settings panel coming soon...</p>
          </div>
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
