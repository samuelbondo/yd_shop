import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { ReviewService } from '../../lib/reviewService';
import { useOrdersRealtime } from '../../realtime/hooks';
import { Package, Clock, CheckCircle, Truck, MapPin, Phone, ArrowLeft, ChevronRight, RefreshCw, AlertCircle, DollarSign, User, Star, MessageSquare } from 'lucide-react';

interface Order {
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
  vendor_id: string;
  items: Array<{ 
    product_id: string;
    product_name: string; 
    quantity: number; 
    unit_price: number; 
    total_price: number;
  }>;
  payment: { status: string; payment_method: string; proof_image_url: string };
}

interface OrdersPageProps {
  onNavigate: (page: string) => void;
}

export default function OrdersPage({ onNavigate }: OrdersPageProps) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewingProduct, setReviewingProduct] = useState<{
    productId: string;
    productName: string;
    orderId: string;
    vendorId: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  // Add realtime subscription for orders with server-side filtering
  useOrdersRealtime<Order>(
    // onInsert
    (order) => {
      setOrders(prev => [order, ...prev])
    },
    // onUpdate
    (order) => {
      setOrders(prev => prev.map(o => o.id === order.id ? order : o))
    },
    // filter - subscribe only to user's orders
    user?.id ? `user_id=eq.${user.id}` : undefined
  );

  const fetchOrders = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          items:order_items(
            product_id, 
            product_name, 
            quantity, 
            unit_price, 
            total_price,
            selected_image_id,
            selected_image:product_images(image_url, alt_text, brand, color, type)
          ),
          payment:payments(status, payment_method, proof_image_url)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshData = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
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
      pending: Clock,
      confirmed: CheckCircle,
      processing: Package,
      ready_for_pickup: Package,
      out_for_delivery: Truck,
      delivered: CheckCircle,
      cancelled: AlertCircle
    };
    return icons[status as keyof typeof icons] || Clock;
  };

  const getOrderTimeline = (order: Order) => {
    const timeline = [
      { status: 'Order Placed', key: 'pending', date: order.created_at, completed: true },
      { status: 'Payment Verification', key: 'confirmed', date: order.status !== 'pending' ? order.updated_at : '', completed: order.status !== 'pending' },
      { status: 'Processing', key: 'processing', date: ['processing', 'ready_for_pickup', 'out_for_delivery', 'delivered'].includes(order.status) ? order.updated_at : '', completed: ['processing', 'ready_for_pickup', 'out_for_delivery', 'delivered'].includes(order.status) },
      { status: 'Ready for Pickup', key: 'ready_for_pickup', date: ['ready_for_pickup', 'out_for_delivery', 'delivered'].includes(order.status) ? order.updated_at : '', completed: ['ready_for_pickup', 'out_for_delivery', 'delivered'].includes(order.status) },
      { status: 'Out for Delivery', key: 'out_for_delivery', date: ['out_for_delivery', 'delivered'].includes(order.status) ? order.updated_at : '', completed: ['out_for_delivery', 'delivered'].includes(order.status) },
      { status: 'Delivered', key: 'delivered', date: order.status === 'delivered' ? order.updated_at : '', completed: order.status === 'delivered' }
    ];

    if (order.status === 'cancelled') {
      return [
        { status: 'Order Placed', key: 'pending', date: order.created_at, completed: true },
        { status: 'Order Cancelled', key: 'cancelled', date: order.updated_at, completed: true }
      ];
    }

    return timeline;
  };

  const formatPrice = (price: number) => {
    if (!price || isNaN(price)) return '0 RWF';
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };

  const selectedOrderData = orders.find(o => o.order_number === selectedOrder);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="text-center">
          <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Sign in to view orders</h2>
          <p className="text-gray-500 mb-6">You need to be logged in to see your order history.</p>
          <button 
            onClick={() => onNavigate('auth')}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button 
              onClick={() => selectedOrder ? setSelectedOrder(null) : onNavigate('home')}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-2 transition"
            >
              <ArrowLeft className="w-5 h-5" />
              {selectedOrder ? 'Back to Orders' : 'Back to Home'}
            </button>
            <h1 className="text-2xl font-bold text-gray-900">
              {selectedOrder ? `Order ${selectedOrder}` : 'My Orders'}
            </h1>
            {!selectedOrder && (
              <p className="text-gray-500">{orders.length} orders found</p>
            )}
          </div>
          {!selectedOrder && (
            <button
              onClick={refreshData}
              disabled={refreshing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>

        {selectedOrder && selectedOrderData ? (
          // Order detail view
          <div className="space-y-6">
            {/* Status card */}
            <div className="bg-white rounded-xl p-6 border">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500">Order Status</p>
                  <span className={`inline-block mt-1 px-3 py-2 rounded-full text-sm font-medium capitalize ${getStatusColor(selectedOrderData.status)}`}>
                    {selectedOrderData.status.replace(/_/g, ' ')}
                  </span>
                  {selectedOrderData.status === 'pending' && (
                    <p className="text-sm text-yellow-600 mt-2">⏳ Waiting for admin approval</p>
                  )}
                  {selectedOrderData.status === 'confirmed' && (
                    <p className="text-sm text-blue-600 mt-2">✅ Order approved and confirmed</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Order Date</p>
                  <p className="font-medium text-gray-900">{new Date(selectedOrderData.created_at).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-500">{new Date(selectedOrderData.created_at).toLocaleTimeString()}</p>
                </div>
              </div>

              {/* Timeline */}
              <div className="relative">
                {getOrderTimeline(selectedOrderData).map((step, index) => (
                  <div key={index} className="flex gap-4 pb-6 last:pb-0">
                    <div className="relative">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        step.completed ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-400'
                      }`}>
                        {step.completed ? <CheckCircle className="w-5 h-5" /> : <div className="w-3 h-3 rounded-full bg-current" />}
                      </div>
                      {index < getOrderTimeline(selectedOrderData).length - 1 && (
                        <div className={`absolute top-8 left-1/2 -translate-x-1/2 w-0.5 h-full ${
                          step.completed ? 'bg-green-500' : 'bg-gray-200'
                        }`} />
                      )}
                    </div>
                    <div className="flex-1 pb-2">
                      <p className={`font-medium ${step.completed ? 'text-gray-900' : 'text-gray-400'}`}>
                        {step.status}
                      </p>
                      {step.date && (
                        <p className="text-sm text-gray-500">
                          {new Date(step.date).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Status */}
            {selectedOrderData.payment && (
              <div className="bg-white rounded-xl p-6 border">
                <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  Payment Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Payment Method</p>
                    <p className="font-medium">{selectedOrderData.payment.payment_method?.replace('_', ' ').toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Payment Status</p>
                    <p className={`font-medium ${
                      selectedOrderData.payment.status === 'verified' ? 'text-green-600' :
                      selectedOrderData.payment.status === 'uploaded' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {selectedOrderData.payment.status === 'verified' ? '✅ Verified' :
                       selectedOrderData.payment.status === 'uploaded' ? '⏳ Under Review' :
                       '❌ Pending'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Customer Info */}
            <div className="bg-white rounded-xl p-6 border">
              <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-blue-600" />
                Customer Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Name</p>
                  <p className="font-medium">{selectedOrderData.customer_name}</p>
                </div>
                <div>
                  <p className="text-gray-500">Phone</p>
                  <p className="font-medium">{selectedOrderData.customer_phone}</p>
                </div>
                {selectedOrderData.customer_email && (
                  <div>
                    <p className="text-gray-500">Email</p>
                    <p className="font-medium">{selectedOrderData.customer_email}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Items */}
            <div className="bg-white rounded-xl p-6 border">
              <h2 className="font-bold text-gray-900 mb-4">Order Items</h2>
              <div className="space-y-4">
                {selectedOrderData.items.map((item, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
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
                      <p className="font-medium text-gray-900">{item.product_name}</p>
                      {item.selected_image && (
                        <p className="text-xs text-green-600">
                          Your selection: {item.selected_image.alt_text || 'Custom image'}
                          {item.selected_image.brand && ` • ${item.selected_image.brand}`}
                          {item.selected_image.color && ` • ${item.selected_image.color}`}
                        </p>
                      )}
                      <p className="text-sm text-gray-500">
                        {formatPrice(item.unit_price)} × {item.quantity}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="font-semibold">{formatPrice(item.total_price || item.unit_price * item.quantity)}</p>
                      {selectedOrderData.status === 'delivered' && (
                        <button
                          onClick={() => {
                            setReviewingProduct({
                              productId: item.product_id,
                              productName: item.product_name,
                              orderId: selectedOrderData.id,
                              vendorId: selectedOrderData.vendor_id
                            });
                            setShowReviewModal(true);
                          }}
                          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 flex items-center gap-1"
                        >
                          <Star className="w-3 h-3" />
                          Review
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <hr className="my-4" />
              <div className="space-y-2">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(selectedOrderData.subtotal || selectedOrderData.total - (selectedOrderData.delivery_fee || 0))}</span>
                </div>
                {selectedOrderData.delivery_fee > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery Fee</span>
                    <span>{formatPrice(selectedOrderData.delivery_fee)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-gray-900 text-lg pt-2 border-t">
                  <span>Total</span>
                  <span className="text-green-600">{formatPrice(selectedOrderData.total)}</span>
                </div>
              </div>
            </div>

            {/* Delivery info */}
            <div className="bg-white rounded-xl p-6 border">
              <h2 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-red-600" />
                Delivery Information
              </h2>
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-500">Delivery Address</p>
                  <p className="text-gray-900">{selectedOrderData.delivery_address}</p>
                </div>
                {selectedOrderData.delivery_notes && (
                  <div>
                    <p className="text-sm text-gray-500">Delivery Notes</p>
                    <p className="text-gray-900">{selectedOrderData.delivery_notes}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Help */}
            <div className="bg-blue-50 rounded-xl p-6">
              <h3 className="font-semibold text-blue-900 mb-2">Need Help?</h3>
              <p className="text-blue-700 text-sm mb-4">
                If you have any questions about your order, please contact our support team.
              </p>
                <a 
                  href={`https://wa.me/250788000000`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm"
                >
                  <Phone className="w-4 h-4" />
                  Contact Support
                </a>
            </div>
          </div>
        ) : (
          // Orders list view
          <div className="space-y-4">
            {orders.length > 0 ? orders.map((order) => {
              const StatusIcon = getStatusIcon(order.status);
              return (
                <button
                  key={order.id}
                  onClick={() => setSelectedOrder(order.order_number)}
                  className="w-full bg-white rounded-xl p-6 border text-left hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor(order.status)}`}>
                        <StatusIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">#{order.order_number}</p>
                        <p className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </div>
                  
                  <div className="mb-4">
                    <p className="text-sm text-gray-500 mb-1">Items ({order.items.length}):</p>
                    <p className="text-sm text-gray-700">
                      {order.items.slice(0, 2).map(item => item.product_name).join(', ')}
                      {order.items.length > 2 && ` +${order.items.length - 2} more`}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-gray-900">{formatPrice(order.total)}</p>
                      {order.status === 'pending' && (
                        <p className="text-xs text-yellow-600">⏳ Awaiting approval</p>
                      )}
                      {order.status === 'confirmed' && (
                        <p className="text-xs text-blue-600">✅ Approved</p>
                      )}
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(order.status)}`}>
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </button>
              );
            }) : (
              <div className="text-center py-16">
                <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders yet</h3>
                <p className="text-gray-500 mb-6">Start shopping to see your orders here.</p>
                <button 
                  onClick={() => onNavigate('home')}
                  className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
                >
                  Start Shopping
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Review Modal */}
      {showReviewModal && reviewingProduct && (
        <ReviewModal
          product={reviewingProduct}
          onClose={() => {
            setShowReviewModal(false);
            setReviewingProduct(null);
          }}
          onSuccess={() => {
            setShowReviewModal(false);
            setReviewingProduct(null);
            // Optionally refresh orders to update UI
          }}
        />
      )}
    </div>
  );
}

// Review Modal Component
function ReviewModal({ product, onClose, onSuccess }: {
  product: { productId: string; productName: string; orderId: string; vendorId: string };
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      alert('Please select a rating');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await ReviewService.createReview({
        product_id: product.productId,
        vendor_id: product.vendorId,
        order_id: product.orderId,
        rating,
        title: title.trim() || undefined,
        comment: comment.trim() || undefined
      });

      if (error) {
        alert(error);
      } else {
        alert('Review submitted successfully! It will be visible after admin approval.');
        onSuccess();
      }
    } catch (error) {
      alert('Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Write a Review</h2>
        <p className="text-gray-600 mb-4">{product.productName}</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Rating */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Rating *</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`w-8 h-8 ${
                    star <= rating ? 'text-yellow-400' : 'text-gray-300'
                  } hover:text-yellow-400 transition`}
                >
                  <Star className="w-full h-full fill-current" />
                </button>
              ))}
            </div>
          </div>
          
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title (optional)</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your review"
              className="w-full border rounded-lg px-3 py-2"
              maxLength={100}
            />
          </div>
          
          {/* Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Review (optional)</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others about your experience"
              className="w-full border rounded-lg px-3 py-2 h-24 resize-none"
              maxLength={500}
            />
            <p className="text-xs text-gray-500 mt-1">{comment.length}/500 characters</p>
          </div>
          
          {/* Buttons */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || rating === 0}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {submitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <MessageSquare className="w-4 h-4" />
              )}
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
