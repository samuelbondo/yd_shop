import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import { supabase } from '../../lib/supabase';
import { UserService } from '../../lib/userService';
import { analyticsService, AnalyticsData } from '../../lib/analytics';
import { AdminProductService } from '../../lib/adminProductService';
import { notificationService } from '../../lib/notifications';
import { errorHandler } from '../../lib/errorHandler';
import { securityService } from '../../lib/security';
import { Users, Package, ShoppingCart, DollarSign, TrendingUp, Store, BarChart3, Settings, AlertTriangle, Truck, MapPin, Star, Activity, Shield, Bell, Download, RefreshCw, Eye, Lock, User, CreditCard } from 'lucide-react';
import PaymentVerification from './PaymentVerification';
import UserManagement from './UserManagement';
import VendorApplicationManagement from './VendorApplicationManagement';
import AdminVendorOverview from './AdminVendorOverview';
import RiderApplicationManagement from './RiderApplicationManagement';
import ProductManagement from './ProductManagement';
import EnhancedProductManagement from './EnhancedProductManagement';
import OrderManagement from './OrderManagement';
import DeliveryManagement from './DeliveryManagement';
import AnalyticsDashboard from './AnalyticsDashboard';
import CategoryManagement from './CategoryManagement';
import SystemSettings from './SystemSettings';
import ReviewManagement from './ReviewManagement';
import AdminReviewManagement from './AdminReviewManagement';
import AdminProfile from './AdminProfile';
import AdminPaymentSettings from './AdminPaymentSettings';
import VendorAnalytics from './VendorAnalytics';
import TestimonialManagement from './TestimonialManagement';
import VendorCommissionManagement from './VendorCommissionManagement';
import MultiVendorOrderView from './MultiVendorOrderView';
import PaymentManagement from './PaymentManagement';

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
}

