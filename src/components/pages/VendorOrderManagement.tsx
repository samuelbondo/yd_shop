import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { sanitize } from '../../lib/sanitize';
import { Package, Clock, CheckCircle, Truck, AlertCircle, Eye, RefreshCw, User, Phone, MapPin, DollarSign } from 'lucide-react';
interface VendorOrder {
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
  items: Array<{ product_name: string; quantity: number; unit_price: number; total_price: number }>;
  payment: { status: string; payment_method: string; proof_image_url: string };
}
interface VendorOrderManagementProps {
  onNavigate: (page: string) => void;
}
export default function VendorOrderManagement({ onNavigate }: VendorOrderManagementProps) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<VendorOrder | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  useEffect(() => {
    fetchOrders();
    setupRealTimeUpdates();
  }, [statusFilter]);
  const fetchOrders = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Get vendor profile first
      const { data: vendorProfile } = await supabase
        .from('vendor_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (!vendorProfile) {
        setOrders([]);
        return;
      }
      let query = supabase
        .from('orders')
        .select(`
          *,
          items:order_items(
            product_name, 
            quantity, 
            unit_price, 
            total_price,
            selected_image_id,
            selected_image:product_images(image_url, alt_text, brand, color, type)
          ),
          payment:payments(status, payment_method, proof_image_url, amount, payer_name, payer_phone, created_at)
        `)
        .eq('vendor_id', vendorProfile.id)
        .order('created_at', { ascending: false });
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }
      const { data } = await query;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching vendor orders:', error);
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
      .channel('vendor-orders')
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
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-lg">Loading your orders...</div>
      </div>
    );
  }
  return (
    <div className="p-3 sm:p-6">
      {/* Mobile-Optimized Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">My Orders</h1>
          <p className="text-sm sm:text-base text-gray-500">{orders.length} orders found</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={refreshData}
            disabled={refreshing}
            className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 disabled:opacity-50 text-sm sm:text-base touch-manipulation"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>
      {/* Mobile-Optimized Status Filters */}
      <div className="flex flex-wrap gap-2 mb-4 sm:mb-6">
        {['all', 'pending', 'confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium transition touch-manipulation ${
              statusFilter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {status === 'all' ? 'ALL' : status.replace(/_/g, ' ').toUpperCase()}
          </button>
        ))}
      </div>
      {/* Orders List */}
      <div className="grid gap-4">
        {orders.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No orders found.
          </div>
        ) : (
          orders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg border p-3 sm:p-6 hover:shadow-md transition">
              <div className="flex flex-col gap-3 sm:gap-4">
                {/* Mobile-Optimized Order Info */}
                <div className="flex-1">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-3">
                    <h3 className="font-semibold text-base sm:text-lg">#{order.order_number}</h3>
                    <div className={`inline-flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${getStatusColor(order.status)} w-fit`}>
                      {getStatusIcon(order.status)}
                      <span className="hidden xs:inline">{order.status.replace(/_/g, ' ').toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{sanitize.html(order.customer_name)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span>{sanitize.html(order.customer_phone)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="truncate">{sanitize.html(order.delivery_address)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-gray-400 flex-shrink-0" />
                      <span className="font-semibold text-green-600">{formatPrice(order.total)}</span>
                    </div>
                  </div>
                  {/* Items Preview */}
                  <div className="mt-3">
                    <p className="text-sm text-gray-500 mb-1">Items ({order.items.length}):</p>
                    <div className="text-sm text-gray-700">
                      {order.items.slice(0, 2).map((item, i) => (
                        <span key={i}>
                          {item.product_name} x{item.quantity}
                          {i < Math.min(order.items.length, 2) - 1 && ', '}
                        </span>
                      ))}
                      {order.items.length > 2 && (
                        <span className="text-gray-500"> +{order.items.length - 2} more</span>
                      )}
                    </div>
                  </div>
                  {/* Order Status Info */}
                  <div className="mt-3 text-sm">
                    {order.status === 'pending' && (
                      <p className="text-yellow-600">⏳ Waiting for admin approval</p>
                    )}
                    {order.status === 'confirmed' && (
                      <p className="text-blue-600">✅ Order confirmed - ready to process</p>
                    )}
                    {order.status === 'processing' && (
                      <p className="text-purple-600">📦 Order is being prepared</p>
                    )}
                    {order.status === 'ready_for_pickup' && (
                      <p className="text-orange-600">🚚 Ready for pickup by rider</p>
                    )}
                    {order.status === 'out_for_delivery' && (
                      <p className="text-indigo-600">🚛 Out for delivery</p>
                    )}
                    {order.status === 'delivered' && (
                      <p className="text-green-600">✅ Successfully delivered</p>
                    )}
                    {/* Payment Status */}
                    {order.payment && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-gray-500 text-xs">Payment:</span>
                        <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                          order.payment.status === 'verified' ? 'bg-green-100 text-green-700' :
                          order.payment.status === 'uploaded' ? 'bg-yellow-100 text-yellow-700' :
                          order.payment.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {order.payment.status === 'verified' ? '✓ Verified' :
                           order.payment.status === 'uploaded' ? '⏳ Pending' :
                           order.payment.status === 'rejected' ? '✗ Rejected' :
                           order.payment.status}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                {/* Mobile-Optimized Actions */}
                <div className="flex gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="flex-1 sm:flex-none px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center gap-2 text-sm sm:text-base touch-manipulation"
                  >
                    <Eye className="w-4 h-4" />
                    <span>View Details</span>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold">Order Details</h2>
                <p className="text-gray-500">#{selectedOrder.order_number}</p>
              </div>
              <button 
                onClick={() => setSelectedOrder(null)} 
                className="text-gray-500 hover:text-gray-700 p-2"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-6">
              {/* Status */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold mb-2">Order Status</h3>
                <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium ${getStatusColor(selectedOrder.status)}`}>
                  {getStatusIcon(selectedOrder.status)}
                  {selectedOrder.status.replace(/_/g, ' ').toUpperCase()}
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
                    <p className="font-medium">{selectedOrder.customer_name}</p>
                  </div>
                  <div>
                    <span className="text-gray-500">Phone:</span>
                    <p className="font-medium">{selectedOrder.customer_phone}</p>
                  </div>
                  {selectedOrder.customer_email && (
                    <div>
                      <span className="text-gray-500">Email:</span>
                      <p className="font-medium">{selectedOrder.customer_email}</p>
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
                    <p className="font-medium">{selectedOrder.delivery_address}</p>
                  </div>
                  {selectedOrder.delivery_notes && (
                    <div>
                      <span className="text-gray-500">Notes:</span>
                      <p className="font-medium">{selectedOrder.delivery_notes}</p>
                    </div>
                  )}
                </div>
              </div>
              {/* Payment Information */}
              {selectedOrder.payment && (
                <div className="bg-white border rounded-lg p-4">
                  <h3 className="font-semibold mb-3 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-green-600" />
                    Payment Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Order Number:</span>
                      <p className="font-medium text-blue-600">#{selectedOrder.order_number}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Method:</span>
                      <p className="font-medium">{selectedOrder.payment.payment_method?.replace('_', ' ').toUpperCase() || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Status:</span>
                      <p className={`font-medium ${
                        selectedOrder.payment.status === 'verified' ? 'text-green-600' :
                        selectedOrder.payment.status === 'uploaded' ? 'text-yellow-600' :
                        selectedOrder.payment.status === 'rejected' ? 'text-red-600' :
                        'text-gray-600'
                      }`}>
                        {selectedOrder.payment.status === 'verified' ? '✓ VERIFIED' :
                         selectedOrder.payment.status === 'uploaded' ? '⏳ PENDING VERIFICATION' :
                         selectedOrder.payment.status === 'rejected' ? '✗ REJECTED' :
                         selectedOrder.payment.status?.toUpperCase() || 'UNKNOWN'}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Amount:</span>
                      <p className="font-medium text-green-600">{selectedOrder.payment.amount?.toLocaleString() || selectedOrder.total?.toLocaleString()} RWF</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Payer:</span>
                      <p className="font-medium">{selectedOrder.payment.payer_name || selectedOrder.customer_name}</p>
                      <p className="text-sm text-gray-500">{selectedOrder.payment.payer_phone || selectedOrder.customer_phone}</p>
                    </div>
                  </div>
                  {/* Payment Proof Images */}
                  {selectedOrder.payment.proof_image_url && selectedOrder.payment.proof_image_url.trim() && (
                    <div className="mt-4 pt-4 border-t">
                      <h4 className="font-medium text-gray-700 mb-3">Payment Proof ({selectedOrder.payment.proof_image_url.split(',').length} images):</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {selectedOrder.payment.proof_image_url.split(',').map((url, index) => (
                          <div key={index} className="relative group border rounded-lg overflow-hidden">
                            <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded z-10">
                              Image {index + 1}
                            </div>
                            <img 
                              src={url.trim()} 
                              alt={`Payment proof ${index + 1}`} 
                              className="w-full h-32 object-cover cursor-pointer hover:opacity-90 transition"
                              onClick={() => window.open(url.trim(), '_blank')}
                              onError={(e) => {
                                e.currentTarget.src = '/placeholder.svg';
                                e.currentTarget.alt = 'Image failed to load';
                              }}
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center">
                              <Eye className="w-6 h-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Click on any image to view full size</p>
                    </div>
                  )}
                  {(!selectedOrder.payment.proof_image_url || !selectedOrder.payment.proof_image_url.trim()) && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-gray-500 italic">No payment proof uploaded yet</p>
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
                  {selectedOrder.items.map((item, i) => (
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
                    <span>{formatPrice(selectedOrder.subtotal || selectedOrder.total - (selectedOrder.delivery_fee || 0))}</span>
                  </div>
                  {selectedOrder.delivery_fee > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Delivery Fee:</span>
                      <span>{formatPrice(selectedOrder.delivery_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center font-bold text-lg pt-2 border-t">
                    <span>Total:</span>
                    <span className="text-green-600">{formatPrice(selectedOrder.total)}</span>
                  </div>
                </div>
              </div>
              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}