import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { DollarSign, TrendingUp, Calendar, Eye, Download } from 'lucide-react';

interface CommissionData {
  commission_rate: number;
  total_sales: number;
  commission_earned: number;
  commission_paid: number;
  commission_pending: number;
  last_payout: string | null;
  next_payout: string | null;
}

interface PayoutHistory {
  id: string;
  amount: number;
  status: string;
  processed_at: string;
  notes: string;
}

export default function VendorCommissionView() {
  const { user } = useAuth();
  const [commissionData, setCommissionData] = useState<CommissionData | null>(null);
  const [payoutHistory, setPayoutHistory] = useState<PayoutHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchCommissionData();
      fetchPayoutHistory();
    }
  }, [user]);

  const fetchCommissionData = async () => {
    try {
      // Get delivered orders for this vendor
      const { data: orders } = await supabase
        .from('orders')
        .select('total')
        .eq('vendor_id', user?.id)
        .eq('status', 'delivered');

      // Get commission settings
      const { data: commissionRecord } = await supabase
        .from('vendor_commissions')
        .select('*')
        .eq('vendor_id', user?.id)
        .single();

      // Get platform default rate if no custom rate
      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('default_commission_rate, payout_schedule')
        .single();

      const totalSales = orders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;
      const commissionRate = commissionRecord?.commission_rate || platformSettings?.default_commission_rate || 5;
      const commissionEarned = totalSales * (commissionRate / 100);
      const commissionPaid = commissionRecord?.total_paid || 0;
      const commissionPending = commissionEarned - commissionPaid;

      // Calculate next payout
      const lastPayout = commissionRecord?.last_payout;
      const payoutSchedule = platformSettings?.payout_schedule || 'monthly';
      let nextPayout = null;
      
      if (payoutSchedule === 'monthly') {
        const lastPayoutDate = lastPayout ? new Date(lastPayout) : new Date();
        const nextMonth = new Date(lastPayoutDate);
        nextMonth.setMonth(nextMonth.getMonth() + 1);
        nextPayout = nextMonth.toISOString().split('T')[0];
      }

      setCommissionData({
        commission_rate: commissionRate,
        total_sales: totalSales,
        commission_earned: commissionEarned,
        commission_paid: commissionPaid,
        commission_pending: commissionPending,
        last_payout: lastPayout,
        next_payout: nextPayout
      });
    } catch (error) {
      console.error('Error fetching commission data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPayoutHistory = async () => {
    try {
      const { data } = await supabase
        .from('vendor_payouts')
        .select('*')
        .eq('vendor_id', user?.id)
        .order('processed_at', { ascending: false })
        .limit(10);

      setPayoutHistory(data || []);
    } catch (error) {
      console.error('Error fetching payout history:', error);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  const exportPayoutHistory = () => {
    const csvContent = [
      ['Date', 'Amount', 'Status', 'Notes'].join(','),
      ...payoutHistory.map(payout => [
        new Date(payout.processed_at).toLocaleDateString(),
        payout.amount,
        payout.status,
        payout.notes || ''
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payout-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="p-6">Loading commission data...</div>;
  }

  if (!commissionData) {
    return <div className="p-6">No commission data available</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Commission & Earnings</h1>
        <button
          onClick={exportPayoutHistory}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Export History
        </button>
      </div>

      {/* Commission Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Commission Rate</p>
              <p className="text-2xl font-bold text-gray-900">{commissionData.commission_rate}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Sales</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(commissionData.total_sales)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Commission Earned</p>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(commissionData.commission_earned)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Calendar className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Payout</p>
              <p className="text-2xl font-bold text-yellow-600">{formatPrice(commissionData.commission_pending)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Payout Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Payout Information</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Commission Paid:</span>
              <span className="font-semibold text-green-600">{formatPrice(commissionData.commission_paid)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Pending Payout:</span>
              <span className="font-semibold text-yellow-600">{formatPrice(commissionData.commission_pending)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Last Payout:</span>
              <span className="font-semibold">
                {commissionData.last_payout 
                  ? new Date(commissionData.last_payout).toLocaleDateString()
                  : 'No payouts yet'
                }
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Next Payout:</span>
              <span className="font-semibold">
                {commissionData.next_payout 
                  ? new Date(commissionData.next_payout).toLocaleDateString()
                  : 'TBD'
                }
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Commission Breakdown</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Sales:</span>
              <span className="font-semibold">{formatPrice(commissionData.total_sales)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Commission Rate:</span>
              <span className="font-semibold">{commissionData.commission_rate}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Commission Earned:</span>
              <span className="font-semibold text-green-600">{formatPrice(commissionData.commission_earned)}</span>
            </div>
            <div className="pt-2 border-t">
              <div className="flex justify-between">
                <span className="text-gray-600">Net Earnings:</span>
                <span className="font-bold text-lg text-green-600">
                  {formatPrice(commissionData.total_sales - commissionData.commission_earned)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payout History */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">Payout History</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Notes
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payoutHistory.map((payout) => (
                <tr key={payout.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(payout.processed_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                    {formatPrice(payout.amount)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      payout.status === 'processed' ? 'bg-green-100 text-green-800' :
                      payout.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {payout.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {payout.notes || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {payoutHistory.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No payout history available</p>
          </div>
        )}
      </div>
    </div>
  );
}