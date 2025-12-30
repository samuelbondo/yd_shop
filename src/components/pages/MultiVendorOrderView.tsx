import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Store, Package, ShoppingCart, Users, Eye, Filter } from 'lucide-react';

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  selected_image_id?: string;
  selected_image?: { image_url: string; alt_text: string; brand?: string; color?: string; type?: string };
}

interface VendorOrder {
  vendor_id: string | null;
  vendor_name: string;
  orders: Array<{
    id: string;
    order_number: string;
    customer_name: string;
    total: number;
    status: string;
    created_at: string;
    items: OrderItem[];
  }>;
  total_orders: number;
  total_revenue: number;
}

export default function MultiVendorOrderView() {
  const { user } = useAuth();
  const [vendorOrders, setVendorOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchVendorOrders();
    }
  }, [user, statusFilter]);

  const fetchVendorOrders = async () => {
    try {
      let query = supabase
        .from('orders')
        .select(`
          id, order_number, vendor_id, customer_name, total, status, created_at,
          vendor:users!vendor_id(business_name, full_name),
          items:order_items(
            id, 
            product_name, 
            quantity, 
            unit_price, 
            total_price,
            selected_image_id,
            selected_image:product_images(image_url, alt_text, brand, color, type)
          )
        `)
        .order('created_at', { ascending: false });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data: orders } = await query;

      // Group orders by vendor
      const vendorMap = new Map<string, VendorOrder>();

      orders?.forEach(order => {
        const vendorKey = order.vendor_id || 'admin';
        const vendorName = order.vendor_id 
          ? (order.vendor?.business_name || order.vendor?.full_name || 'Unknown Vendor')
          : 'Platform Orders';

        if (!vendorMap.has(vendorKey)) {
          vendorMap.set(vendorKey, {
            vendor_id: order.vendor_id,
            vendor_name: vendorName,
            orders: [],
            total_orders: 0,
            total_revenue: 0
          });
        }

        const vendorGroup = vendorMap.get(vendorKey)!;
        vendorGroup.orders.push({
          id: order.id,
          order_number: order.order_number,
          customer_name: order.customer_name,
          total: order.total,
          status: order.status,
          created_at: order.created_at,
          items: order.items || []
        });
        vendorGroup.total_orders += 1;
        vendorGroup.total_revenue += order.total || 0;
      });

      const vendorOrdersArray = Array.from(vendorMap.values())
        .sort((a, b) => b.total_revenue - a.total_revenue);

      setVendorOrders(vendorOrdersArray);
    } catch (error) {
      console.error('Error fetching vendor orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      processing: 'bg-purple-100 text-purple-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (user?.role !== 'admin') {
    return <div className="p-6">Access denied. Admin only.</div>;
  }

  if (loading) {
    return <div className="p-6">Loading multi-vendor orders...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Multi-Vendor Order Overview</h1>
        
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <Store className="w-8 h-8 text-blue-600" />
            <div>
              <p className="text-sm text-gray-600">Total Vendors</p>
              <p className="text-xl font-bold">{vendorOrders.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <ShoppingCart className="w-8 h-8 text-green-600" />
            <div>
              <p className="text-sm text-gray-600">Total Orders</p>
              <p className="text-xl font-bold">
                {vendorOrders.reduce((sum, v) => sum + v.total_orders, 0)}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8 text-purple-600" />
            <div>
              <p className="text-sm text-gray-600">Platform Orders</p>
              <p className="text-xl font-bold">
                {vendorOrders.find(v => !v.vendor_id)?.total_orders || 0}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8 text-orange-600" />
            <div>
              <p className="text-sm text-gray-600">Vendor Orders</p>
              <p className="text-xl font-bold">
                {vendorOrders.filter(v => v.vendor_id).reduce((sum, v) => sum + v.total_orders, 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Vendor Order Groups */}
      <div className="space-y-6">
        {vendorOrders.map((vendorGroup) => (
          <div key={vendorGroup.vendor_id || 'admin'} className="bg-white rounded-lg border shadow-sm">
            {/* Vendor Header */}
            <div className="px-6 py-4 border-b bg-gray-50 rounded-t-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${vendorGroup.vendor_id ? 'bg-blue-100' : 'bg-green-100'}`}>
                    {vendorGroup.vendor_id ? (
                      <Store className="w-6 h-6 text-blue-600" />
                    ) : (
                      <Package className="w-6 h-6 text-green-600" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{vendorGroup.vendor_name}</h3>
                    <p className="text-sm text-gray-600">
                      {vendorGroup.total_orders} orders • {formatPrice(vendorGroup.total_revenue)} revenue
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    vendorGroup.vendor_id ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {vendorGroup.vendor_id ? 'Vendor' : 'Platform'}
                  </span>
                </div>
              </div>
            </div>

            {/* Orders List */}
            <div className="divide-y">
              {vendorGroup.orders.slice(0, 5).map((order) => (
                <div key={order.id} className="px-6 py-4 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-2">
                        <h4 className="font-medium">#{order.order_number}</h4>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                          {order.status.toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
                        <div>
                          <span className="font-medium">Customer:</span> {order.customer_name}
                        </div>
                        <div>
                          <span className="font-medium">Items:</span> {order.items.length} products
                        </div>
                        <div>
                          <span className="font-medium">Date:</span> {new Date(order.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-semibold text-lg">{formatPrice(order.total)}</p>
                      </div>
                      
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                      >
                        <Eye className="w-4 h-4" />
                        View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              
              {vendorGroup.orders.length > 5 && (
                <div className="px-6 py-3 text-center text-sm text-gray-500 bg-gray-50">
                  +{vendorGroup.orders.length - 5} more orders
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {vendorOrders.length === 0 && (
        <div className="text-center py-12">
          <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No orders found for the selected criteria</p>
        </div>
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Order Details</h2>
                <button 
                  onClick={() => setSelectedOrder(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Order Information</h3>
                  <p><span className="font-medium">Order #:</span> {selectedOrder.order_number}</p>
                  <p><span className="font-medium">Customer:</span> {selectedOrder.customer_name}</p>
                  <p><span className="font-medium">Status:</span> {selectedOrder.status}</p>
                  <p><span className="font-medium">Total:</span> {formatPrice(selectedOrder.total)}</p>
                  <p><span className="font-medium">Date:</span> {new Date(selectedOrder.created_at).toLocaleString()}</p>
                </div>

                <div>
                  <h3 className="font-semibold mb-2">Order Items</h3>
                  <div className="space-y-2">
                    {selectedOrder.items.map((item: OrderItem) => (
                      <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded">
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
                              Selected: {item.selected_image.alt_text || 'Custom image'}
                              {item.selected_image.brand && ` • ${item.selected_image.brand}`}
                              {item.selected_image.color && ` • ${item.selected_image.color}`}
                            </p>
                          )}
                          <p className="text-sm text-gray-600">
                            {formatPrice(item.unit_price)} × {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold">{formatPrice(item.total_price)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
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