import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../lib/notifications';
import { errorHandler } from '../../lib/errorHandler';
import { sanitize } from '../../lib/sanitize';
import { Package, Clock, CheckCircle, Truck, AlertCircle, Eye, Edit, Filter, Search, Calendar, Download, RefreshCw, Check, X, User, Phone, MapPin, DollarSign, Store, Send } from 'lucide-react';
interface Order {
  id: string;
  order_number: string;
  user_id: string;
  status: string;
  total: number;
  subtotal: number;
  delivery_fee: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  delivery_notes: string;
  created_at: string;
  updated_at: string;
  vendor: { business_name: string };
  items: Array<{ product_name: string; quantity: number; unit_price: number; total_price: number }>;
  payment?: { status: string; payment_method: string; proof_image_url: string }[];
}
export default function OrderManagement({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [vendorGrouping, setVendorGrouping] = useState(false);
  useEffect(() => {
    fetchOrders();
    setupRealTimeUpdates();
  }, [filter, searchTerm, dateFilter, monthFilter, yearFilter]);
  const fetchOrders = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('orders')
        .select(`
          *,
          vendor:vendor_profiles(business_name),
          rider:rider_profiles(id, user_id, users(full_name, phone)),
          items:order_items(
            product_name, 
            quantity, 
            unit_price, 
            total_price,
            selected_image_id,
            selected_image:product_images(image_url, alt_text, brand, color, type)
          ),
          payments(status, payment_method, proof_image_url)
        `)
        .order('created_at', { ascending: false });
      // Status filter
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }
      // Search filter (order number, customer name, phone)
      if (searchTerm) {
        query = query.or(`order_number.ilike.%${searchTerm}%,customer_name.ilike.%${searchTerm}%,customer_phone.ilike.%${searchTerm}%`);
      }
      // Date filters
      if (dateFilter) {
        const startDate = new Date(dateFilter);
        const endDate = new Date(dateFilter);
        endDate.setDate(endDate.getDate() + 1);
        query = query.gte('created_at', startDate.toISOString()).lt('created_at', endDate.toISOString());
      }
      if (monthFilter) {
        const [year, month] = monthFilter.split('-');
        const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
        const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59);
        query = query.gte('created_at', startDate.toISOString()).lte('created_at', endDate.toISOString());
      }
      if (yearFilter) {
        const startDate = new Date(parseInt(yearFilter), 0, 1);
        const endDate = new Date(parseInt(yearFilter), 11, 31, 23, 59, 59);
        query = query.gte('created_at', startDate.toISOString()).lte('created_at', endDate.toISOString());
      }
      const { data } = await query;
      setOrders(data || []);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchOrders');
    } finally {
      setLoading(false);
    }
  };
  const refreshData = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  };
  const setupRealTimeUpdates = () => {
    const subscription = supabase
      .channel('orders-updates')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'orders'
      }, () => {
        fetchOrders();
      })
      .subscribe();
    return () => subscription.unsubscribe();
  };
  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      const { error } = await supabase.rpc('update_order_status', {
        order_id: orderId,
        new_status: newStatus,
        notes: `Status updated by admin to ${newStatus}`
      });
      if (error) throw error;
      fetchOrders();
    } catch (error) {
      await errorHandler.handleApiError(error, 'updateOrderStatus');
    }
  };
  const approveOrder = async (orderId: string) => {
    await updateOrderStatus(orderId, 'confirmed');
  };
  const rejectOrder = async (orderId: string) => {
    if (window.confirm('Are you sure you want to reject this order? This action cannot be undone.')) {
      await updateOrderStatus(orderId, 'cancelled');
    }
  };
  const exportOrders = () => {
    const csvContent = [
      ['Order Number', 'Customer', 'Phone', 'Status', 'Total', 'Date', 'Items'].join(','),
      ...orders.map(order => [
        order.order_number,
        order.customer_name,
        order.customer_phone,
        order.status,
        order.total,
        new Date(order.created_at).toLocaleDateString(),
        order.items.map(item => `${item.product_name} x${item.quantity}`).join('; ')
      ].join(','))
    ].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const clearFilters = () => {
    setFilter('all');
    setSearchTerm('');
    setDateFilter('');
    setMonthFilter('');
    setYearFilter('');
  };
  const resendOrderNotification = async (orderId: string) => {
    try {
      const result = await notificationService.resendOrderNotification(orderId);
      if (result.success) {
        alert('Notification resent successfully!');
      } else {
        alert(`Failed to resend notification: ${result.message}`);
      }
    } catch (error) {
      await errorHandler.handleApiError(error, 'resendOrderNotification');
    }
  };
  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      processing: 'bg-purple-100 text-purple-800',
      ready_for_pickup: 'bg-orange-100 text-orange-800',
      out_for_delivery: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };
  const getStatusIcon = (status: string) => {
    const icons = {
      pending: <Clock className="w-4 h-4" />,
      confirmed: <CheckCircle className="w-4 h-4" />,
      processing: <Package className="w-4 h-4" />,
      ready_for_pickup: <Package className="w-4 h-4" />,
      out_for_delivery: <Truck className="w-4 h-4" />,
      delivered: <CheckCircle className="w-4 h-4" />,
      cancelled: <AlertCircle className="w-4 h-4" />
    };
    return icons[status as keyof typeof icons] || <Clock className="w-4 h-4" />;
  };
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-lg">Loading orders...</div>
      </div>
    );
  }
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Order Management</h1>
          <p className="text-gray-500">{orders.length} orders found</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            Filters
          </button>
          <button
            onClick={() => setVendorGrouping(!vendorGrouping)}
            className={`px-4 py-2 rounded-lg flex items-center gap-2 transition ${
              vendorGrouping ? 'bg-purple-600 text-white' : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
          >
            <Store className="w-4 h-4" />
            {vendorGrouping ? 'List View' : 'Vendor Groups'}
          </button>
          <button
            onClick={refreshData}
            disabled={refreshing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={exportOrders}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>
      {/* Filters */}
      {showFilters && (
        <div className="bg-white rounded-lg border p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Order #, customer name, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            {/* Date Filter */}
            <div>
              <label className="block text-sm font-medium mb-1">Specific Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {/* Month Filter */}
            <div>
              <label className="block text-sm font-medium mb-1">Month</label>
              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {/* Year Filter */}
            <div>
              <label className="block text-sm font-medium mb-1">Year</label>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Years</option>
                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
          </div>
          {/* Status Filters */}
          <div className="flex flex-wrap gap-2 mb-4">
            {['all', 'pending', 'confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                  filter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {status.replace(/_/g, ' ').toUpperCase()}
              </button>
            ))}
          </div>
          <button
            onClick={clearFilters}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
          >
            Clear All Filters
          </button>
        </div>
      )}
      {/* Orders List */}
      {vendorGrouping ? (
        <VendorGroupedOrders 
          orders={orders}
          onSelectOrder={setSelectedOrder}
          onApproveOrder={approveOrder}
          onRejectOrder={rejectOrder}
          onUpdateStatus={updateOrderStatus}
          formatPrice={formatPrice}
          getStatusColor={getStatusColor}
          getStatusIcon={getStatusIcon}
        />
      ) : (
        <div className="grid gap-4">
          {orders.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No orders found matching your criteria.
            </div>
          ) : (
            orders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg border p-6 hover:shadow-md transition">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                {/* Order Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">#{order.order_number}</h3>
                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      {order.status.replace(/_/g, ' ').toUpperCase()}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span>{String(order.customer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span>{String(order.customer_phone || '').replace(/[<>&"']/g, '').substring(0, 20)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span>{new Date(order.created_at).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold text-green-600">{formatPrice(order.total)}</span>
                    </div>
                    {order.rider?.users?.full_name && (
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-gray-400" />
                        <span>Rider: {String(order.rider.users.full_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</span>
                      </div>
                    )}
                  </div>
                  {/* Items Preview */}
                  <div className="mt-3">
                    <p className="text-sm text-gray-500 mb-1">Items ({order.items.length}):</p>
                    <div className="text-sm text-gray-700">
                      {order.items.slice(0, 2).map((item, i) => (
                        <span key={i}>
                          {String(item.product_name || '').replace(/[<>&"']/g, '').substring(0, 50)} x{item.quantity}
                          {i < Math.min(order.items.length, 2) - 1 && ', '}
                        </span>
                      ))}
                      {order.items.length > 2 && (
                        <span className="text-gray-500"> +{order.items.length - 2} more</span>
                      )}
                    </div>
                  </div>
                </div>
                {/* Actions */}
                <div className="flex flex-col gap-2 min-w-[200px]">
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      onClick={() => resendOrderNotification(order.id)}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Resend Notification
                    </button>
                  )}
                  {order.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => approveOrder(order.id)}
                        className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-1"
                      >
                        <Check className="w-4 h-4" />
                        Approve
                      </button>
                      <button
                        onClick={() => rejectOrder(order.id)}
                        className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center gap-1"
                      >
                        <X className="w-4 h-4" />
                        Reject
                      </button>
                    </div>
                  )}
                  {order.status === 'confirmed' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'processing')}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                    >
                      Start Processing
                    </button>
                  )}
                  {order.status === 'processing' && (
                    <>
                      <button
                        onClick={() => updateOrderStatus(order.id, 'ready_for_pickup')}
                        className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                      >
                        Ready for Pickup
                      </button>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                      >
                        Assign Rider
                      </button>
                    </>
                  )}
                  {order.status === 'ready_for_pickup' && (
                    <>
                      <button
                        onClick={() => updateOrderStatus(order.id, 'out_for_delivery')}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                      >
                        Out for Delivery
                      </button>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                      >
                        Assign Rider
                      </button>
                    </>
                  )}
                  {order.status === 'out_for_delivery' && (
                    <button
                      onClick={() => updateOrderStatus(order.id, 'delivered')}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            </div>
            ))
          )}
        </div>
      )}
      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal 
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdateStatus={updateOrderStatus}
          onApprove={approveOrder}
          onReject={rejectOrder}
        />
      )}
    </div>
  );
}
function OrderDetailsModal({ order, onClose, onUpdateStatus, onApprove, onReject }: any) {
  const [updating, setUpdating] = useState(false);
  const [riders, setRiders] = useState<any[]>([]);
  const [selectedRider, setSelectedRider] = useState('');
  const [showRiderAssignment, setShowRiderAssignment] = useState(false);
  useEffect(() => {
    fetchAvailableRiders();
  }, []);
  const fetchAvailableRiders = async () => {
    try {
      // First, auto-sync rider profiles for users with rider role
      const { data: riderUsers, error: userError } = await supabase
        .from('users')
        .select('id, full_name, phone, email')
        .eq('role', 'rider');
      if (!userError && riderUsers && riderUsers.length > 0) {
        // Sync profiles for each rider user
        for (const user of riderUsers) {
          try {
            await supabase.rpc('sync_rider_profile', {
              p_user_id: user.id
            });
          } catch (syncError) {
            console.warn(`Failed to sync profile for ${user.full_name}:`, syncError);
          }
        }
      }
      // Get rider profiles
      const { data: profiles, error: profileError } = await supabase
        .from('rider_profiles')
        .select('id, user_id, vehicle_type, availability');
      if (profileError) {
        console.error('Error fetching rider profiles:', profileError);
        setRiders([]);
        return;
      }
      if (!profiles || profiles.length === 0) {
        setRiders([]);
        return;
      }
      // Get unique user IDs from profiles
      const userIds = [...new Set(profiles.map(p => p.user_id).filter(Boolean))];
      if (userIds.length === 0) {
        setRiders([]);
        return;
      }
      // Get user data for all rider user IDs
      const { data: users, error: usersError } = await supabase
        .from('users')
        .select('id, full_name, phone, email')
        .in('id', userIds);
      if (usersError) {
        console.error('Error fetching users:', usersError);
      }
      // Create user lookup map
      const userMap = new Map();
      (users || []).forEach(user => {
        userMap.set(user.id, user);
      });
      // If no users found, use rider users as fallback
      if (users?.length === 0 && riderUsers?.length > 0) {
        riderUsers.forEach(user => {
          userMap.set(user.id, user);
        });
      }
      // Map profiles to riders with user data
      const riders = profiles.map((profile, index) => {
        const user = userMap.get(profile.user_id);
        // Use the actual rider user data we found earlier
        const riderUser = riderUsers && riderUsers.length > index ? riderUsers[index] : (riderUsers && riderUsers[0]);
        // For production: show actual names with proper fallbacks
        let displayName = user?.full_name || riderUser?.full_name;
        // If no name found, create a meaningful identifier
        if (!displayName) {
          displayName = `Rider Profile ${profile.id.slice(-4).toUpperCase()}`;
        }
        const displayPhone = user?.phone || riderUser?.phone || 'Phone not set';
        return {
          id: profile.id,
          user_id: profile.user_id,
          full_name: displayName,
          phone: displayPhone,
          email: user?.email || riderUser?.email || '',
          vehicle_type: profile.vehicle_type || 'motorcycle',
          availability: profile.availability || 'available'
        };
      });
      setRiders(riders);
    } catch (err) {
      console.error('Exception fetching riders:', err);
      setRiders([]);
    }
  };
  const assignRider = async () => {
    if (!selectedRider) {
      alert('Please select a rider first');
      return;
    }
    setUpdating(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ rider_id: selectedRider })
        .eq('id', order.id)
        .select('id, rider_id, order_number');
      if (error) {
        console.error('Assignment error:', error);
        throw error;
      }
      alert('Rider assigned successfully!');
      setShowRiderAssignment(false);
      setSelectedRider('');
      onClose();
      // Refresh the page to show updated data
      window.location.reload();
    } catch (error) {
      console.error('Error assigning rider:', error);
      alert(`Failed to assign rider: ${error.message || 'Unknown error'}`);
    } finally {
      setUpdating(false);
    }
  };
  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    await onUpdateStatus(order.id, newStatus);
    setUpdating(false);
  };
  const handleApprove = async () => {
    setUpdating(true);
    await onApprove(order.id);
    setUpdating(false);
  };
  const handleReject = async () => {
    setUpdating(true);
    await onReject(order.id);
    setUpdating(false);
  };
  const formatPrice = (price: number) => {
    if (!price || isNaN(price)) return '0 RWF';
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Order Details</h2>
            <p className="text-gray-500">#{order.order_number}</p>
          </div>
          <button 
            onClick={onClose} 
            className="text-gray-500 hover:text-gray-700 p-2"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="p-6 space-y-6">
          {/* Status and Actions */}
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-semibold mb-2">Order Status</h3>
              <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium ${order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                order.status === 'confirmed' ? 'bg-blue-100 text-blue-800' :
                order.status === 'processing' ? 'bg-purple-100 text-purple-800' :
                order.status === 'ready_for_pickup' ? 'bg-orange-100 text-orange-800' :
                order.status === 'out_for_delivery' ? 'bg-indigo-100 text-indigo-800' :
                order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                'bg-red-100 text-red-800'}`}>
                {order.status === 'pending' ? <Clock className="w-4 h-4" /> :
                 order.status === 'confirmed' ? <CheckCircle className="w-4 h-4" /> :
                 order.status === 'processing' ? <Package className="w-4 h-4" /> :
                 order.status === 'ready_for_pickup' ? <Package className="w-4 h-4" /> :
                 order.status === 'out_for_delivery' ? <Truck className="w-4 h-4" /> :
                 order.status === 'delivered' ? <CheckCircle className="w-4 h-4" /> :
                 <AlertCircle className="w-4 h-4" />}
                {order.status.replace(/_/g, ' ').toUpperCase()}
              </div>
              </div>
              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2">
                {order.status === 'pending' && (
                  <>
                    <button
                      onClick={handleApprove}
                      disabled={updating}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      Approve Order
                    </button>
                    <button
                      onClick={handleReject}
                      disabled={updating}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      Reject Order
                    </button>
                  </>
                )}
                {order.status === 'confirmed' && (
                  <button
                    onClick={() => handleStatusUpdate('processing')}
                    disabled={updating}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                  >
                    Start Processing
                  </button>
                )}
                {order.status === 'processing' && (
                  <>
                    <button
                      onClick={() => handleStatusUpdate('ready_for_pickup')}
                      disabled={updating}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50"
                    >
                      Ready for Pickup
                    </button>
                    <button
                      onClick={() => setShowRiderAssignment(true)}
                      disabled={updating}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                    >
                      Assign Rider
                    </button>
                  </>
                )}
                {order.status === 'ready_for_pickup' && (
                  <>
                    <button
                      onClick={() => handleStatusUpdate('out_for_delivery')}
                      disabled={updating}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Out for Delivery
                    </button>
                    <button
                      onClick={() => setShowRiderAssignment(true)}
                      disabled={updating}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
                    >
                      Assign Rider
                    </button>
                  </>
                )}
                {order.status === 'out_for_delivery' && (
                  <button
                    onClick={() => handleStatusUpdate('delivered')}
                    disabled={updating}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    Mark Delivered
                  </button>
                )}
              </div>
            </div>
          </div>
          {/* Customer and Delivery Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Customer Information
              </h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Name:</span>
                  <p className="font-medium">{String(order.customer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                </div>
                <div>
                  <span className="text-gray-500">Phone:</span>
                  <p className="font-medium">{String(order.customer_phone || '').replace(/[<>&"']/g, '').substring(0, 20)}</p>
                </div>
                {order.customer_email && (
                  <div>
                    <span className="text-gray-500">Email:</span>
                    <p className="font-medium">{String(order.customer_email || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="bg-white border rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-green-600" />
                Delivery Information
              </h3>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-gray-500">Address:</span>
                  <p className="font-medium">{String(order.delivery_address || '').replace(/[<>&"']/g, '').substring(0, 200)}</p>
                </div>
                {order.delivery_notes && (
                  <div>
                    <span className="text-gray-500">Notes:</span>
                    <p className="font-medium">{String(order.delivery_notes || '').replace(/[<>&"']/g, '').substring(0, 200)}</p>
                  </div>
                )}
                {order.rider?.users?.full_name && (
                  <div>
                    <span className="text-gray-500">Assigned Rider:</span>
                    <p className="font-medium">{String(order.rider.users.full_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                  </div>
                )}
                {order.delivery_photo_url && (
                  <div>
                    <span className="text-gray-500">Delivery Photo:</span>
                    <img 
                      src={order.delivery_photo_url} 
                      alt="Delivery confirmation" 
                      className="mt-2 max-w-xs rounded-lg border cursor-pointer"
                      onClick={() => window.open(order.delivery_photo_url, '_blank')}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
          {/* Order Timeline */}
          <div className="bg-white border rounded-lg p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              Order Timeline
            </h3>
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-gray-500">Created:</span>
                <p className="font-medium">{new Date(order.created_at).toLocaleString()}</p>
              </div>
              <div>
                <span className="text-gray-500">Last Updated:</span>
                <p className="font-medium">{new Date(order.updated_at).toLocaleString()}</p>
              </div>
            </div>
          </div>
          {/* Payment Information */}
          {order.payments && order.payments.length > 0 && (
            <div className="bg-white border rounded-lg p-4">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-green-600" />
                Payment Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Method:</span>
                  <p className="font-medium">{order.payments[0].payment_method?.replace('_', ' ').toUpperCase()}</p>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>
                  <p className={`font-medium ${
                    order.payments[0].status === 'verified' ? 'text-green-600' :
                    order.payments[0].status === 'uploaded' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {order.payments[0].status?.toUpperCase()}
                  </p>
                </div>
              </div>
              {order.payments[0].proof_image_url && (
                <div className="mt-3">
                  <span className="text-gray-500 text-sm">Payment Proof:</span>
                  <div className="mt-2">
                    <img 
                      src={order.payments[0].proof_image_url} 
                      alt="Payment proof" 
                      className="max-w-xs rounded-lg border cursor-pointer hover:shadow-lg transition"
                      onClick={() => window.open(order.payments[0].proof_image_url, '_blank')}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const fallback = document.createElement('div');
                        fallback.className = 'p-4 bg-gray-100 rounded-lg border text-center text-gray-500';
                        fallback.innerHTML = 'Image not available<br><a href="' + order.payments[0].proof_image_url + '" target="_blank" class="text-blue-600 hover:underline">View original link</a>';
                        target.parentNode?.appendChild(fallback);
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Order Items */}
          <div className="bg-white border rounded-lg p-4">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Package className="w-5 h-5 text-indigo-600" />
              Order Items
            </h3>
            <div className="space-y-3">
              {order.items.map((item: any, i: number) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  {item.selected_image && (
                    <div className="relative">
                      <img 
                        src={item.selected_image.image_url} 
                        alt={item.selected_image.alt_text || item.product_name}
                        className="w-12 h-12 object-cover rounded-lg border"
                      />
                      <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs px-1 rounded">
                        ✓
                      </div>
                    </div>
                  )}
                  <div className="flex-1">
                    <p className="font-medium">{String(item.product_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                    {item.selected_image && (
                      <p className="text-xs text-green-600">
                        Selected: {String(item.selected_image.alt_text || 'Custom image').replace(/[<>&"']/g, '').substring(0, 50)}
                        {item.selected_image.brand && ` • ${String(item.selected_image.brand).replace(/[<>&"']/g, '').substring(0, 30)}`}
                        {item.selected_image.color && ` • ${String(item.selected_image.color).replace(/[<>&"']/g, '').substring(0, 20)}`}
                      </p>
                    )}
                    <p className="text-sm text-gray-500">
                      {formatPrice(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold">{formatPrice(item.total_price || item.unit_price * item.quantity)}</p>
                </div>
              ))}
            </div>
            {/* Order Summary */}
            <div className="mt-4 pt-4 border-t space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Subtotal:</span>
                <span>{formatPrice(order.subtotal || order.total - (order.delivery_fee || 0))}</span>
              </div>
              {order.delivery_fee > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Delivery Fee:</span>
                  <span>{formatPrice(order.delivery_fee)}</span>
                </div>
              )}
              <div className="flex justify-between items-center font-bold text-lg pt-2 border-t">
                <span>Total:</span>
                <span className="text-green-600">{formatPrice(order.total || 0)}</span>
              </div>
            </div>
          </div>
          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
      {/* Rider Assignment Modal */}
      {showRiderAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">Assign Rider</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2">Select Rider</label>
              <select
                value={selectedRider}
                onChange={(e) => setSelectedRider(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Choose a rider...</option>
                {riders.length === 0 ? (
                  <option disabled>No riders available</option>
                ) : (
                  riders.map(rider => (
                    <option key={rider.id} value={rider.id}>
                      {String(rider.full_name || '').replace(/[<>&"']/g, '').substring(0, 50)} - {String(rider.phone || '').replace(/[<>&"']/g, '').substring(0, 20)}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRiderAssignment(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={assignRider}
                disabled={!selectedRider || updating}
                className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {updating ? 'Assigning...' : 'Assign'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// Vendor Grouped Orders Component
function VendorGroupedOrders({ orders, onSelectOrder, onApproveOrder, onRejectOrder, onUpdateStatus, formatPrice, getStatusColor, getStatusIcon }: any) {
  // Group orders by vendor
  const vendorGroups = orders.reduce((groups: any, order: any) => {
    const vendorKey = order.vendor?.business_name || 'Platform Orders';
    if (!groups[vendorKey]) {
      groups[vendorKey] = {
        vendor_name: vendorKey,
        vendor_id: order.vendor_id,
        orders: [],
        total_orders: 0,
        total_revenue: 0
      };
    }
    groups[vendorKey].orders.push(order);
    groups[vendorKey].total_orders += 1;
    groups[vendorKey].total_revenue += order.total || 0;
    return groups;
  }, {});
  const vendorGroupsArray = Object.values(vendorGroups);
  return (
    <div className="space-y-6">
      {vendorGroupsArray.map((group: any) => (
        <div key={group.vendor_name} className="bg-white rounded-lg border shadow-sm">
          {/* Vendor Header */}
          <div className="px-6 py-4 border-b bg-gray-50 rounded-t-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${group.vendor_id ? 'bg-blue-100' : 'bg-green-100'}`}>
                  {group.vendor_id ? (
                    <Store className="w-6 h-6 text-blue-600" />
                  ) : (
                    <Package className="w-6 h-6 text-green-600" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{group.vendor_name}</h3>
                  <p className="text-sm text-gray-600">
                    {group.total_orders} orders • {formatPrice(group.total_revenue)} revenue
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                group.vendor_id ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
              }`}>
                {group.vendor_id ? 'Vendor' : 'Platform'}
              </span>
            </div>
          </div>
          {/* Orders in this vendor group */}
          <div className="divide-y">
            {group.orders.map((order: any) => (
              <div key={order.id} className="p-6 hover:bg-gray-50">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* Order Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-semibold text-lg">#{order.order_number}</h4>
                      <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                        {getStatusIcon(order.status)}
                        {order.status.replace(/_/g, ' ').toUpperCase()}
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span>{String(order.customer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span>{String(order.customer_phone || '').replace(/[<>&"']/g, '').substring(0, 20)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span>{new Date(order.created_at).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-gray-400" />
                        <span className="font-semibold text-green-600">{formatPrice(order.total)}</span>
                      </div>
                    </div>
                    {/* Items Preview */}
                    <div className="mt-3">
                      <p className="text-sm text-gray-500 mb-1">Items ({order.items?.length || 0}):</p>
                      <div className="text-sm text-gray-700">
                        {order.items?.slice(0, 2).map((item: any, i: number) => (
                          <span key={i}>
                            {item.product_name} x{item.quantity}
                            {i < Math.min(order.items.length, 2) - 1 && ', '}
                          </span>
                        ))}
                        {order.items?.length > 2 && (
                          <span className="text-gray-500"> +{order.items.length - 2} more</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {/* Actions */}
                  <div className="flex flex-col gap-2 min-w-[200px]">
                    <button
                      onClick={() => onSelectOrder(order)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      View Details
                    </button>
                    {order.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => onApproveOrder(order.id)}
                          className="flex-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center justify-center gap-1"
                        >
                          <Check className="w-4 h-4" />
                          Approve
                        </button>
                        <button
                          onClick={() => onRejectOrder(order.id)}
                          className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center justify-center gap-1"
                        >
                          <X className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {vendorGroupsArray.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No orders found matching your criteria.
        </div>
      )}
    </div>
  );
}