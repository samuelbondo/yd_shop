import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Package, Clock, CheckCircle, Truck } from 'lucide-react';

interface OrdersPageProps {
  onNavigate: (page: string) => void;
}

export default function OrdersPage({ onNavigate }: OrdersPageProps) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          items:order_items(product_name, quantity, unit_price, total_price),
          location:locations(province, district, sector)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    const icons = {
      pending: <Clock className="w-4 h-4 text-yellow-600" />,
      confirmed: <CheckCircle className="w-4 h-4 text-blue-600" />,
      processing: <Package className="w-4 h-4 text-purple-600" />,
      ready_for_pickup: <Package className="w-4 h-4 text-orange-600" />,
      out_for_delivery: <Truck className="w-4 h-4 text-indigo-600" />,
      delivered: <CheckCircle className="w-4 h-4 text-green-600" />
    };
    return icons[status as keyof typeof icons] || <Clock className="w-4 h-4 text-gray-600" />;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Login Required</h1>
          <p className="text-gray-600 mb-6">Please login to view your orders.</p>
          <button 
            onClick={() => onNavigate('auth')}
            className="shop-now-btn px-8 py-3 rounded-xl font-semibold transition"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-lg">Loading your orders...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">My Orders</h1>
        
        {orders.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No orders yet</h3>
            <p className="text-gray-500 mb-6">Start shopping to see your orders here</p>
            <button 
              onClick={() => onNavigate('home')}
              className="shop-now-btn px-8 py-3 rounded-xl font-semibold transition"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-lg border p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-lg">#{order.order_number}</h3>
                    <p className="text-sm text-gray-500">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(order.status)}
                    <span className="text-sm font-medium capitalize">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Items</h4>
                    <div className="space-y-1">
                      {order.items?.map((item: any, i: number) => (
                        <div key={i} className="text-sm text-gray-600">
                          {item.product_name} × {item.quantity}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {order.location && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Delivery Location</h4>
                      <p className="text-sm text-gray-600">
                        {order.location.province} / {order.location.district} / {order.location.sector}
                      </p>
                      {order.delivery_address && (
                        <p className="text-sm text-gray-500 mt-1">{order.delivery_address}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <div className="text-sm text-gray-600">
                    Subtotal: {formatPrice(order.subtotal)}
                    {order.delivery_fee > 0 && (
                      <span> + Delivery: {formatPrice(order.delivery_fee)}</span>
                    )}
                  </div>
                  <div className="text-lg font-bold text-green-600">
                    Total: {formatPrice(order.total)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}