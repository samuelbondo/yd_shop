import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { notificationService } from '../../lib/notifications';
import { EscrowService } from '../../lib/escrowService';
import { sanitize } from '../../lib/sanitize';
import { MapPin, Camera, CheckCircle, Clock, Package, Truck, User, Phone, DollarSign, RefreshCw, AlertCircle } from 'lucide-react';
interface Delivery {
  id: string;
  order_number: string;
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
  items: Array<{ 
    product_name: string; 
    quantity: number; 
    unit_price: number; 
    total_price: number;
    selected_image_id?: string;
    selected_image?: { image_url: string; alt_text: string; brand?: string; color?: string; type?: string };
  }>;
  vendor?: { business_name: string };
  rider?: { user: { full_name: string } };
}
interface DeliveryManagementProps {
  onNavigate: (page: string) => void;
}
export default function DeliveryManagement({ onNavigate }: DeliveryManagementProps) {
  // ✅ ALL HOOKS AT THE TOP - BEFORE ANY RETURNS
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [availableRequests, setAvailableRequests] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // ✅ EFFECTS AFTER HOOKS
  useEffect(() => {
    fetchDeliveries();
    setupRealTimeUpdates();
  }, []);

  // ✅ FUNCTIONS AFTER HOOKS
  const fetchDeliveries = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (user.role === 'admin') {
        // Admin can see all deliveries
        const { data } = await supabase
          .from('orders')
          .select(`
            *,
            vendor:vendor_profiles(business_name),
            rider:rider_profiles(user:users(full_name)),
            items:order_items(
              product_name, 
              quantity, 
              unit_price, 
              total_price,
              selected_image_id,
              selected_image:product_images(image_url, alt_text, brand, color, type)
            )
          `)
          .in('status', ['ready_for_pickup', 'out_for_delivery', 'delivered'])
          .order('created_at', { ascending: false });
        setDeliveries(data || []);
      } else if (user.role === 'rider') {
        // Get rider profile
        const { data: riderProfile } = await supabase
          .from('rider_profiles')
          .select('id')
          .eq('user_id', user.id)
          .single();
        if (riderProfile) {
          // Fetch assigned deliveries
          const { data: assignedDeliveries } = await supabase
            .from('orders')
            .select(`
              *,
              vendor:vendor_profiles(business_name),
              items:order_items(
                product_name, 
                quantity, 
                unit_price, 
                total_price,
                selected_image_id,
                selected_image:product_images(image_url, alt_text, brand, color, type)
              )
            `)
            .eq('rider_id', riderProfile.id)
            .in('status', ['ready_for_pickup', 'out_for_delivery'])
            .order('created_at', { ascending: false });
          // Fetch available delivery requests (ready_for_pickup without rider)
          const { data: availableDeliveries } = await supabase
            .from('orders')
            .select(`
              *,
              vendor:vendor_profiles(business_name),
              items:order_items(
                product_name, 
                quantity, 
                unit_price, 
                total_price,
                selected_image_id,
                selected_image:product_images(image_url, alt_text, brand, color, type)
              )
            `)
            .eq('status', 'ready_for_pickup')
            .is('rider_id', null)
            .order('created_at', { ascending: false });
          setDeliveries(assignedDeliveries || []);
          setAvailableRequests(availableDeliveries || []);
        }
      }
    } catch (error) {
      console.error('Error fetching deliveries:', error);
    } finally {
      setLoading(false);
    }
  };
  const refreshData = async () => {
    setRefreshing(true);
    await fetchDeliveries();
    setRefreshing(false);
  };
  const setupRealTimeUpdates = () => {
    const subscription = supabase
      .channel('delivery-updates')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'orders'
      }, () => {
        fetchDeliveries();
      })
      .subscribe();
    return () => subscription.unsubscribe();
  };
  const updateDeliveryStatus = async (orderId: string, newStatus: string) => {
    try {
      // Use the same RPC function as admin for consistency
      const { error } = await supabase.rpc('update_order_status', {
        order_id: orderId,
        new_status: newStatus,
        notes: `Status updated by rider ${user?.full_name} to ${newStatus}`
      });
      if (error) throw error;
      // Send notification to admin and customer
      if (user?.id) {
        // Get order details for notification
        const { data: orderData } = await supabase
          .from('orders')
          .select('order_number, customer_name, user_id')
          .eq('id', orderId)
          .single();
        // Notify admin
        await notificationService.sendNotification({
          user_id: 'admin',
          title: 'Delivery Status Updated',
          message: `Order #${orderData?.order_number} status changed to ${newStatus} by rider ${user.full_name}`,
          type: 'delivery_update'
        });
        // Notify customer
        if (orderData?.user_id) {
          const statusMessages = {
            'out_for_delivery': 'Your order is now out for delivery! The rider is on the way.',
            'delivered': 'Your order has been successfully delivered. Thank you for shopping with us!'
          };
          await notificationService.sendNotification({
            user_id: orderData.user_id,
            title: 'Order Status Update',
            message: statusMessages[newStatus as keyof typeof statusMessages] || `Your order status has been updated to ${newStatus}`,
            type: 'order_update'
          });
        }
      }
      // Release escrow payment on delivery confirmation
      if (newStatus === 'delivered') {
        await EscrowService.releasePayment(orderId, 'delivery_confirmed');
      }
      await fetchDeliveries();
      setSelectedDelivery(null);
    } catch (error) {
      console.error('Error updating delivery status:', error);
      alert('Error updating delivery status. Please try again.');
    }
  };
  const acceptDelivery = async (orderId: string) => {
    try {
      const { data: riderProfile } = await supabase
        .from('rider_profiles')
        .select('id')
        .eq('user_id', user?.id)
        .single();
      if (!riderProfile) throw new Error('Rider profile not found');
      const { error } = await supabase
        .from('orders')
        .update({ rider_id: riderProfile.id })
        .eq('id', orderId);
      if (error) throw error;
      // Notify admin of delivery acceptance
      await notificationService.sendNotification({
        user_id: 'admin',
        title: 'Delivery Accepted',
        message: `Rider ${user?.full_name} accepted delivery for order #${orderId.slice(-8)}`,
        type: 'delivery_accepted'
      });
      // Notify customer of rider assignment
      const { data: orderData } = await supabase
        .from('orders')
        .select('order_number, user_id')
        .eq('id', orderId)
        .single();
      if (orderData?.user_id) {
        await notificationService.sendNotification({
          user_id: orderData.user_id,
          title: 'Rider Assigned',
          message: `Great news! Rider ${user?.full_name} has been assigned to your order #${orderData.order_number}`,
          type: 'rider_assigned'
        });
      }
      await fetchDeliveries();
    } catch (error) {
      console.error('Error accepting delivery:', error);
      alert('Error accepting delivery. Please try again.');
    }
  };
  const uploadDeliveryPhoto = async (orderId: string, file: File) => {
    try {
      setUploadingPhoto(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${orderId}-delivery-${Date.now()}.${fileExt}`;
      const filePath = `delivery-photos/${fileName}`;
      const { error: uploadError } = await supabase.storage
        .from('delivery-photos')
        .upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data } = supabase.storage
        .from('delivery-photos')
        .getPublicUrl(filePath);
      const { error: updateError } = await supabase
        .from('orders')
        .update({ delivery_photo_url: data.publicUrl })
        .eq('id', orderId);
      if (updateError) throw updateError;
      // Notify admin of photo upload
      await notificationService.sendNotification({
        user_id: 'admin',
        title: 'Delivery Photo Uploaded',
        message: `Rider ${user?.full_name} uploaded delivery confirmation photo for order #${orderId.slice(-8)}`,
        type: 'delivery_photo'
      });
      // Notify customer of photo upload
      const { data: orderData } = await supabase
        .from('orders')
        .select('order_number, user_id')
        .eq('id', orderId)
        .single();
      if (orderData?.user_id) {
        await notificationService.sendNotification({
          user_id: orderData.user_id,
          title: 'Delivery Photo Uploaded',
          message: `Your delivery photo has been uploaded for order #${orderData.order_number}. Your order will be marked as delivered shortly.`,
          type: 'delivery_photo_customer'
        });
      }
      await fetchDeliveries();
    } catch (error: any) {
      alert('Error uploading photo: ' + error.message);
    } finally {
      setUploadingPhoto(false);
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
    if (!price || isNaN(price)) return '0 RWF';
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };
  // Filter and sort deliveries
  const filteredDeliveries = deliveries.filter(delivery => {
    const matchesSearch = !searchTerm || 
      delivery.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      delivery.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      delivery.customer_phone.includes(searchTerm) ||
      delivery.delivery_address.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || delivery.status === statusFilter;
    const deliveryDate = new Date(delivery.created_at);
    const now = new Date();
    const matchesDate = dateFilter === 'all' || 
      (dateFilter === 'today' && deliveryDate.toDateString() === now.toDateString()) ||
      (dateFilter === 'week' && deliveryDate >= new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)) ||
      (dateFilter === 'month' && deliveryDate >= new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)) ||
      (dateFilter === 'year' && deliveryDate.getFullYear() === now.getFullYear());
    return matchesSearch && matchesStatus && matchesDate;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'newest': return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      case 'oldest': return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      case 'amount_high': return b.total - a.total;
      case 'amount_low': return a.total - b.total;
      case 'order_number': return a.order_number.localeCompare(b.order_number);
      case 'customer': return a.customer_name.localeCompare(b.customer_name);
      default: return 0;
    }
  });
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-lg">Loading deliveries...</div>
      </div>
    );
  }
  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold">Delivery Management</h1>
          <p className="text-gray-500">{filteredDeliveries.length} of {deliveries.length} deliveries</p>
        </div>
        <button
          onClick={refreshData}
          disabled={refreshing}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>
      {/* Filters */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search order #, customer, phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-3 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="ready_for_pickup">Ready for Pickup</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
          </select>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
            <option value="year">This Year</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="amount_high">Highest Amount</option>
            <option value="amount_low">Lowest Amount</option>
            <option value="order_number">Order Number</option>
            <option value="customer">Customer Name</option>
          </select>
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
              setDateFilter('all');
              setSortBy('newest');
            }}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
          >
            Clear Filters
          </button>
        </div>
      </div>
      {/* Available Delivery Requests */}
      {user?.role === 'rider' && availableRequests.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Available Delivery Requests</h2>
          <div className="grid gap-4">
            {availableRequests.map(request => (
              <div key={request.id} className="bg-blue-50 border border-blue-200 rounded-lg p-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">#{request.order_number}</h3>
                      <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm font-medium">
                        READY FOR PICKUP
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <span>{String(request.customer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        <span>{String(request.delivery_address || '').replace(/[<>&"']/g, '').substring(0, 200)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-gray-400" />
                        <span className="font-semibold text-green-600">{formatPrice(request.total)}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => acceptDelivery(request.id)}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                  >
                    Accept Delivery
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="grid gap-4">
        {filteredDeliveries.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {deliveries.length === 0 ? 'No deliveries assigned.' : 'No deliveries match your filters.'}
          </div>
        ) : (
          filteredDeliveries.map(delivery => (
            <div key={delivery.id} className="bg-white rounded-lg border p-6 hover:shadow-md transition">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                {/* Delivery Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg">#{delivery.order_number}</h3>
                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(delivery.status)}`}>
                      {getStatusIcon(delivery.status)}
                      {delivery.status.replace(/_/g, ' ').toUpperCase()}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400" />
                      <span>{String(delivery.customer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span>{String(delivery.customer_phone || '').replace(/[<>&"']/g, '').substring(0, 20)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span>{String(delivery.delivery_address || '').replace(/[<>&"']/g, '').substring(0, 200)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold text-green-600">{formatPrice(delivery.total)}</span>
                    </div>
                  </div>
                  {/* Items Preview */}
                  <div className="mt-3">
                    <p className="text-sm text-gray-500 mb-1">Items ({delivery.items?.length || 0}):</p>
                    <div className="text-sm text-gray-700">
                      {delivery.items?.slice(0, 2).map((item, i) => (
                        <span key={i}>
                          {String(item.product_name || '').replace(/[<>&"']/g, '').substring(0, 50)} x{item.quantity}
                          {i < Math.min(delivery.items.length, 2) - 1 && ', '}
                        </span>
                      ))}
                      {delivery.items?.length > 2 && (
                        <span className="text-gray-500"> +{delivery.items.length - 2} more</span>
                      )}
                    </div>
                  </div>
                </div>
                {/* Actions */}
                <div className="flex flex-col gap-2 min-w-[200px]">
                  <button
                    onClick={() => setSelectedDelivery(delivery)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2"
                  >
                    <MapPin className="w-4 h-4" />
                    View Details
                  </button>
                  {delivery.status === 'ready_for_pickup' && (
                    <button
                      onClick={() => updateDeliveryStatus(delivery.id, 'out_for_delivery')}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                    >
                      Mark Picked Up
                    </button>
                  )}
                  {delivery.status === 'out_for_delivery' && (
                    <button
                      onClick={() => updateDeliveryStatus(delivery.id, 'delivered')}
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
      {/* Delivery Details Modal */}
      {selectedDelivery && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">Delivery Details</h2>
                <p className="text-gray-500">#{selectedDelivery.order_number}</p>
              </div>
              <button 
                onClick={() => setSelectedDelivery(null)} 
                className="text-gray-500 hover:text-gray-700 p-2"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Status */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold mb-2">Delivery Status</h3>
                <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium ${getStatusColor(selectedDelivery.status)}`}>
                  {getStatusIcon(selectedDelivery.status)}
                  {selectedDelivery.status.replace(/_/g, ' ').toUpperCase()}
                </div>
              </div>
              {/* Customer Information */}
              <div className="bg-white border rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  Customer Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Name:</span>
                    <p className="font-medium">{selectedDelivery.customer_name}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Phone:</span>
                    <p className="font-medium">{selectedDelivery.customer_phone}</p>
                  </div>
                  {selectedDelivery.customer_email && (
                    <div>
                      <span className="text-gray-500">Email:</span>
                      <p className="font-medium">{selectedDelivery.customer_email}</p>
                    </div>
                  )}
                </div>
              </div>
              {/* Delivery Information */}
              <div className="bg-white border rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-green-600" />
                  Delivery Information
                </h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-gray-500">Address:</span>
                    <p className="font-medium">{selectedDelivery.delivery_address}</p>
                  </div>
                  {selectedDelivery.delivery_notes && (
                    <div>
                      <span className="text-gray-500">Notes:</span>
                      <p className="font-medium">{selectedDelivery.delivery_notes}</p>
                    </div>
                  )}
                </div>
              </div>
              {/* Order Items */}
              <div className="bg-white border rounded-lg p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Package className="w-5 h-5 text-indigo-600" />
                  Order Items
                </h3>
                <div className="space-y-3">
                  {selectedDelivery.items?.map((item, i) => (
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
                        <p className="font-medium">{item.product_name}</p>
                        {item.selected_image && (
                          <p className="text-xs text-green-600">
                            Customer selected: {item.selected_image.alt_text || 'Custom image'}
                            {item.selected_image.brand && ` • ${item.selected_image.brand}`}
                            {item.selected_image.color && ` • ${item.selected_image.color}`}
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
                    <span>{formatPrice(selectedDelivery.subtotal || selectedDelivery.total - (selectedDelivery.delivery_fee || 0))}</span>
                  </div>
                  {selectedDelivery.delivery_fee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Delivery Fee:</span>
                      <span>{formatPrice(selectedDelivery.delivery_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center font-bold text-lg pt-2 border-t">
                    <span>Total:</span>
                    <span className="text-green-600">{formatPrice(selectedDelivery.total)}</span>
                  </div>
                </div>
              </div>
              {/* Actions */}
              <div className="flex justify-between gap-3 pt-4 border-t">
                <button
                  onClick={() => setSelectedDelivery(null)}
                  className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  Close
                </button>
                <div className="flex gap-2">
                  {selectedDelivery.status === 'ready_for_pickup' && (
                    <button
                      onClick={() => updateDeliveryStatus(selectedDelivery.id, 'out_for_delivery')}
                      className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center gap-2"
                    >
                      <Truck className="w-4 h-4" />
                      Mark as Picked Up
                    </button>
                  )}
                  {selectedDelivery.status === 'out_for_delivery' && (
                    <>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => e.target.files?.[0] && uploadDeliveryPhoto(selectedDelivery.id, e.target.files[0])}
                        className="hidden"
                        id="photo-upload"
                        disabled={uploadingPhoto}
                      />
                      <label
                        htmlFor="photo-upload"
                        className={`px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer flex items-center gap-2 ${uploadingPhoto ? 'opacity-50' : ''}`}
                      >
                        <Camera className="w-4 h-4" />
                        {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                      </label>
                      <button
                        onClick={() => updateDeliveryStatus(selectedDelivery.id, 'delivered')}
                        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Mark as Delivered
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}