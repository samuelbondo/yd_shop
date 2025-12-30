import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { EscrowService } from '../../lib/escrowService';
import { DollarSign, Clock, CheckCircle, AlertTriangle, Eye, Download } from 'lucide-react';

export default function PaymentManagement() {
  const [distributions, setDistributions] = useState<any[]>([]);
  const [escrowTransactions, setEscrowTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('distributions');

  useEffect(() => {
    fetchPaymentData();
  }, []);

  const fetchPaymentData = async () => {
    try {
      const [distributionsData, escrowData] = await Promise.all([
        supabase
          .from('payment_distributions')
          .select(`
            *,
            order:orders(order_number, customer_name, total),
            vendor:vendor_profiles(business_name)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('escrow_transactions')
          .select(`
            *,
            order:orders(order_number, customer_name, status)
          `)
          .order('held_at', { ascending: false })
      ]);

      setDistributions(distributionsData.data || []);
      setEscrowTransactions(escrowData.data || []);
    } catch (error) {
      console.error('Error fetching payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const releaseEscrow = async (orderId: string) => {
    if (confirm('Release payment from escrow?')) {
      const result = await EscrowService.releasePayment(orderId, 'manual_release');
      if (result.success) {
        fetchPaymentData();
        alert('Payment released successfully');
      }
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (loading) return <div className="p-6">Loading payment data...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Payment Management</h1>

      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setActiveTab('distributions')}
          className={`px-4 py-2 rounded-lg ${activeTab === 'distributions' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          Payment Distributions
        </button>
        <button
          onClick={() => setActiveTab('escrow')}
          className={`px-4 py-2 rounded-lg ${activeTab === 'escrow' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          Escrow Transactions
        </button>
      </div>

      {activeTab === 'distributions' && (
        <div className="bg-white rounded-xl border">
          <div className="p-4 border-b">
            <h2 className="font-semibold">Payment Distributions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left">Order</th>
                  <th className="px-4 py-3 text-left">Vendor</th>
                  <th className="px-4 py-3 text-left">Total</th>
                  <th className="px-4 py-3 text-left">Commission</th>
                  <th className="px-4 py-3 text-left">Vendor Amount</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {distributions.map((dist) => (
                  <tr key={dist.id} className="border-b">
                    <td className="px-4 py-3">#{dist.order?.order_number}</td>
                    <td className="px-4 py-3">{dist.vendor?.business_name || 'Platform'}</td>
                    <td className="px-4 py-3">{formatPrice(dist.total_amount)}</td>
                    <td className="px-4 py-3">{formatPrice(dist.platform_commission)}</td>
                    <td className="px-4 py-3">{formatPrice(dist.vendor_amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        dist.status === 'processed' ? 'bg-green-100 text-green-800' :
                        dist.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {dist.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'escrow' && (
        <div className="bg-white rounded-xl border">
          <div className="p-4 border-b">
            <h2 className="font-semibold">Escrow Transactions</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left">Order</th>
                  <th className="px-4 py-3 text-left">Amount</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Held At</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {escrowTransactions.map((escrow) => (
                  <tr key={escrow.id} className="border-b">
                    <td className="px-4 py-3">#{escrow.order?.order_number}</td>
                    <td className="px-4 py-3">{formatPrice(escrow.amount)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        escrow.status === 'released' ? 'bg-green-100 text-green-800' :
                        escrow.status === 'held' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {escrow.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-3">{new Date(escrow.held_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {escrow.status === 'held' && (
                        <button
                          onClick={() => releaseEscrow(escrow.order_id)}
                          className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                        >
                          Release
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
    </div>
  );
}