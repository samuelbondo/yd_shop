import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { CustomerOrderService } from '../../lib/customerOrderService';
import { ReviewService } from '../../lib/reviewService';
import { notificationService } from '../../lib/notifications';
import { sanitize } from '../../lib/sanitize';
import ReviewModal from '../ui/ReviewModal';
import ReviewDebugPanel from '../debug/ReviewDebugPanel';
import CustomerProfile from './CustomerProfile';
import { Package, Star, User, Heart, MapPin, CreditCard, Clock, ShoppingBag, TrendingUp, RefreshCw, Eye, Bell, ChevronRight, Gift, Zap, Award, Download, Filter, Search, Calendar, Truck, CheckCircle, AlertCircle, XCircle } from 'lucide-react';

interface CustomerDashboardProps {
  onNavigate: (page: string) => void;
}

export default function CustomerDashboard({ onNavigate }: CustomerDashboardProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [customerStats, setCustomerStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalSpent: 0,
    totalReviews: 0,
    wishlistItems: 0
  });
  const [loading, setLoading] = useState(true);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [reviewableProducts, setReviewableProducts] = useState<any[]>([]);
  const [customerReviews, setCustomerReviews] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [orderFilter, setOrderFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [reviewModal, setReviewModal] = useState<{ isOpen: boolean; product: any }>({ isOpen: false, product: null });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);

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
    if (user?.role === 'customer') {
      initializeCustomerDashboard();
      
      // Subscribe to real-time order updates
      const unsubscribe = CustomerOrderService.subscribeToOrderUpdates(user.id, (updatedOrder) => {
        // Refresh orders when status changes
        fetchRecentOrders();
        fetchCustomerStats();
        
        // Show notification for important status changes
        const importantStatuses = ['confirmed', 'out_for_delivery', 'delivered', 'cancelled'];
        if (importantStatuses.includes(updatedOrder.status)) {
          const statusMessages = {
            'confirmed': 'Your order has been confirmed and is being processed!',
            'out_for_delivery': 'Your order is out for delivery!',
            'delivered': 'Your order has been delivered successfully!',
            'cancelled': 'Your order has been cancelled.'
          };
          
          // You could show a toast notification here
          console.log('Order status update:', statusMessages[updatedOrder.status as keyof typeof statusMessages]);
        }
      });
      
      return unsubscribe;
    }
  }, [user, activeTab]);

  const initializeCustomerDashboard = async () => {
    await Promise.all([
      fetchCustomerStats(),
      fetchRecentOrders(),
      fetchReviewableProducts(),
      fetchCustomerReviews(),
      fetchNotifications()
    ]);
  };

  const fetchCustomerStats = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      const [ordersData, reviewsData] = await Promise.all([
        supabase.from('orders').select('*').eq('user_id', user.id),
        supabase.from('reviews').select('*').eq('user_id', user.id)
      ]);

      if (ordersData.error) {
        console.error('Error fetching orders:', sanitize.log(ordersData.error.message));
      }
      
      if (reviewsData.error) {
        console.error('Error fetching reviews:', sanitize.log(reviewsData.error.message));
      }

      const orders = ordersData.data || [];
      const totalSpent = orders.reduce((sum, order) => {
        const orderTotal = Number(order.total) || 0;
        return sum + orderTotal;
      }, 0);
      
      const pendingOrders = orders.filter(o => 
        o.status && ['pending', 'processing', 'shipped'].includes(o.status)
      ).length;
      
      const completedOrders = orders.filter(o => o.status === 'delivered').length;

      setCustomerStats({
        totalOrders: orders.length,
        pendingOrders,
        completedOrders,
        totalSpent: Math.max(0, totalSpent),
        totalReviews: reviewsData.data?.length || 0,
        wishlistItems: 0 // TODO: Implement wishlist
      });
    } catch (error) {
      console.error('Error fetching customer stats:', sanitize.log(error?.message || 'Unknown error'));
      // Set default stats on error
      setCustomerStats({
        totalOrders: 0,
        pendingOrders: 0,
        completedOrders: 0,
        totalSpent: 0,
        totalReviews: 0,
        wishlistItems: 0
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentOrders = async () => {
    try {
      if (!user?.id) return;

      const result = await CustomerOrderService.getCustomerOrders(user.id);
      if (!result.error) {
        setRecentOrders(result.data);
      }
    } catch (error) {
      console.error('Error fetching recent orders:', sanitize.log(error?.message || 'Unknown error'));
    }
  };

  const fetchReviewableProducts = async () => {
    try {
      if (!user?.id) return;

      const result = await ReviewService.getReviewableProducts(user.id);
      if (!result.error) {
        setReviewableProducts(result.data);
      }
    } catch (error) {
      console.error('Error fetching reviewable products:', sanitize.log(error?.message || 'Unknown error'));
    }
  };

  const fetchCustomerReviews = async () => {
    try {
      if (!user?.id) return;

      const result = await ReviewService.getCustomerReviews(user.id);
      if (!result.error) {
        setCustomerReviews(result.data);
      }
    } catch (error) {
      console.error('Error fetching customer reviews:', sanitize.log(error?.message || 'Unknown error'));
    }
  };

  const fetchNotifications = async () => {
    try {
      if (!user?.id) return;

      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      setNotifications(data || []);
      const unread = data?.filter(n => !n.is_read).length || 0;
      setUnreadCount(unread);
    } catch (error) {
      console.error('Error fetching notifications:', sanitize.log(error?.message || 'Unknown error'));
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (user?.role !== 'customer' && user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">This page is for customers only.</p>
          <p className="text-sm text-gray-500 mt-2">Your role: {user?.role}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Admin Notice */}
      {user?.role === 'admin' && (
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
              <span className="font-medium">You're viewing as Admin - Customer Dashboard</span>
            </div>
            <button
              onClick={() => onNavigate('admin-dashboard')}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors font-medium"
            >
              Go to Admin Dashboard
            </button>
          </div>
        </div>
      )}
      
      {/* Modern Header */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 relative overflow-hidden">
        <div className="absolute inset-0 bg-black/10"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white/20 backdrop-blur-sm border-2 border-white/30">
                {user?.avatar_url ? (
                  <img src={user.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-8 h-8 text-white m-auto mt-2" />
                )}
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Welcome back!</h1>
                <p className="text-white/80 text-lg">{user?.full_name}</p>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-white/70 text-sm">Customer Account</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={fetchCustomerStats}
                className="p-3 bg-white/20 backdrop-blur-sm rounded-xl text-white hover:bg-white/30 transition-all duration-200 hover:scale-105"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
              
              <button
                onClick={() => onNavigate('home')}
                className="px-4 py-3 bg-white/20 backdrop-blur-sm rounded-xl text-white hover:bg-white/30 transition-all duration-200 hover:scale-105 flex items-center gap-2"
              >
                <ShoppingBag className="w-5 h-5" />
                <span className="hidden sm:inline font-medium">Shop Now</span>
              </button>
              
              {unreadCount > 0 && (
                <div className="relative">
                  <div className="p-3 bg-orange-500/90 backdrop-blur-sm rounded-xl">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Modern Tab Navigation */}
        <div className="flex gap-1 sm:gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: 'overview', label: 'Overview', icon: TrendingUp, color: 'from-blue-500 to-cyan-500' },
            { id: 'orders', label: 'Orders', icon: Package, badge: customerStats.pendingOrders, color: 'from-green-500 to-emerald-500' },
            { id: 'reviews', label: 'Reviews', icon: Star, color: 'from-yellow-500 to-orange-500' },
            { id: 'payments', label: 'Payments', icon: CreditCard, color: 'from-purple-500 to-pink-500' },
            { id: 'notifications', label: 'Alerts', icon: Bell, badge: unreadCount, color: 'from-red-500 to-rose-500' },
            { id: 'profile', label: 'Profile', icon: User, color: 'from-indigo-500 to-purple-500' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 sm:py-3 rounded-xl sm:rounded-2xl font-semibold transition-all duration-200 text-xs sm:text-sm min-w-fit ${
                activeTab === tab.id 
                  ? `bg-gradient-to-r ${tab.color} text-white shadow-lg shadow-black/20 scale-105` 
                  : 'bg-white/80 backdrop-blur-sm text-gray-600 hover:bg-white hover:text-gray-900 border border-white/50 hover:shadow-md'
              }`}
            >
              <tab.icon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden lg:inline">{tab.label}</span>
              <span className="lg:hidden text-xs leading-tight">{tab.id === 'notifications' ? 'Alerts' : tab.label}</span>
              {tab.badge && tab.badge > 0 && (
                <div className={`absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                  activeTab === tab.id ? 'bg-white/30 text-white' : 'bg-red-500 text-white'
                }`}>
                  {tab.badge > 9 ? '9+' : tab.badge}
                </div>
              )}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Enhanced Stats Cards with Animations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
              <div className="group bg-white/90 backdrop-blur-sm rounded-3xl p-6 border border-white/60 hover:bg-white hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer" onClick={() => setActiveTab('orders')}>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-blue-500 via-blue-600 to-cyan-500 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                    <Package className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-right">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  </div>
                </div>
                <p className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent mb-2">{customerStats.totalOrders}</p>
                <p className="text-gray-600 text-sm font-semibold">Total Orders</p>
                <div className="mt-3 h-1 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              </div>
              
              <div className="group bg-white/90 backdrop-blur-sm rounded-3xl p-6 border border-white/60 hover:bg-white hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer" onClick={() => setActiveTab('orders')}>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-orange-500 via-red-500 to-pink-500 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                    <Clock className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-right">
                    {customerStats.pendingOrders > 0 && <div className="w-2 h-2 bg-orange-500 rounded-full animate-bounce"></div>}
                  </div>
                </div>
                <p className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent mb-2">{customerStats.pendingOrders}</p>
                <p className="text-gray-600 text-sm font-semibold">Active Orders</p>
                <div className="mt-3 h-1 bg-gradient-to-r from-orange-500 to-red-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              </div>
              
              <div className="group bg-white/90 backdrop-blur-sm rounded-3xl p-6 border border-white/60 hover:bg-white hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer" onClick={() => setActiveTab('orders')}>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-green-500 via-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                    <CheckCircle className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-right">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  </div>
                </div>
                <p className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-2">{customerStats.completedOrders}</p>
                <p className="text-gray-600 text-sm font-semibold">Completed</p>
                <div className="mt-3 h-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              </div>
              
              <div className="group bg-white/90 backdrop-blur-sm rounded-3xl p-6 border border-white/60 hover:bg-white hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 cursor-pointer" onClick={() => setActiveTab('payments')}>
                <div className="flex items-center justify-between mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg">
                    <CreditCard className="w-7 h-7 text-white" />
                  </div>
                  <div className="text-right">
                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">{formatPrice(customerStats.totalSpent)}</p>
                <p className="text-gray-600 text-sm font-semibold">Total Spent</p>
                <div className="mt-3 h-1 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
              </div>
            </div>

            {/* Modern Quick Actions */}
            <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/50 p-6 sm:p-8 mb-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center">
                  <Zap className="w-5 h-5 text-white" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <button 
                  onClick={() => onNavigate('home')}
                  className="group p-6 bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-100 rounded-2xl hover:from-blue-100 hover:to-cyan-100 hover:border-blue-200 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <ShoppingBag className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-base mb-2">Continue Shopping</h3>
                  <p className="text-sm text-gray-600">Discover amazing products</p>
                </button>
                
                <button 
                  onClick={() => setActiveTab('orders')}
                  className="group p-6 bg-gradient-to-br from-green-50 to-emerald-50 border border-green-100 rounded-2xl hover:from-green-100 hover:to-emerald-100 hover:border-green-200 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Package className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-base mb-2">Track Orders</h3>
                  <p className="text-sm text-gray-600">{customerStats.pendingOrders} active orders</p>
                </button>
                
                <button 
                  onClick={() => setActiveTab('reviews')}
                  className="group p-6 bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-100 rounded-2xl hover:from-yellow-100 hover:to-orange-100 hover:border-yellow-200 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <Star className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-base mb-2">Write Reviews</h3>
                  <p className="text-sm text-gray-600">{reviewableProducts.length} products to review</p>
                </button>
                
                <button 
                  onClick={() => setActiveTab('profile')}
                  className="group p-6 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-100 rounded-2xl hover:from-purple-100 hover:to-pink-100 hover:border-purple-200 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-base mb-2">Update Profile</h3>
                  <p className="text-sm text-gray-600">Manage your account & email</p>
                </button>
              </div>
            </div>

            {/* Modern Recent Orders */}
            {recentOrders.length > 0 && (
              <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/50 p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Recent Orders</h2>
                  </div>
                  <button 
                    onClick={() => setActiveTab('orders')}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 text-sm font-medium"
                  >
                    View All
                  </button>
                </div>
                <div className="space-y-4">
                  {recentOrders.slice(0, 3).map((order) => (
                    <div key={order.id} className="group p-4 sm:p-6 bg-gradient-to-r from-gray-50 to-white border border-gray-100 rounded-2xl hover:shadow-lg hover:border-gray-200 transition-all duration-300">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                            <Package className="w-7 h-7 text-white" />
                          </div>
                          <div>
                            <p className="font-bold text-gray-900 text-lg">#{order.order_number}</p>
                            <p className="text-sm text-gray-600">{new Date(order.created_at).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-gray-900 text-lg">{formatPrice(order.total)}</p>
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                            order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                            order.status === 'shipped' ? 'bg-blue-100 text-blue-700' :
                            order.status === 'processing' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {order.status.toUpperCase()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'orders' && (
          <div className="bg-white/90 backdrop-blur-sm rounded-3xl border border-white/60 p-6 sm:p-8 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center shadow-lg">
                  <Package className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">My Orders</h2>
                  <p className="text-sm text-gray-600">{recentOrders.length} total orders</p>
                </div>
              </div>
              
              {/* Enhanced Filters */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search orders..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white/80 backdrop-blur-sm"
                  />
                </div>
                
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  Filters
                </button>
              </div>
            </div>
            
            {/* Collapsible Filters */}
            {showFilters && (
              <div className="bg-gray-50 rounded-2xl p-4 mb-6 border border-gray-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                    <select
                      value={orderFilter}
                      onChange={(e) => setOrderFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">All Orders</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="processing">Processing</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="delivered">Delivered</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Time Period</label>
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="all">All Time</option>
                      <option value="week">Last 7 Days</option>
                      <option value="month">Last 30 Days</option>
                      <option value="year">This Year</option>
                    </select>
                  </div>
                  
                  <div className="flex items-end">
                    <button
                      onClick={() => {
                        setOrderFilter('all');
                        setDateFilter('all');
                        setSearchQuery('');
                      }}
                      className="w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-xl text-sm font-medium transition-colors"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>
              </div>
            )}
            {recentOrders.length > 0 ? (
              <div className="space-y-6">
                {recentOrders
                  .filter(order => orderFilter === 'all' || order.status === orderFilter)
                  .filter(order => {
                    if (dateFilter === 'all') return true;
                    const orderDate = new Date(order.created_at);
                    const now = new Date();
                    switch (dateFilter) {
                      case 'week':
                        return orderDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                      case 'month':
                        return orderDate >= new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                      case 'year':
                        return orderDate.getFullYear() === now.getFullYear();
                      default:
                        return true;
                    }
                  })
                  .filter(order => 
                    searchQuery === '' || 
                    order.order_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    order.status.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((order) => (
                  <div key={order.id} className="bg-gradient-to-r from-white via-gray-50 to-white border border-gray-200 rounded-3xl p-6 sm:p-8 hover:shadow-2xl hover:border-gray-300 transition-all duration-500 hover:-translate-y-1 group">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div className="flex items-center gap-4">
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300 ${
                          order.status === 'delivered' ? 'bg-gradient-to-br from-green-500 to-emerald-500' :
                          order.status === 'out_for_delivery' ? 'bg-gradient-to-br from-blue-500 to-cyan-500' :
                          order.status === 'processing' ? 'bg-gradient-to-br from-yellow-500 to-orange-500' :
                          order.status === 'confirmed' ? 'bg-gradient-to-br from-purple-500 to-pink-500' :
                          'bg-gradient-to-br from-gray-500 to-gray-600'
                        }`}>
                          {order.status === 'delivered' ? <CheckCircle className="w-8 h-8 text-white" /> :
                           order.status === 'out_for_delivery' ? <Truck className="w-8 h-8 text-white" /> :
                           order.status === 'processing' ? <Clock className="w-8 h-8 text-white" /> :
                           order.status === 'confirmed' ? <AlertCircle className="w-8 h-8 text-white" /> :
                           <Package className="w-8 h-8 text-white" />}
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">#{order.order_number}</h3>
                          <p className="text-gray-600 flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            {new Date(order.created_at).toLocaleDateString('en-US', { 
                              weekday: 'short',
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric' 
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent mb-2">{formatPrice(order.total)}</p>
                        <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold shadow-lg ${
                          order.status === 'delivered' ? 'bg-gradient-to-r from-green-500 to-emerald-500 text-white' :
                          order.status === 'out_for_delivery' ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' :
                          order.status === 'processing' ? 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white' :
                          order.status === 'confirmed' ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' :
                          'bg-gradient-to-r from-gray-500 to-gray-600 text-white'
                        }`}>
                          {order.status === 'delivered' && <CheckCircle className="w-4 h-4" />}
                          {order.status === 'out_for_delivery' && <Truck className="w-4 h-4" />}
                          {order.status === 'processing' && <Clock className="w-4 h-4" />}
                          {order.status === 'confirmed' && <AlertCircle className="w-4 h-4" />}
                          {order.status === 'out_for_delivery' ? 'OUT FOR DELIVERY' :
                           order.status === 'processing' ? 'PROCESSING' :
                           order.status === 'confirmed' ? 'CONFIRMED' :
                           order.status === 'delivered' ? 'DELIVERED' :
                           order.status.toUpperCase()}
                        </span>
                      </div>
                    </div>
                    
                    {/* Modern Order Progress */}
                    <div className="mb-6">
                      <div className="flex items-center justify-between text-xs font-medium text-gray-500 mb-3">
                        <span>Placed</span>
                        <span>Confirmed</span>
                        <span>Processing</span>
                        <span>Shipping</span>
                        <span>Delivered</span>
                      </div>
                      <div className="flex items-center">
                        {['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'].map((status, index) => {
                          const isActive = ['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'].indexOf(order.status) >= index;
                          const isCurrent = order.status === status;
                          return (
                            <React.Fragment key={status}>
                              <div className={`relative w-6 h-6 rounded-full flex items-center justify-center transition-all duration-300 ${
                                isActive ? 'bg-gradient-to-r from-blue-500 to-cyan-500 shadow-lg' : 'bg-gray-200'
                              } ${isCurrent ? 'ring-4 ring-blue-200 scale-110' : ''}`}>
                                {isActive && <div className="w-3 h-3 bg-white rounded-full"></div>}
                              </div>
                              {index < 4 && (
                                <div className={`flex-1 h-2 rounded-full mx-2 transition-all duration-300 ${
                                  ['pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered'].indexOf(order.status) > index ? 
                                  'bg-gradient-to-r from-blue-500 to-cyan-500' : 'bg-gray-200'
                                }`}></div>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                    
                    {order.order_items && (
                      <div className="bg-gray-50 rounded-2xl p-4 mb-4">
                        <h4 className="font-bold text-gray-900 text-sm mb-3">Order Items</h4>
                        <div className="space-y-2">
                          {order.order_items.map((item: any) => (
                            <div key={item.id} className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                  <span className="text-blue-600 font-bold text-xs">{item.quantity}</span>
                                </div>
                                <span className="font-medium text-gray-900">{item.product_name}</span>
                              </div>
                              <span className="font-bold text-gray-900">{formatPrice(item.price * item.quantity)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Delivery Info */}
                    {order.delivery_address && (
                      <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
                        <div className="flex items-center gap-2 mb-2">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span className="font-bold text-blue-900 text-sm">Delivery Address</span>
                        </div>
                        <p className="text-blue-800 text-sm mb-2">{order.delivery_address}</p>
                        {order.rider?.user?.full_name && (
                          <div className="mb-2">
                            <span className="text-blue-700 text-sm font-medium">Your Rider: </span>
                            <span className="text-blue-800 text-sm">{order.rider.user.full_name}</span>
                            {order.rider.user.phone && (
                              <span className="text-blue-600 text-sm ml-2">({order.rider.user.phone})</span>
                            )}
                          </div>
                        )}
                        {order.delivery_photo_url && (
                          <div>
                            <span className="text-blue-700 text-sm font-medium">Delivery Confirmation:</span>
                            <img 
                              src={order.delivery_photo_url} 
                              alt="Delivery confirmation" 
                              className="mt-2 max-w-full h-32 object-cover rounded-lg border cursor-pointer"
                              onClick={() => window.open(order.delivery_photo_url, '_blank')}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Package className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">No orders yet</h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">Start your shopping journey and discover amazing products from our vendors</p>
                <button 
                  onClick={() => onNavigate('home')}
                  className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-2xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl hover:-translate-y-1"
                >
                  Start Shopping
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/50 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center">
                <Star className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">My Reviews</h2>
            </div>
            
            {/* Reviewable Products Section */}
            {reviewableProducts.length > 0 && (
              <div className="mb-8">
                <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-2xl p-6 mb-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-xl flex items-center justify-center">
                      <Gift className="w-4 h-4 text-white" />
                    </div>
                    <h3 className="font-bold text-blue-900 text-lg">Ready to Review</h3>
                  </div>
                  <p className="text-blue-800">You have {reviewableProducts.length} delivered products waiting for your valuable feedback.</p>
                </div>
                <div className="space-y-4">
                  {reviewableProducts.map((item) => (
                    <div key={`${item.product_id}-${item.orders.id}`} className="bg-gradient-to-r from-white to-gray-50 border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <h4 className="text-lg font-bold text-gray-900 mb-1">{item.products.name}</h4>
                          <p className="text-gray-600">Order #{item.orders.order_number}</p>
                          <p className="text-sm text-gray-500">{new Date(item.orders.created_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}</p>
                        </div>
                        <button 
                          onClick={() => setReviewModal({ isOpen: true, product: item })}
                          className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-xl hover:from-yellow-600 hover:to-orange-600 transition-all duration-200 font-semibold shadow-lg hover:shadow-xl hover:-translate-y-1"
                        >
                          Write Review
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Existing Reviews Section */}
            {customerReviews.length > 0 && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 bg-green-500 rounded-xl flex items-center justify-center">
                    <Star className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900 text-lg">Your Reviews ({customerReviews.length})</h3>
                </div>
                <div className="space-y-4">
                  {customerReviews.map((review) => (
                    <div key={review.id} className="bg-gradient-to-r from-white to-gray-50 border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h4 className="text-lg font-bold text-gray-900">{review.products?.name}</h4>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              review.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {review.is_approved ? 'Approved' : 'Pending'}
                            </span>
                          </div>
                          {review.vendor_profiles?.business_name && (
                            <p className="text-sm text-gray-600 mb-2">Vendor: {review.vendor_profiles.business_name}</p>
                          )}
                          <div className="flex items-center gap-1 mb-3">
                            {[...Array(5)].map((_, i) => (
                              <Star 
                                key={i} 
                                className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                              />
                            ))}
                            <span className="text-sm text-gray-600 ml-2">
                              {new Date(review.created_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                          {review.title && (
                            <h5 className="font-semibold text-gray-900 mb-2">{review.title}</h5>
                          )}
                          {review.comment && (
                            <p className="text-gray-700">{review.comment}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Empty State */}
            {reviewableProducts.length === 0 && customerReviews.length === 0 && (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <Star className="w-12 h-12 text-yellow-500" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">No reviews yet</h3>
                <p className="text-gray-600 max-w-md mx-auto">Purchase and receive products to share your experience with other customers</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/50 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Payment History</h2>
            </div>
            <PaymentHistory userId={user?.id} />
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/50 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-rose-500 rounded-2xl flex items-center justify-center">
                <Bell className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
            </div>
            <NotificationCenter notifications={notifications} onMarkRead={fetchNotifications} />
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl border border-white/50 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center">
                <User className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">My Profile</h2>
            </div>
            <CustomerProfile />
          </div>
        )}
      </div>
      
      {/* Review Modal */}
      <ReviewModal
        isOpen={reviewModal.isOpen}
        onClose={() => setReviewModal({ isOpen: false, product: null })}
        product={reviewModal.product}
        onReviewSubmitted={() => {
          fetchReviewableProducts();
          fetchCustomerReviews();
          fetchCustomerStats();
        }}
      />
    </div>
  );
}

// Modern Payment History Component
function PaymentHistory({ userId }: { userId?: string }) {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) fetchPayments();
  }, [userId]);

  const fetchPayments = async () => {
    try {
      const { data } = await supabase
        .from('payments')
        .select(`
          *,
          orders(order_number, total)
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      setPayments(data || []);
    } catch (error) {
      console.error('Error fetching payments:', sanitize.log(error?.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-12 h-12 border-4 border-purple-200 border-t-purple-500 rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600">Loading payments...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {payments.length > 0 ? (
        payments.map((payment) => (
          <div key={payment.id} className="bg-gradient-to-r from-white to-gray-50 border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition-all duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-bold text-gray-900 text-lg">#{payment.orders?.order_number}</p>
                  <p className="text-gray-600">{new Date(payment.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric', 
                    year: 'numeric'
                  })}</p>
                  {payment.proof_image_url && (
                    <p className="text-xs text-blue-600 mt-1">
                      {payment.proof_image_url.split(',').length} proof image{payment.proof_image_url.split(',').length > 1 ? 's' : ''} uploaded
                    </p>
                  )}
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xl font-bold text-gray-900">{payment.amount?.toLocaleString()} RWF</p>
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-bold ${
                  payment.status === 'verified' ? 'bg-green-100 text-green-700' :
                  payment.status === 'uploaded' ? 'bg-yellow-100 text-yellow-700' :
                  payment.status === 'rejected' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {payment.status === 'verified' ? '✓ VERIFIED' :
                   payment.status === 'uploaded' ? '⏳ PENDING' :
                   payment.status === 'rejected' ? '✗ REJECTED' :
                   payment.status.toUpperCase()}
                </span>
                {payment.status === 'rejected' && (
                  <p className="text-xs text-red-600 mt-1">Contact support if needed</p>
                )}
              </div>
            </div>
            {payment.proof_image_url && (
              <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t">
                <p className="text-xs sm:text-sm text-gray-600 mb-2 sm:mb-3 font-medium">Payment Proof ({payment.proof_image_url.split(',').length}):</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {payment.proof_image_url.split(',').map((url, index) => (
                    <div key={index} className="relative group">
                      <img 
                        src={url.trim()} 
                        alt={`Payment proof ${index + 1}`} 
                        className="w-full h-16 sm:h-20 object-cover rounded-lg border cursor-pointer hover:opacity-90 transition touch-manipulation shadow-sm"
                        onClick={() => window.open(url.trim(), '_blank')}
                      />
                      <div className="absolute top-0.5 sm:top-1 right-0.5 sm:right-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-xs px-1 sm:px-2 py-0.5 sm:py-1 rounded-full font-bold shadow">
                        {index + 1}
                      </div>
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 rounded-lg transition-all duration-200 flex items-center justify-center">
                        <Eye className="w-3 h-3 sm:w-4 sm:h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))
      ) : (
        <div className="text-center py-16">
          <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-pink-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <CreditCard className="w-12 h-12 text-purple-500" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-3">No payment history</h3>
          <p className="text-gray-600">Your payment transactions will appear here</p>
        </div>
      )}
    </div>
  );
}

// Modern Notification Center Component
function NotificationCenter({ notifications, onMarkRead }: { notifications: any[]; onMarkRead: () => void }) {
  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
      onMarkRead();
    } catch (error) {
      console.error('Error marking notification as read:', sanitize.log(error?.message || 'Unknown error'));
    }
  };

  return (
    <div className="space-y-4">
      {notifications.length > 0 ? (
        notifications.map((notification) => (
          <div 
            key={notification.id} 
            className={`bg-gradient-to-r from-white to-gray-50 border rounded-2xl p-6 hover:shadow-lg transition-all duration-300 ${
              !notification.is_read ? 'border-blue-200 bg-gradient-to-r from-blue-50 to-cyan-50' : 'border-gray-200'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4 flex-1">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  !notification.is_read ? 'bg-blue-500' : 'bg-gray-400'
                }`}>
                  <Bell className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-gray-900 text-lg mb-1">{notification.title}</h4>
                  <p className="text-gray-700 mb-3">{notification.message}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(notification.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
              {!notification.is_read && (
                <button
                  onClick={() => markAsRead(notification.id)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors text-sm font-medium"
                >
                  Mark Read
                </button>
              )}
            </div>
          </div>
        ))
      ) : (
        <div className="text-center py-16">
          <div className="w-24 h-24 bg-gradient-to-br from-red-100 to-rose-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Bell className="w-12 h-12 text-red-500" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-3">No notifications</h3>
          <p className="text-gray-600">You're all caught up! New notifications will appear here</p>
        </div>
      )}
    </div>
  );
}