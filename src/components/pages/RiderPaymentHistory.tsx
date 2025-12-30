import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Truck, DollarSign, TrendingUp, Clock, CheckCircle, Calendar } from 'lucide-react';

export default function RiderPaymentHistory() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalEarnings: 0,
    totalDeliveries: 0,
    thisMonthEarnings: 0,
    thisMonthDeliveries: 0,
    averagePerDelivery: 0
  });
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('all');

  useEffect(() => {
    if (user?.id) {
      fetchDeliveryData();
    }
  }, [user, dateFilter]);

  const fetchDeliveryData = async () => {
    try {
      // Get rider profile
      const { data: riderProfile } = await supabase
        .from('rider_profiles')
        .select('id')
        .eq('user_id', user?.id)
        .single();

      if (!riderProfile) return;

      let query = supabase
        .from('orders')
        .select(`
          id, order_number, customer_name, delivery_fee, total,
          created_at, updated_at, status,
          vendor:vendor_profiles(business_name)
        `)
        .eq('rider_id', riderProfile.id)
        .eq('status', 'delivered')
        .order('updated_at', { ascending: false });

      // Apply date filter
      if (dateFilter !== 'all') {
        const now = new Date();
        let startDate = new Date();
        
        switch (dateFilter) {
          case 'today':
            startDate.setHours(0, 0, 0, 0);
            break;
          case 'week':
            startDate.setDate(now.getDate() - 7);
            break;
          case 'month':
            startDate.setMonth(now.getMonth() - 1);
            break;
        }
        
        query = query.gte('updated_at', startDate.toISOString());
      }

      const { data: deliveriesData } = await query;
      setDeliveries(deliveriesData || []);

      // Calculate stats
      const totalEarnings = deliveriesData?.reduce((sum, d) => sum + (d.delivery_fee || 0), 0) || 0;
      const totalDeliveries = deliveriesData?.length || 0;
      
      const thisMonth = new Date();
      thisMonth.setDate(1);
      const thisMonthData = deliveriesData?.filter(d => new Date(d.updated_at) >= thisMonth) || [];
      const thisMonthEarnings = thisMonthData.reduce((sum, d) => sum + (d.delivery_fee || 0), 0);
      const thisMonthDeliveries = thisMonthData.length;
      
      const averagePerDelivery = totalDeliveries > 0 ? totalEarnings / totalDeliveries : 0;

      setStats({
        totalEarnings,
        totalDeliveries,
        thisMonthEarnings,
        thisMonthDeliveries,
        averagePerDelivery
      });
    } catch (error) {
      console.error('Error fetching delivery data:', error);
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

  if (loading) return <div className="p-6">Loading delivery history...</div>;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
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
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Truck className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.totalDeliveries}</p>
              <p className="text-sm text-gray-500">Total Deliveries</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(stats.thisMonthEarnings)}</p>
              <p className="text-sm text-gray-500">This Month</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.thisMonthDeliveries}</p>
              <p className="text-sm text-gray-500">Month Deliveries</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-xl p-4 border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(stats.averagePerDelivery)}</p>
              <p className="text-sm text-gray-500">Avg per Delivery</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Delivery History */}
      <div className="bg-white rounded-xl border">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="font-semibold">Delivery History</h2>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">Last 7 Days</option>
            <option value="month">Last 30 Days</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left">Order</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Vendor</th>
                <th className="px-4 py-3 text-left">Order Total</th>
                <th className="px-4 py-3 text-left">Delivery Fee</th>
                <th className="px-4 py-3 text-left">Delivered At</th>
              </tr>
            </thead>
            <tbody>
              {deliveries.map((delivery) => (
                <tr key={delivery.id} className="border-b">
                  <td className="px-4 py-3">#{delivery.order_number}</td>
                  <td className="px-4 py-3">{delivery.customer_name}</td>
                  <td className="px-4 py-3">{delivery.vendor?.business_name || 'Platform'}</td>
                  <td className="px-4 py-3">{formatPrice(delivery.total)}</td>
                  <td className="px-4 py-3 text-green-600 font-semibold">{formatPrice(delivery.delivery_fee)}</td>
                  <td className="px-4 py-3">{new Date(delivery.updated_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {deliveries.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No deliveries found for the selected period
            </div>
          )}
        </div>
      </div>
    </div>
  );
}