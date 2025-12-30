import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { DollarSign, TrendingUp, Clock, CheckCircle, Eye, Download } from 'lucide-react';

export default function VendorPaymentHistory() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<any[]>([]);
  const [distributions, setDistributions] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalEarnings: 0,
    pendingPayments: 0,
    thisMonthEarnings: 0,
    totalCommission: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchPaymentData();
    }
  }, [user]);

  const fetchPaymentData = async () => {
    try {
      // Get vendor profile
      const { data: vendorProfile } = await supabase
        .from('vendor_profiles')
        .select('id, user_id')
        .eq('user_id', user?.id)
        .single();

      if (!vendorProfile) return;

      // Try to fetch payment distributions (graceful fail if table doesn't exist)
      let distributionsData = [];
      try {
        const { data } = await supabase
          .from('payment_distributions')
          .select(`
            *,
            order:orders(order_number, customer_name, total, created_at)
          `)
          .eq('vendor_id', vendorProfile.user_id)
          .order('created_at', { ascending: false });
        distributionsData = data || [];
      } catch (error) {
        console.warn('Payment distributions table not available:', error);
      }

      // Try to fetch escrow transactions (graceful fail if table doesn't exist)
      let escrowData = [];
      try {
        const { data } = await supabase
          .from('escrow_transactions')
          .select(`
            *,
            order:orders!inner(vendor_id, order_number, customer_name)
          `)
          .eq('order.vendor_id', vendorProfile.user_id)
          .order('held_at', { ascending: false });
        escrowData = data || [];
      } catch (error) {
        console.warn('Escrow transactions table not available:', error);
      }

      setDistributions(distributionsData);
      setPayments(escrowData);

      // Calculate stats
      const totalEarnings = distributionsData.reduce((sum, d) => sum + (d.vendor_amount || 0), 0);
      const pendingPayments = distributionsData.filter(d => d.status === 'pending').length;
      const totalCommission = distributionsData.reduce((sum, d) => sum + (d.platform_commission || 0), 0);
      
      const thisMonth = new Date();
      thisMonth.setDate(1);
      const thisMonthEarnings = distributionsData.filter(d => 
        new Date(d.created_at) >= thisMonth
      ).reduce((sum, d) => sum + (d.vendor_amount || 0), 0);

      setStats({ totalEarnings, pendingPayments, thisMonthEarnings, totalCommission });
    } catch (error) {
      console.error('Error fetching payment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  if (loading) return <div className="p-6">Loading payment history...</div>;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(stats.totalEarnings)}</p>
              <p className="text-sm text-gray-500">Total Earnings</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.pendingPayments}</p>
              <p className="text-sm text-gray-500">Pending Payments</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(stats.thisMonthEarnings)}</p>
              <p className="text-sm text-gray-500">This Month</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(stats.totalCommission)}</p>
              <p className="text-sm text-gray-500">Total Commission</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Distributions */}
      <div className="bg-white rounded-xl border">
        <div className="p-4 border-b">
          <h2 className="font-semibold">Payment Distributions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">Order</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Total Amount</th>
                <th className="px-4 py-3 text-left">Commission</th>
                <th className="px-4 py-3 text-left">Your Earnings</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {distributions.map((dist) => (
                <tr key={dist.id} className="border-b">
                  <td className="px-4 py-3">#{dist.order?.order_number}</td>
                  <td className="px-4 py-3">{dist.order?.customer_name}</td>
                  <td className="px-4 py-3">{formatPrice(dist.total_amount)}</td>
                  <td className="px-4 py-3 text-red-600">-{formatPrice(dist.platform_commission)}</td>
                  <td className="px-4 py-3 text-green-600 font-semibold">{formatPrice(dist.vendor_amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      dist.status === 'processed' ? 'bg-green-100 text-green-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {dist.status === 'processed' ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-4 py-3">{new Date(dist.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}