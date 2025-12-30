import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { DollarSign, Store, Calendar, Settings, TrendingUp, Download, Eye } from 'lucide-react';

interface VendorCommission {
  vendor_id: string;
  vendor_name: string;
  commission_rate: number;
  total_sales: number;
  commission_earned: number;
  commission_paid: number;
  commission_pending: number;
  last_payout: string | null;
  next_payout: string | null;
}

export default function VendorCommissionManagement() {
  const { user } = useAuth();
  const [vendors, setVendors] = useState<VendorCommission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVendor, setSelectedVendor] = useState<VendorCommission | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [defaultCommissionRate, setDefaultCommissionRate] = useState(5);
  const [payoutSchedule, setPayoutSchedule] = useState('monthly');

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchVendorCommissions();
      fetchPlatformSettings();
    }
  }, [user]);

  const fetchPlatformSettings = async () => {
    try {
      const { data } = await supabase
        .from('platform_settings')
        .select('*')
        .single();
      
      if (data) {
        setDefaultCommissionRate(data.default_commission_rate || 5);
        setPayoutSchedule(data.payout_schedule || 'monthly');
      }
    } catch (error) {
      console.error('Error fetching platform settings:', error);
    }
  };

  const fetchVendorCommissions = async () => {
    try {
      // Get all vendors
      const { data: vendorUsers } = await supabase
        .from('users')
        .select('id, business_name, full_name')
        .eq('role', 'vendor');

      // Get delivered orders for commission calculation
      const { data: orders } = await supabase
        .from('orders')
        .select('vendor_id, total, created_at')
        .eq('status', 'delivered')
        .not('vendor_id', 'is', null);

      // Get existing commission records
      const { data: commissionRecords } = await supabase
        .from('vendor_commissions')
        .select('*');

      // Calculate commissions for each vendor
      const vendorCommissions: VendorCommission[] = [];

      vendorUsers?.forEach(vendor => {
        const vendorOrders = orders?.filter(order => order.vendor_id === vendor.id) || [];
        const totalSales = vendorOrders.reduce((sum, order) => sum + (order.total || 0), 0);
        
        const commissionRecord = commissionRecords?.find(record => record.vendor_id === vendor.id);
        const commissionRate = commissionRecord?.commission_rate || defaultCommissionRate;
        const commissionEarned = totalSales * (commissionRate / 100);
        const commissionPaid = commissionRecord?.total_paid || 0;
        const commissionPending = commissionEarned - commissionPaid;

        vendorCommissions.push({
          vendor_id: vendor.id,
          vendor_name: vendor.business_name || vendor.full_name || 'Unknown Vendor',
          commission_rate: commissionRate,
          total_sales: totalSales,
          commission_earned: commissionEarned,
          commission_paid: commissionPaid,
          commission_pending: commissionPending,
          last_payout: commissionRecord?.last_payout || null,
          next_payout: calculateNextPayout(commissionRecord?.last_payout)
        });
      });

      setVendors(vendorCommissions.sort((a, b) => b.commission_pending - a.commission_pending));
    } catch (error) {
      console.error('Error fetching vendor commissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateNextPayout = (lastPayout: string | null) => {
    const now = new Date();
    const lastPayoutDate = lastPayout ? new Date(lastPayout) : new Date(now.getFullYear(), now.getMonth() - 1, 1);
    
    if (payoutSchedule === 'weekly') {
      const nextWeek = new Date(lastPayoutDate);
      nextWeek.setDate(nextWeek.getDate() + 7);
      return nextWeek.toISOString().split('T')[0];
    } else if (payoutSchedule === 'monthly') {
      const nextMonth = new Date(lastPayoutDate);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return nextMonth.toISOString().split('T')[0];
    }
    return null;
  };

  const updateCommissionRate = async (vendorId: string, newRate: number) => {
    try {
      const { error } = await supabase
        .from('vendor_commissions')
        .upsert({
          vendor_id: vendorId,
          commission_rate: newRate,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      
      await fetchVendorCommissions();
      alert('Commission rate updated successfully');
    } catch (error) {
      console.error('Error updating commission rate:', error);
      alert('Failed to update commission rate');
    }
  };

  const processPayout = async (vendorId: string, amount: number) => {
    if (!window.confirm(`Process payout of ${formatPrice(amount)} for this vendor?`)) {
      return;
    }

    try {
      // Record the payout
      const { error: payoutError } = await supabase
        .from('vendor_payouts')
        .insert({
          vendor_id: vendorId,
          amount: amount,
          status: 'processed',
          processed_by: user?.id,
          processed_at: new Date().toISOString()
        });

      if (payoutError) throw payoutError;

      // Update commission record
      const { error: commissionError } = await supabase
        .from('vendor_commissions')
        .upsert({
          vendor_id: vendorId,
          total_paid: (vendors.find(v => v.vendor_id === vendorId)?.commission_paid || 0) + amount,
          last_payout: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (commissionError) throw commissionError;

      await fetchVendorCommissions();
      alert('Payout processed successfully');
    } catch (error) {
      console.error('Error processing payout:', error);
      alert('Failed to process payout');
    }
  };

  const updatePlatformSettings = async () => {
    try {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          id: 1,
          default_commission_rate: defaultCommissionRate,
          payout_schedule: payoutSchedule,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      
      setShowSettings(false);
      await fetchVendorCommissions();
      alert('Platform settings updated successfully');
    } catch (error) {
      console.error('Error updating platform settings:', error);
      alert('Failed to update platform settings');
    }
  };

  const exportCommissionReport = () => {
    const csvContent = [
      ['Vendor', 'Commission Rate', 'Total Sales', 'Commission Earned', 'Commission Paid', 'Commission Pending', 'Last Payout'].join(','),
      ...vendors.map(vendor => [
        vendor.vendor_name,
        `${vendor.commission_rate}%`,
        vendor.total_sales,
        vendor.commission_earned,
        vendor.commission_paid,
        vendor.commission_pending,
        vendor.last_payout || 'Never'
      ].join(','))
    ].join('\\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vendor-commissions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
    return <div className="p-6">Loading vendor commissions...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Vendor Commission Management</h1>
        
        <div className="flex gap-2">
          <button
            onClick={() => setShowSettings(true)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button
            onClick={exportCommissionReport}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Store className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Vendors</p>
              <p className="text-2xl font-bold text-gray-900">{vendors.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Commissions Earned</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatPrice(vendors.reduce((sum, v) => sum + v.commission_earned, 0))}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Payouts</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatPrice(vendors.reduce((sum, v) => sum + v.commission_pending, 0))}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Commission Rate</p>
              <p className="text-2xl font-bold text-gray-900">
                {vendors.length > 0 ? (vendors.reduce((sum, v) => sum + v.commission_rate, 0) / vendors.length).toFixed(1) : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Vendors Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vendor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Commission Rate
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Sales
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Commission Earned
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pending Payout
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Payout
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {vendors.map((vendor) => (
                <tr key={vendor.vendor_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="p-2 bg-blue-100 rounded-lg mr-3">
                        <Store className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {vendor.vendor_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          ID: {vendor.vendor_id.slice(-8)}
                        </div>
                      </div>
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                      {vendor.commission_rate}%
                    </span>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {formatPrice(vendor.total_sales)}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-green-600">
                      {formatPrice(vendor.commission_earned)}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className={`text-sm font-medium ${
                      vendor.commission_pending > 0 ? 'text-yellow-600' : 'text-gray-500'
                    }`}>
                      {formatPrice(vendor.commission_pending)}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {vendor.last_payout ? new Date(vendor.last_payout).toLocaleDateString() : 'Never'}
                    </div>
                  </td>
                  
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedVendor(vendor)}
                        className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        Manage
                      </button>
                      {vendor.commission_pending > 0 && (
                        <button
                          onClick={() => processPayout(vendor.vendor_id, vendor.commission_pending)}
                          className="text-green-600 hover:text-green-900"
                        >
                          Pay Out
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {vendors.length === 0 && (
          <div className="text-center py-12">
            <Store className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No vendors found</p>
          </div>
        )}
      </div>

      {/* Vendor Management Modal */}
      {selectedVendor && (
        <VendorCommissionModal
          vendor={selectedVendor}
          onClose={() => setSelectedVendor(null)}
          onUpdateRate={updateCommissionRate}
          onProcessPayout={processPayout}
          formatPrice={formatPrice}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          defaultCommissionRate={defaultCommissionRate}
          payoutSchedule={payoutSchedule}
          onUpdateRate={setDefaultCommissionRate}
          onUpdateSchedule={setPayoutSchedule}
          onSave={updatePlatformSettings}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}

// Vendor Commission Modal Component
function VendorCommissionModal({ vendor, onClose, onUpdateRate, onProcessPayout, formatPrice }: any) {
  const [newRate, setNewRate] = useState(vendor.commission_rate);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Manage {vendor.vendor_name}</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">×</button>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Total Sales</p>
                <p className="text-xl font-bold">{formatPrice(vendor.total_sales)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Commission Earned</p>
                <p className="text-xl font-bold text-green-600">{formatPrice(vendor.commission_earned)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Commission Paid</p>
                <p className="text-xl font-bold text-blue-600">{formatPrice(vendor.commission_paid)}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600">Pending Payout</p>
                <p className="text-xl font-bold text-yellow-600">{formatPrice(vendor.commission_pending)}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Commission Rate (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={newRate}
                onChange={(e) => setNewRate(parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <button
                onClick={() => onUpdateRate(vendor.vendor_id, newRate)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Update Rate
              </button>
              
              {vendor.commission_pending > 0 && (
                <button
                  onClick={() => onProcessPayout(vendor.vendor_id, vendor.commission_pending)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Process Payout ({formatPrice(vendor.commission_pending)})
                </button>
              )}
              
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Settings Modal Component
function SettingsModal({ defaultCommissionRate, payoutSchedule, onUpdateRate, onUpdateSchedule, onSave, onClose }: any) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Platform Settings</h2>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">×</button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Default Commission Rate (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={defaultCommissionRate}
                onChange={(e) => onUpdateRate(parseFloat(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Payout Schedule</label>
              <select
                value={payoutSchedule}
                onChange={(e) => onUpdateSchedule(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 mt-6 pt-4 border-t">
            <button
              onClick={onSave}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Save Settings
            </button>
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}