export default function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { user, isLoading: authLoading } = useAuth();
  const { settings } = usePlatformSettings();
  const [activeTab, setActiveTab] = useState('overview');
  const [platformStats, setPlatformStats] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [realTimeUpdates, setRealTimeUpdates] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState<any[]>([]);
  const [systemHealth, setSystemHealth] = useState({
    database: 'healthy',
    storage: 'healthy',
    api: 'healthy',
    lastCheck: new Date().toISOString()
  });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);

  // Show loading while auth is loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      initializeAdminDashboard();
      setupRealTimeUpdates();
    }
    return () => {
      // Cleanup subscriptions
      if (user?.id) {
        notificationService.unsubscribeFromNotifications(user.id);
      }
    };
  }, [user, activeTab]);

  const initializeAdminDashboard = async () => {
    await Promise.all([
      fetchComprehensiveAnalytics(),
      fetchSecurityAlerts(),
      checkSystemHealth(),
      fetchRecentNotifications()
    ]);
  };

  const setupRealTimeUpdates = () => {
    if (!realTimeUpdates || !user?.id) return;

    // Subscribe to notifications
    notificationService.subscribeToNotifications(user.id, (notification) => {
      setNotifications(prev => [notification.new, ...prev.slice(0, 9)]);
    });

    // Subscribe to analytics updates
    const subscription = supabase
      .channel('admin-analytics')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'users'
      }, () => {
        fetchComprehensiveAnalytics();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public', 
        table: 'orders'
      }, () => {
        fetchComprehensiveAnalytics();
      })
      .subscribe();

    return () => subscription.unsubscribe();
  };

  const fetchComprehensiveAnalytics = async () => {
    setLoading(true);
    try {
      // Use UserService.getAllUsers() for consistency
      const { data: usersData } = await UserService.getAllUsers();
      const actualUsers = usersData || [];

      const [vendorsData, ridersData, ordersData, paymentsData, vendorAppsData, riderAppsData, deliveriesData] = await Promise.all([
        supabase.from('users').select('*').eq('role', 'vendor'),
        supabase.from('users').select('*').eq('role', 'rider'),
        supabase.from('orders').select('*'),
        supabase.from('payments').select('*').in('status', ['uploaded', 'pending']),
        supabase.from('vendor_applications').select('*').eq('status', 'pending'),
        supabase.from('rider_applications').select('*').eq('status', 'pending'),
        supabase.from('orders').select('*').in('status', ['out_for_delivery', 'ready_for_pickup'])
      ]);

      // Get product stats using the new service
      const productStats = await AdminProductService.getProductStats();

      const totalRevenue = ordersData.data?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;

      setPlatformStats({
        totalUsers: actualUsers.length,
        totalVendors: vendorsData.data?.length || 0,
        totalRiders: ridersData.data?.length || 0,
        totalOrders: ordersData.data?.length || 0,
        totalRevenue,
        pendingPayments: paymentsData.data?.length || 0,
        pendingVendorApps: vendorAppsData.data?.length || 0,
        pendingRiderApps: riderAppsData.data?.length || 0,
        totalProducts: productStats.total,
        activeDeliveries: deliveriesData.data?.length || 0
      } as any);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchComprehensiveAnalytics');
    } finally {
      setLoading(false);
    }
  };

  const fetchSecurityAlerts = async () => {
    try {
      const { data } = await supabase
        .from('security_events')
        .select('*')
        .in('severity', ['high', 'critical'])
        .order('created_at', { ascending: false })
        .limit(10);
      
      setSecurityAlerts(data || []);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchSecurityAlerts');
    }
  };

  const checkSystemHealth = async () => {
    try {
      const healthChecks = await Promise.allSettled([
        supabase.from('users').select('id', { count: 'exact', head: true }),
        supabase.storage.from('product-images').list('', { limit: 1 }),
        fetch('/api/health')
      ]);

      setSystemHealth({
        database: healthChecks[0].status === 'fulfilled' ? 'healthy' : 'error',
        storage: healthChecks[1].status === 'fulfilled' ? 'healthy' : 'error',
        api: healthChecks[2].status === 'fulfilled' ? 'healthy' : 'error',
        lastCheck: new Date().toISOString()
      });
    } catch (error) {
      await errorHandler.handleApiError(error, 'checkSystemHealth');
    }
  };

  const fetchRecentNotifications = async () => {
    if (!user?.id) return;
    
    try {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);
      
      setNotifications(data || []);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchRecentNotifications');
    }
  };

  const exportAnalytics = async (format: 'json' | 'csv') => {
    try {
      const data = JSON.stringify(platformStats, null, 2);
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      await errorHandler.handleApiError(error, 'exportAnalytics');
    }
  };

  const sendSystemNotification = async () => {
    try {
      await notificationService.sendSystemNotification(
        'System Maintenance',
        'Scheduled maintenance will occur tonight from 2-4 AM EAT. Please plan accordingly.'
      );
      alert('System notification sent to all users');
    } catch (error) {
      await errorHandler.handleApiError(error, 'sendSystemNotification');
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">You need admin privileges to access this page.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Professional Header */}
      <div className="bg-gradient-to-r from-slate-800 via-blue-900 to-indigo-900 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
              <p className="text-blue-100 mt-1">Young Devs Market Administration</p>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={fetchComprehensiveAnalytics}
                className="px-4 py-2 bg-white/10 backdrop-blur-sm text-white rounded-lg hover:bg-white/20 flex items-center gap-2 transition-all"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              
              {platformStats && (platformStats.pendingPayments || 0) > 0 && (
                <div className="flex items-center gap-2 px-3 py-2 bg-orange-500/20 backdrop-blur-sm text-orange-100 rounded-lg border border-orange-400/30">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm font-medium">{platformStats.pendingPayments} pending</span>
                </div>
              )}
              
              <div className="flex items-center gap-2 px-3 py-2 bg-green-500/20 backdrop-blur-sm text-green-100 rounded-lg border border-green-400/30">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium">System Online</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Professional Navigation */}
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl border border-white/20 shadow-2xl shadow-slate-900/10 p-6 mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3, color: 'from-blue-600 to-blue-700' },
              { id: 'users', label: 'Users', icon: Users, color: 'from-purple-600 to-purple-700' },
              { id: 'vendors', label: 'Vendors', icon: Store, badge: platformStats?.pendingVendorApps, color: 'from-orange-600 to-orange-700' },
              { id: 'products', label: 'Products', icon: Package, color: 'from-indigo-600 to-indigo-700' },
              { id: 'orders', label: 'Orders', icon: ShoppingCart, color: 'from-emerald-600 to-emerald-700' },
              { id: 'payments', label: 'Payments', icon: DollarSign, badge: platformStats?.pendingPayments, color: 'from-green-600 to-green-700' },
              { id: 'payment-mgmt', label: 'Pay-Mgmt', icon: CreditCard, color: 'from-emerald-600 to-emerald-700' },
              { id: 'vendor-analytics', label: 'V-Analytics', icon: TrendingUp, color: 'from-cyan-600 to-cyan-700' },
              { id: 'multi-vendor', label: 'M-Orders', icon: Eye, color: 'from-pink-600 to-pink-700' },
              { id: 'vendor-commission', label: 'V-Commission', icon: CreditCard, color: 'from-indigo-600 to-indigo-700' },
              { id: 'deliveries', label: 'Delivery', icon: Truck, color: 'from-teal-600 to-teal-700' },
              { id: 'reviews', label: 'Reviews', icon: Star, color: 'from-yellow-600 to-yellow-700' },
              { id: 'analytics', label: 'Analytics', icon: TrendingUp, color: 'from-cyan-600 to-cyan-700' },
              { id: 'testimonials', label: 'Testimonials', icon: Star, color: 'from-yellow-600 to-yellow-700' },
              { id: 'settings', label: 'Settings', icon: Settings, color: 'from-slate-600 to-slate-700' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative group p-4 rounded-2xl transition-all duration-300 text-center hover:scale-105 ${
                  activeTab === tab.id 
                    ? `bg-gradient-to-br ${tab.color} text-white shadow-lg shadow-black/20` 
                    : 'text-slate-700 hover:bg-slate-50 hover:shadow-md'
                }`}
              >
                <tab.icon className="w-6 h-6 mx-auto mb-2" />
                <span className="text-sm font-semibold block">{tab.label}</span>
                {tab.badge && tab.badge > 0 && (
                  <span className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-xs flex items-center justify-center font-bold shadow-lg">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'overview' && (
          <>
            {/* Professional Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
              <div className="bg-gradient-to-br from-white to-blue-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-blue-100/50 shadow-lg shadow-blue-900/5">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                    <Users className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-green-600 text-xs sm:text-sm font-medium bg-green-50 px-2 py-1 rounded-full">+12%</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.totalUsers?.toLocaleString() || 0}</p>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Total Users</p>
              </div>
              <div className="bg-gradient-to-br from-white to-green-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-green-100/50 shadow-lg shadow-green-900/5">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                    <Store className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-green-600 text-xs sm:text-sm font-medium bg-green-50 px-2 py-1 rounded-full">+8%</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.totalVendors || 0}</p>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Active Vendors</p>
              </div>
              <div className="bg-gradient-to-br from-white to-purple-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-purple-100/50 shadow-lg shadow-purple-900/5">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                    <ShoppingCart className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-green-600 text-xs sm:text-sm font-medium bg-green-50 px-2 py-1 rounded-full">+15%</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.totalOrders?.toLocaleString() || 0}</p>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Total Orders</p>
              </div>
              <div className="bg-gradient-to-br from-white to-yellow-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-yellow-100/50 shadow-lg shadow-yellow-900/5">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg">
                    <DollarSign className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-green-600 text-xs sm:text-sm font-medium bg-green-50 px-2 py-1 rounded-full">+22%</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{formatPrice(platformStats?.totalRevenue || 0)}</p>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Total Revenue</p>
              </div>
              <div className="bg-gradient-to-br from-white to-emerald-50/50 backdrop-blur-sm rounded-2xl p-4 sm:p-6 border border-emerald-100/50 shadow-lg shadow-emerald-900/5">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                    <CreditCard className="w-4 h-4 sm:w-6 sm:h-6 text-white" />
                  </div>
                  <span className="text-green-600 text-xs sm:text-sm font-medium bg-green-50 px-2 py-1 rounded-full">Live</span>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.pendingPayments || 0}</p>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Pending Payments</p>
              </div>
            </div>

            {/* Additional Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
              <div className="bg-white rounded-xl p-4 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-indigo-100 rounded-xl flex items-center justify-center">
                    <Package className="w-4 h-4 sm:w-6 sm:h-6 text-indigo-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.totalProducts?.toLocaleString() || 0}</p>
                <p className="text-gray-500 text-xs sm:text-sm">Total Products</p>
              </div>
              <div className="bg-white rounded-xl p-4 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Truck className="w-4 h-4 sm:w-6 sm:h-6 text-orange-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.totalRiders || 0}</p>
                <p className="text-gray-500 text-xs sm:text-sm">Active Riders</p>
              </div>
              <div className="bg-white rounded-xl p-4 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-red-100 rounded-xl flex items-center justify-center">
                    <MapPin className="w-4 h-4 sm:w-6 sm:h-6 text-red-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{platformStats?.activeDeliveries || 0}</p>
                <p className="text-gray-500 text-xs sm:text-sm">Active Deliveries</p>
              </div>
              <div className="bg-white rounded-xl p-4 sm:p-6 border">
                <div className="flex items-center justify-between mb-2 sm:mb-4">
                  <div className="w-8 h-8 sm:w-12 sm:h-12 bg-teal-100 rounded-xl flex items-center justify-center">
                    <Activity className="w-4 h-4 sm:w-6 sm:h-6 text-teal-600" />
                  </div>
                </div>
                <p className="text-lg sm:text-2xl font-bold text-gray-900">{((platformStats?.pendingPayments || 0) + (platformStats?.pendingVendorApps || 0) + (platformStats?.pendingRiderApps || 0))}</p>
                <p className="text-gray-500 text-xs sm:text-sm">Pending Actions</p>
              </div>
            </div>

            <div className="bg-gradient-to-br from-white to-gray-50/50 backdrop-blur-sm rounded-2xl border border-gray-200/50 shadow-xl shadow-gray-900/5 p-4 sm:p-8">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6">Quick Actions</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <button 
                  onClick={() => setActiveTab('payments')}
                  className="group p-4 sm:p-6 bg-gradient-to-br from-white to-green-50/50 border border-green-100/50 rounded-2xl hover:shadow-lg hover:shadow-green-900/10 text-left transition-all duration-200 hover:-translate-y-1"
                >
                  <DollarSign className="w-8 h-8 sm:w-10 sm:h-10 text-green-600 mb-3 group-hover:scale-110 transition-transform duration-200" />
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Verify Payments</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">{platformStats?.pendingPayments || 0} pending verifications</p>
                </button>
                <button 
                  onClick={() => setActiveTab('users')}
                  className="group p-4 sm:p-6 bg-gradient-to-br from-white to-blue-50/50 border border-blue-100/50 rounded-2xl hover:shadow-lg hover:shadow-blue-900/10 text-left transition-all duration-200 hover:-translate-y-1"
                >
                  <Users className="w-8 h-8 sm:w-10 sm:h-10 text-blue-600 mb-3 group-hover:scale-110 transition-transform duration-200" />
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Manage Users</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">{platformStats?.totalUsers || 0} total users</p>
                </button>
                <button 
                  onClick={() => setActiveTab('vendors')}
                  className="group p-4 sm:p-6 bg-gradient-to-br from-white to-purple-50/50 border border-purple-100/50 rounded-2xl hover:shadow-lg hover:shadow-purple-900/10 text-left transition-all duration-200 hover:-translate-y-1"
                >
                  <Store className="w-8 h-8 sm:w-10 sm:h-10 text-purple-600 mb-3 group-hover:scale-110 transition-transform duration-200" />
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Vendor Applications</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">{platformStats?.pendingVendorApps || 0} pending approvals</p>
                </button>
                <button 
                  onClick={() => setActiveTab('products')}
                  className="group p-4 sm:p-6 bg-gradient-to-br from-white to-indigo-50/50 border border-indigo-100/50 rounded-2xl hover:shadow-lg hover:shadow-indigo-900/10 text-left transition-all duration-200 hover:-translate-y-1"
                >
                  <Package className="w-8 h-8 sm:w-10 sm:h-10 text-indigo-600 mb-3 group-hover:scale-110 transition-transform duration-200" />
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Manage Products</h3>
                  <p className="text-xs sm:text-sm text-gray-600 mt-1">{platformStats?.totalProducts || 0} total products</p>
                </button>
              </div>
            </div>
          </>
        )}

        {activeTab === 'vendor-analytics' && (
          <VendorAnalytics />
        )}

        {activeTab === 'multi-vendor' && (
          <MultiVendorOrderView />
        )}

        {activeTab === 'vendor-commission' && (
          <VendorCommissionManagement />
        )}

        {activeTab === 'payments' && (
          <PaymentVerification onNavigate={onNavigate} />
        )}

        {activeTab === 'payment-mgmt' && (
          <PaymentManagement />
        )}

        {activeTab === 'users' && (
          <UserManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'vendor-overview' && (
          <AdminVendorOverview onNavigate={onNavigate} />
        )}

        {activeTab === 'vendors' && (
          <VendorApplicationManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'riders' && (
          <RiderApplicationManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'products' && (
          <EnhancedProductManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'categories' && (
          <CategoryManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'orders' && (
          <OrderManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'deliveries' && (
          <DeliveryManagement onNavigate={onNavigate} />
        )}

        {activeTab === 'reviews' && (
          <AdminReviewManagement />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboard platformStats={platformStats} />
        )}

        {activeTab === 'security' && (
          <SecurityDashboard 
            alerts={securityAlerts} 
            systemHealth={systemHealth}
            onRefreshAlerts={fetchSecurityAlerts}
            onCheckHealth={checkSystemHealth}
          />
        )}

        {activeTab === 'admin-payments' && (
          <AdminPaymentSettings />
        )}

        {activeTab === 'profile' && (
          <AdminProfile />
        )}

        {activeTab === 'settings' && (
          <SystemSettings onNavigate={onNavigate} onSendNotification={sendSystemNotification} />
        )}

        {activeTab === 'testimonials' && (
          <TestimonialManagement />
        )}
      </div>

      {/* Security Panel Modal */}
      {showSecurityPanel && (
        <SecurityPanel 
          alerts={securityAlerts}
          onClose={() => setShowSecurityPanel(false)}
          onRefresh={fetchSecurityAlerts}
        />
      )}
    </div>
  );
}

// Security Dashboard Component
function SecurityDashboard({ alerts, systemHealth, onRefreshAlerts, onCheckHealth }: any) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Security Dashboard</h2>
        <div className="flex gap-2">
          <button
            onClick={onCheckHealth}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Activity className="w-4 h-4" />
            Check Health
          </button>
          <button
            onClick={onRefreshAlerts}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
          >
            <Shield className="w-4 h-4" />
            Refresh Alerts
          </button>
        </div>
      </div>

      {/* System Health */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-semibold mb-4">System Health</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(systemHealth).slice(0, 3).map(([key, status]) => (
            <div key={key} className="flex items-center gap-3">
              <div className={`w-4 h-4 rounded-full ${
                status === 'healthy' ? 'bg-green-500' : 'bg-red-500'
              }`}></div>
              <span className="capitalize font-medium">{key}</span>
              <span className={`text-sm ${
                status === 'healthy' ? 'text-green-600' : 'text-red-600'
              }`}>
                {status}
              </span>
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-500 mt-4">
          Last checked: {new Date(systemHealth.lastCheck).toLocaleString()}
        </p>
      </div>

      {/* Security Alerts */}
      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-semibold mb-4">Security Alerts</h3>
        {alerts.length > 0 ? (
          <div className="space-y-3">
            {alerts.map((alert: any) => (
              <div key={alert.id} className={`p-4 rounded-lg border-l-4 ${
                alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
                alert.severity === 'high' ? 'border-orange-500 bg-orange-50' :
                'border-yellow-500 bg-yellow-50'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-medium">{alert.type.replace('_', ' ').toUpperCase()}</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      {JSON.stringify(alert.details)}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    alert.severity === 'critical' ? 'bg-red-100 text-red-800' :
                    alert.severity === 'high' ? 'bg-orange-100 text-orange-800' :
                    'bg-yellow-100 text-yellow-800'
                  }`}>
                    {alert.severity}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(alert.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No security alerts</p>
        )}
      </div>
    </div>
  );
}

// Security Panel Modal
function SecurityPanel({ alerts, onClose, onRefresh }: any) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-4xl max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold">Security Alerts</h2>
          <div className="flex gap-2">
            <button
              onClick={onRefresh}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Refresh
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>
        
        <SecurityDashboard 
          alerts={alerts}
          onRefreshAlerts={onRefresh}
        />
      </div>
    </div>
  );
}
