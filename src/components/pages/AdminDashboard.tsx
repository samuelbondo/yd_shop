import React, { useState, useEffect, Suspense, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import { supabase } from '../../lib/supabase';
import { UserService } from '../../lib/userService';
import { analyticsService, AnalyticsData } from '../../lib/analytics';
import { AdminProductService } from '../../lib/adminProductService';
import { notificationService } from '../../lib/notifications';
import { errorHandler } from '../../lib/errorHandler';
import { securityService } from '../../lib/security';
import { Users, Package, ShoppingCart, DollarSign, TrendingUp, Store, BarChart3, Settings, AlertTriangle, Truck, MapPin, Star, Activity, Shield, Bell, Download, RefreshCw, Eye, Lock, User, CreditCard, BarChart, Percent, MessageSquare } from 'lucide-react';

// Error Boundary Component
class ComponentErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback?: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Component Error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="p-6 text-center">
          <p className="text-red-600">Something went wrong loading this component.</p>
          <button 
            onClick={() => this.setState({ hasError: false })}
            className="mt-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Lazy load components with error handling
const PaymentVerification = React.lazy(() => import('./PaymentVerification').catch(() => ({ default: () => <div>Failed to load Payment Verification</div> })));
const UserManagement = React.lazy(() => import('./UserManagement').catch(() => ({ default: () => <div>Failed to load User Management</div> })));
const VendorApplicationManagement = React.lazy(() => import('./VendorApplicationManagement').catch(() => ({ default: () => <div>Failed to load Vendor Applications</div> })));
const ProductManagement = React.lazy(() => import('./ProductManagement').catch(() => ({ default: () => <div>Failed to load Product Management</div> })));
const OrderManagement = React.lazy(() => import('./OrderManagement').catch(() => ({ default: () => <div>Failed to load Order Management</div> })));
const SystemSettings = React.lazy(() => import('./SystemSettings').catch(() => ({ default: () => <div>Failed to load System Settings</div> })));
const PaymentManagement = React.lazy(() => import('./PaymentManagement').catch(() => ({ default: () => <div>Failed to load Payment Management</div> })));
const VendorAnalytics = React.lazy(() => import('./VendorAnalytics').catch(() => ({ default: () => <div>Failed to load Vendor Analytics</div> })));
const MultiVendorOrderView = React.lazy(() => import('./MultiVendorOrderView').catch(() => ({ default: () => <div>Failed to load Multi Vendor Orders</div> })));
const VendorCommissionManagement = React.lazy(() => import('./VendorCommissionManagement').catch(() => ({ default: () => <div>Failed to load Vendor Commission</div> })));
const RiderApplicationManagement = React.lazy(() => import('./RiderApplicationManagement').catch(() => ({ default: () => <div>Failed to load Rider Applications</div> })));
const CategoryManagement = React.lazy(() => import('./CategoryManagement').catch(() => ({ default: () => <div>Failed to load Category Management</div> })));
const DeliveryManagement = React.lazy(() => import('./DeliveryManagement').catch(() => ({ default: () => <div>Failed to load Delivery Management</div> })));
const ReviewManagement = React.lazy(() => import('./ReviewManagement').catch(() => ({ default: () => <div>Failed to load Review Management</div> })));
const AnalyticsDashboard = React.lazy(() => import('./AnalyticsDashboard').catch(() => ({ default: () => <div>Failed to load Analytics Dashboard</div> })));
const TestimonialManagement = React.lazy(() => import('./TestimonialManagement').catch(() => ({ default: () => <div>Failed to load Testimonial Management</div> })));

interface AdminDashboardProps {
  onNavigate: (page: string) => void;
  user?: any;
}

function AdminDashboardCore({ onNavigate, user: propUser }: AdminDashboardProps) {
  // Always call hooks in the same order
  const { user: contextUser, isLoading: authLoading, isAdmin } = useAuth();
  const { settings } = usePlatformSettings();
  
  // Determine user after hooks are called
  const user = useMemo(() => propUser || contextUser, [propUser, contextUser]);
  
  // Add debug log with proper object serialization
  useEffect(() => {
    const debugInfo = {
      mounted: true,
      isAdmin,
      userRole: user?.role,
      userId: user?.id
    };
    console.log('[ADMIN DASHBOARD]', JSON.stringify(debugInfo, null, 2));
  }, [isAdmin, user?.role, user?.id]);
  
  // One-time admin render sentinel
  useEffect(() => {
    console.log('[ADMIN DASHBOARD STABLE]');
  }, []);
  
  // State hooks - always called
  const [activeTab, setActiveTab] = useState('overview');
  const [platformStats, setPlatformStats] = useState<AnalyticsData | null>({
    totalUsers: 0,
    totalVendors: 0,
    totalRiders: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    pendingVendorApps: 0,
    pendingRiderApps: 0,
    totalProducts: 0,
    activeDeliveries: 0
  } as any);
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

  const initializeAdminDashboard = async () => {
    await Promise.all([
      fetchComprehensiveAnalytics(),
      fetchSecurityAlerts(),
      checkSystemHealth(),
      fetchRecentNotifications()
    ]);
  };

  const setupRealTimeUpdates = () => {
    if (!realTimeUpdates || !user?.id) return () => {};

    const unsubscribeNotifications = notificationService.subscribeToNotifications(user.id, (notification) => {
      setNotifications(prev => [notification.new, ...prev.slice(0, 9)]);
    });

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

    return () => {
      subscription.unsubscribe();
      if (unsubscribeNotifications) {
        unsubscribeNotifications();
      }
    };
  };

  const fetchComprehensiveAnalytics = async () => {
    setLoading(true);
    try {
      // Safe wrapper for queries that might fail
      const safe = (promise: Promise<any>) => 
        promise.catch(() => ({ data: [], error: null }));

      const { data: usersData } = await UserService.getAllUsers().catch(() => ({ data: [] }));
      const actualUsers = usersData || [];

      const [
        vendorsData,
        ridersData, 
        ordersData,
        paymentsData,
        vendorAppsData,
        riderAppsData,
        deliveriesData
      ] = await Promise.all([
        safe(supabase.from('users').select('*').eq('role', 'vendor')),
        safe(supabase.from('users').select('*').eq('role', 'rider')),
        safe(supabase.from('orders').select('*')),
        safe(supabase.from('payments').select('*').in('status', ['uploaded', 'pending'])),
        safe(supabase.from('vendor_applications').select('*')),  // Get ALL applications, not just pending
        safe(supabase.from('rider_applications').select('*').eq('status', 'pending')),
        safe(supabase.from('orders').select('*').in('status', ['out_for_delivery', 'ready_for_pickup']))
      ]);

      const productStats = await AdminProductService.getProductStats().catch(() => ({ total: 0 }));
      const totalRevenue = ordersData.data?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;
      const pendingVendorApps = vendorAppsData.data?.filter(app => app.status === 'pending').length || 0;

      // Always set stats, even if some queries failed
      setPlatformStats({
        totalUsers: actualUsers.length,
        totalVendors: vendorsData.data?.length || 0,
        totalRiders: ridersData.data?.length || 0,
        totalOrders: ordersData.data?.length || 0,
        totalRevenue,
        pendingPayments: paymentsData.data?.length || 0,
        pendingVendorApps,
        pendingRiderApps: riderAppsData.data?.length || 0,
        totalProducts: productStats.total,
        activeDeliveries: deliveriesData.data?.length || 0
      } as any);
    } catch (error) {
      // Even on complete failure, set empty stats so UI renders
      setPlatformStats({
        totalUsers: 0,
        totalVendors: 0,
        totalRiders: 0,
        totalOrders: 0,
        totalRevenue: 0,
        pendingPayments: 0,
        pendingVendorApps: 0,
        pendingRiderApps: 0,
        totalProducts: 0,
        activeDeliveries: 0
      } as any);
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

  useEffect(() => {
    if (user?.role === 'admin' || isAdmin) {
      initializeAdminDashboard();
      const cleanup = setupRealTimeUpdates();
      return cleanup;
    }
  }, [user?.id, isAdmin]);

  // SINGLE GUARD SECTION - ALL RETURNS HERE
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    onNavigate('auth');
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Please Login</h1>
          <p className="text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  if (user?.role !== 'admin' && !isAdmin) {
    switch (user.role) {
      case 'vendor':
        onNavigate('vendor-dashboard');
        break;
      case 'rider':
        onNavigate('rider-dashboard');
        break;
      case 'customer':
        onNavigate('customer-dashboard');
        break;
      default:
        onNavigate('home');
        break;
    }
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600">Redirecting...</p>
        </div>
      </div>
    );
  }

  // NO MORE RETURNS AFTER THIS POINT - STABLE COMPONENT TREE
  return (
    <div key={`admin-dashboard-${user?.id}`} className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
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
        <div className="bg-white/95 backdrop-blur-lg rounded-3xl border border-white/20 shadow-2xl shadow-slate-900/10 p-6 mb-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3, color: 'from-blue-600 to-blue-700' },
              { id: 'users', label: 'Users', icon: Users, color: 'from-purple-600 to-purple-700' },
              { id: 'vendors', label: 'Vendors', icon: Store, badge: platformStats?.pendingVendorApps, color: 'from-orange-600 to-orange-700' },
              { id: 'riders', label: 'Riders', icon: Truck, badge: platformStats?.pendingRiderApps, color: 'from-blue-600 to-blue-700' },
              { id: 'products', label: 'Products', icon: Package, color: 'from-indigo-600 to-indigo-700' },
              { id: 'categories', label: 'Categories', icon: Package, color: 'from-purple-600 to-purple-700' },
              { id: 'orders', label: 'Orders', icon: ShoppingCart, color: 'from-emerald-600 to-emerald-700' },
              { id: 'payments', label: 'Payments', icon: DollarSign, badge: platformStats?.pendingPayments, color: 'from-green-600 to-green-700' },
              { id: 'pay-mgmt', label: 'Pay-Mgmt', icon: CreditCard, color: 'from-teal-600 to-teal-700' },
              { id: 'v-analytics', label: 'V-Analytics', icon: TrendingUp, color: 'from-cyan-600 to-cyan-700' },
              { id: 'm-orders', label: 'M-Orders', icon: Eye, color: 'from-pink-600 to-pink-700' },
              { id: 'v-commission', label: 'V-Commission', icon: Percent, color: 'from-amber-600 to-amber-700' },
              { id: 'delivery', label: 'Delivery', icon: Truck, color: 'from-red-600 to-red-700' },
              { id: 'reviews', label: 'Reviews', icon: Star, color: 'from-yellow-600 to-yellow-700' },
              { id: 'analytics', label: 'Analytics', icon: BarChart, color: 'from-violet-600 to-violet-700' },
              { id: 'testimonials', label: 'Testimonials', icon: MessageSquare, color: 'from-rose-600 to-rose-700' },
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
          <div className="bg-white rounded-xl p-6 border">
            <h2 className="text-xl font-bold mb-4">Platform Overview</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <Users className="w-8 h-8 text-blue-600 mb-2" />
                <p className="text-2xl font-bold">{platformStats?.totalUsers || 0}</p>
                <p className="text-sm text-gray-600">Total Users</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <Store className="w-8 h-8 text-green-600 mb-2" />
                <p className="text-2xl font-bold">{platformStats?.totalVendors || 0}</p>
                <p className="text-sm text-gray-600">Vendors</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <ShoppingCart className="w-8 h-8 text-purple-600 mb-2" />
                <p className="text-2xl font-bold">{platformStats?.totalOrders || 0}</p>
                <p className="text-sm text-gray-600">Orders</p>
              </div>
              <div className="p-4 bg-yellow-50 rounded-lg">
                <DollarSign className="w-8 h-8 text-yellow-600 mb-2" />
                <p className="text-2xl font-bold">{formatPrice(platformStats?.totalRevenue || 0)}</p>
                <p className="text-sm text-gray-600">Revenue</p>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <PaymentVerification onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'users' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <UserManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'vendors' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <VendorApplicationManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'riders' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <RiderApplicationManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'categories' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <CategoryManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'products' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <ProductManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'orders' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <OrderManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'settings' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <SystemSettings onNavigate={onNavigate} onSendNotification={sendSystemNotification} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'pay-mgmt' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <PaymentManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'v-analytics' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <VendorAnalytics onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'm-orders' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <MultiVendorOrderView onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'v-commission' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <VendorCommissionManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'delivery' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <DeliveryManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'reviews' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <ReviewManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'analytics' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <AnalyticsDashboard onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}

        {activeTab === 'testimonials' && (
          <ComponentErrorBoundary>
            <Suspense fallback={<div className="p-6">Loading...</div>}>
              <TestimonialManagement onNavigate={onNavigate} />
            </Suspense>
          </ComponentErrorBoundary>
        )}
      </div>
    </div>
  );
}

// Main export with error boundary
export default function AdminDashboard(props: AdminDashboardProps) {
  return (
    <ComponentErrorBoundary
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Admin Dashboard Error</h1>
            <p className="text-gray-600 mb-4">Something went wrong loading the admin dashboard.</p>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Reload Page
            </button>
          </div>
        </div>
      }
    >
      <AdminDashboardCore {...props} />
    </ComponentErrorBoundary>
  );
}