import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { ReviewService } from '../../lib/reviewService';
import { RefreshCw, Package, Star, User } from 'lucide-react';
export default function ReviewDebugPanel() {
  const { user } = useAuth();
  const [debugInfo, setDebugInfo] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const runDiagnostic = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      // Check user orders
      const { data: orders } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id);
      // Check delivered orders
      const { data: deliveredOrders } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*)
        `)
        .eq('user_id', user.id)
        .eq('status', 'delivered');
      // Check reviewable products using service
      const reviewableResult = await ReviewService.getReviewableProducts(user.id);
      // Check existing reviews
      const { data: existingReviews } = await supabase
        .from('reviews')
        .select('*')
        .eq('user_id', user.id);
      // Test RPC function directly
      const { data: rpcResult, error: rpcError } = await supabase.rpc('get_reviewable_products', {
        customer_user_id: user.id
      });
      setDebugInfo({
        userId: user.id,
        userRole: user.role,
        totalOrders: orders?.length || 0,
        deliveredOrders: deliveredOrders?.length || 0,
        deliveredOrdersData: deliveredOrders,
        reviewableProducts: reviewableResult.data?.length || 0,
        reviewableProductsData: reviewableResult.data,
        reviewableError: reviewableResult.error,
        existingReviews: existingReviews?.length || 0,
        rpcResult: rpcResult?.length || 0,
        rpcError: rpcError?.message,
        rpcData: rpcResult
      });
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Diagnostic error:', sanitizedError);
      setDebugInfo({ error: error.message });
    } finally {
      setLoading(false);
    }
  };
  const createTestOrder = async () => {
    if (!user?.id) return;
    try {
      // Get a random product
      const { data: products } = await supabase
        .from('products')
        .select('*')
        .eq('status', 'active')
        .limit(1);
      if (!products || products.length === 0) {
        alert('No active products found');
        return;
      }
      const product = products[0];
      const orderNumber = `TEST-${Date.now()}`;
      // Create test order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: user.id,
          subtotal: product.price,
          delivery_fee: 1000,
          total: product.price + 1000,
          delivery_address: 'Test Address',
          customer_name: user.full_name,
          customer_phone: user.phone || '+250788000000',
          customer_email: user.email,
          status: 'delivered'
        })
        .select()
        .single();
      if (orderError) throw orderError;
      // Create order item
      const { error: itemError } = await supabase
        .from('order_items')
        .insert({
          order_id: order.id,
          product_id: product.id,
          product_name: product.name,
          quantity: 1,
          unit_price: product.price,
          total_price: product.price
        });
      if (itemError) throw itemError;
      alert(`Test order ${orderNumber} created successfully!`);
      runDiagnostic();
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error creating test order:', sanitizedError);
      alert('Failed to create test order: ' + error.message);
    }
  };
  useEffect(() => {
    if (user?.id) {
      runDiagnostic();
    }
  }, [user?.id]);
  if (!user) {
    return <div className="p-4 text-center">Please log in to use debug panel</div>;
  }
  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg border">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">Review System Debug Panel</h2>
        <div className="flex gap-2">
          <button
            onClick={runDiagnostic}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={createTestOrder}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Create Test Order
          </button>
        </div>
      </div>
      {loading ? (
        <div className="text-center py-8">Loading diagnostic info...</div>
      ) : (
        <div className="space-y-6">
          {/* User Info */}
          <div className="bg-gray-50 p-4 rounded">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <User className="w-4 h-4" />
              User Information
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>User ID: {debugInfo.userId}</div>
              <div>Role: {debugInfo.userRole}</div>
            </div>
          </div>
          {/* Orders Info */}
          <div className="bg-gray-50 p-4 rounded">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <Package className="w-4 h-4" />
              Orders Information
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>Total Orders: {debugInfo.totalOrders}</div>
              <div>Delivered Orders: {debugInfo.deliveredOrders}</div>
            </div>
            {debugInfo.deliveredOrdersData && debugInfo.deliveredOrdersData.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Delivered Orders:</h4>
                <div className="space-y-2">
                  {debugInfo.deliveredOrdersData.map((order: any) => (
                    <div key={order.id} className="text-xs bg-white p-2 rounded border">
                      <div>Order: {order.order_number}</div>
                      <div>Items: {order.order_items?.length || 0}</div>
                      <div>Date: {new Date(order.created_at).toLocaleDateString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          {/* Review Info */}
          <div className="bg-gray-50 p-4 rounded">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <Star className="w-4 h-4" />
              Review Information
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>Reviewable Products: {debugInfo.reviewableProducts}</div>
              <div>Existing Reviews: {debugInfo.existingReviews}</div>
              <div>RPC Result Count: {debugInfo.rpcResult}</div>
              <div>RPC Error: {debugInfo.rpcError || 'None'}</div>
            </div>
            {debugInfo.reviewableError && (
              <div className="mt-2 text-red-600 text-sm">
                Service Error: {debugInfo.reviewableError}
              </div>
            )}
            {debugInfo.reviewableProductsData && debugInfo.reviewableProductsData.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Reviewable Products:</h4>
                <div className="space-y-2">
                  {debugInfo.reviewableProductsData.map((item: any, index: number) => (
                    <div key={index} className="text-xs bg-white p-2 rounded border">
                      <div>Product: {item.product_name}</div>
                      <div>Order: {item.orders?.order_number}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {debugInfo.rpcData && debugInfo.rpcData.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">RPC Function Results:</h4>
                <pre className="text-xs bg-white p-2 rounded border overflow-auto">
                  {JSON.stringify(debugInfo.rpcData, null, 2)}
                </pre>
              </div>
            )}
          </div>
          {debugInfo.error && (
            <div className="bg-red-50 border border-red-200 p-4 rounded">
              <h3 className="font-semibold text-red-800 mb-2">Error</h3>
              <p className="text-red-600 text-sm">{debugInfo.error}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}