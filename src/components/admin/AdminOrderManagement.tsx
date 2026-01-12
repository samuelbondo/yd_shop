import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Package, Truck, UserCheck, Eye } from 'lucide-react';
import CreateDelivery from '../admin/CreateDelivery';
import AssignRider from '../admin/AssignRider';

interface AdminOrderManagementProps {
  onNavigate: (page: string) => void;
}

export default function AdminOrderManagement({ onNavigate }: AdminOrderManagementProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedDelivery, setSelectedDelivery] = useState<any>(null);
  const [showCreateDelivery, setShowCreateDelivery] = useState(false);
  const [showAssignRider, setShowAssignRider] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          delivery_tracking (
            id,
            status,
            rider_id,
            users (full_name)
          ),
          locations (province, district, sector)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error: any) {
      console.error('Failed to fetch orders:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const canCreateDelivery = (order: any) => {
    // Show Create Delivery button if: order is paid/confirmed AND no delivery_tracking record exists
    return (order.status === 'confirmed' || order.status === 'paid') && !order.delivery_tracking;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCreateDeliverySuccess = () => {
    setShowCreateDelivery(false);
    setSelectedOrder(null);
    fetchOrders();
  };

  const handleAssignRiderSuccess = () => {
    setShowAssignRider(false);
    setSelectedDelivery(null);
    fetchOrders();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Order Management</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Orders</h2>
            <p className="text-gray-600">No orders have been placed yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Delivery
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            #{String(order.id).slice(-8)}
                          </p>
                          <p className="text-sm text-gray-500">
                            {new Date(order.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {order.customer_name || 'Unknown'}
                          </p>
                          <p className="text-sm text-gray-500">
                            {order.customer_phone}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(order.status)}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPrice(order.total)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {order.delivery_tracking ? (
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {order.delivery_tracking.status.replace('_', ' ')}
                            </p>
                            {order.delivery_tracking.users && (
                              <p className="text-sm text-gray-500">
                                {order.delivery_tracking.users.full_name}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">No delivery</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                        {canCreateDelivery(order) && (
                          <button
                            onClick={() => {
                              setSelectedOrder(order);
                              setShowCreateDelivery(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                          >
                            <Truck className="w-4 h-4" />
                            Create Delivery
                          </button>
                        )}
                        
                        {order.delivery_tracking && (
                          <button
                            onClick={() => {
                              setSelectedDelivery(order.delivery_tracking);
                              setShowAssignRider(true);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition"
                          >
                            <UserCheck className="w-4 h-4" />
                            {order.delivery_tracking.rider_id ? 'Change Rider' : 'Assign Rider'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Create Delivery Modal */}
        {showCreateDelivery && selectedOrder && (
          <CreateDelivery
            order={selectedOrder}
            onClose={() => {
              setShowCreateDelivery(false);
              setSelectedOrder(null);
            }}
            onSuccess={handleCreateDeliverySuccess}
          />
        )}

        {/* Assign Rider Modal */}
        {showAssignRider && selectedDelivery && (
          <AssignRider
            delivery={selectedDelivery}
            onClose={() => {
              setShowAssignRider(false);
              setSelectedDelivery(null);
            }}
            onSuccess={handleAssignRiderSuccess}
          />
        )}
      </div>
    </div>
  );
}