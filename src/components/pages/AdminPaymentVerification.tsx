import React, { useState, useEffect } from 'react';
import { VendorOrderService } from '../../lib/vendorOrderService';
import { Check, X, Eye } from 'lucide-react';

interface Payment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: string;
  status: string;
  proof_image_url?: string;
  payer_name?: string;
  payer_phone?: string;
  created_at: string;
}

interface Order {
  id: string;
  order_number: string;
  vendor_id?: string;
  customer_name: string;
  total: number;
  status: string;
  payment_status?: string;
  payments: Payment[];
}

export default function AdminPaymentVerification() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProof, setSelectedProof] = useState<string | null>(null);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      // Get all orders with payments
      const { data: allOrders } = await supabase
        .from('orders')
        .select(`
          *,
          payments(*)
        `)
        .order('created_at', { ascending: false });
      
      const ordersWithPendingPayments = allOrders?.filter(order => 
        order.payments?.some((p: Payment) => p.status === 'uploaded')
      ) || [];
      
      setOrders(ordersWithPendingPayments);
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPayment = async (paymentId: string, verified: boolean, reason?: string) => {
    try {
      const { success } = await VendorOrderService.verifyPayment(paymentId, verified, reason);
      if (success) {
        await loadOrders(); // Reload orders
      }
    } catch (error) {
      console.error('Failed to verify payment:', error);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (loading) {
    return <div className="p-6">Loading payments...</div>;
  }

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-6">Payment Verification</h2>
      
      {orders.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No pending payments to verify
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-lg border p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-semibold text-lg">{order.order_number}</h3>
                  <p className="text-gray-600">Customer: {order.customer_name}</p>
                  <p className="text-gray-600">
                    {order.vendor_id ? `Vendor Order` : 'Platform Order'}
                  </p>
                  <p className="font-medium">Total: {formatPrice(order.total)}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm ${
                  order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
                }`}>
                  {order.status}
                </span>
              </div>

              {order.payments?.filter(p => p.status === 'uploaded').map((payment) => (
                <div key={payment.id} className="border-t pt-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Payment Method</p>
                      <p className="font-medium">{payment.payment_method}</p>
                      <p className="text-sm text-gray-600 mt-2">Payer</p>
                      <p>{payment.payer_name}</p>
                      <p className="text-sm text-gray-500">{payment.payer_phone}</p>
                    </div>
                    
                    <div>
                      <p className="text-sm text-gray-600">Amount</p>
                      <p className="font-medium text-lg">{formatPrice(payment.amount)}</p>
                      <p className="text-sm text-gray-600 mt-2">Submitted</p>
                      <p className="text-sm">{new Date(payment.created_at).toLocaleString()}</p>
                    </div>

                    <div>
                      {payment.proof_image_url && (
                        <div>
                          <p className="text-sm text-gray-600 mb-2">Payment Proof</p>
                          <button
                            onClick={() => setSelectedProof(payment.proof_image_url!)}
                            className="flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition"
                          >
                            <Eye className="w-4 h-4" />
                            View Proof ({payment.proof_image_url.split(',').length} image{payment.proof_image_url.split(',').length > 1 ? 's' : ''})
                          </button>
                        </div>
                      )}
                      
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => handleVerifyPayment(payment.id, true)}
                          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
                        >
                          <Check className="w-4 h-4" />
                          Verify
                        </button>
                        <button
                          onClick={() => {
                            const reason = prompt('Rejection reason:');
                            if (reason) handleVerifyPayment(payment.id, false, reason);
                          }}
                          className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                        >
                          <X className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Image Modal */}
      {selectedProof && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
          <div className="bg-white rounded-lg w-full max-w-sm sm:max-w-2xl lg:max-w-4xl max-h-[95vh] overflow-auto">
            <div className="p-3 sm:p-4 border-b flex justify-between items-center sticky top-0 bg-white">
              <h3 className="font-semibold text-sm sm:text-base">Payment Proof ({selectedProof.split(',').length})</h3>
              <button
                onClick={() => setSelectedProof(null)}
                className="text-gray-500 hover:text-gray-700 p-1 touch-manipulation"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>
            <div className="p-3 sm:p-4 space-y-4 sm:space-y-6">
              {selectedProof.split(',').map((url, index) => (
                <div key={index} className="border rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-2 sm:px-3 py-1 sm:py-2 border-b">
                    <p className="text-xs sm:text-sm font-medium text-gray-700">Image {index + 1}</p>
                  </div>
                  <div className="p-2 sm:p-4">
                    <img
                      src={url.trim()}
                      alt={`Payment proof ${index + 1}`}
                      className="w-full h-auto rounded border cursor-pointer hover:opacity-90 transition touch-manipulation"
                      onClick={() => window.open(url.trim(), '_blank')}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}