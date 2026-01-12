import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { DeliveryService } from '../../lib/deliveryService';
import { Truck, User, MapPin, FileText } from 'lucide-react';

interface CreateDeliveryProps {
  order: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateDelivery({ order, onClose, onSuccess }: CreateDeliveryProps) {
  const [riders, setRiders] = useState<any[]>([]);
  const [selectedRider, setSelectedRider] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRiders();
  }, []);

  // Fetch riders (admin-only)
  const fetchRiders = async () => {
    try {
      const riders = await DeliveryService.getApprovedRiders();
      // Get rider names from users table
      const riderIds = riders.map(r => r.user_id);
      const { data: users } = await supabase
        .from('users')
        .select('id, full_name')
        .in('id', riderIds);
      
      // Combine rider data with user names
      const ridersWithNames = riders.map(rider => ({
        ...rider,
        full_name: users?.find(u => u.id === rider.user_id)?.full_name || 'Unknown'
      }));
      
      setRiders(ridersWithNames);
    } catch (error: any) {
      console.error('Failed to fetch riders:', error);
      setError('Failed to load riders');
    }
  };

  // Create delivery (ADMIN ACTION)
  const handleCreateDelivery = async () => {
    if (!selectedRider) {
      setError('Please select a rider');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await DeliveryService.createDelivery({
        order_id: order.id,
        rider_id: selectedRider,
        notes: notes || undefined
      });
      onSuccess();
    } catch (error: any) {
      console.error('Failed to create delivery:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-6">
          <Truck className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900">Create Delivery</h2>
        </div>

        <div className="space-y-4">
          {/* Order ID (read-only) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Order ID</label>
            <div className="w-full px-4 py-3 border rounded-lg bg-gray-50 text-gray-700">
              #{String(order.id).slice(-8)}
            </div>
          </div>

          {/* Rider (dropdown: approved riders) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Rider *</label>
            <select
              value={selectedRider}
              onChange={(e) => setSelectedRider(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select a rider</option>
              {riders.map((rider) => (
                <option key={rider.user_id} value={rider.user_id}>
                  {rider.full_name || 'Unknown'} — {rider.locations?.district || 'Unknown'} / {rider.locations?.sector || 'Unknown'}
                </option>
              ))}
            </select>
          </div>

          {/* Initial Status (default: assigned) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Initial Status</label>
            <div className="w-full px-4 py-3 border rounded-lg bg-gray-50 text-gray-700">
              Assigned
            </div>
          </div>

          {/* Notes (admin → rider) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Instructions for the rider..."
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleCreateDelivery}
            disabled={!selectedRider || loading}
            className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition disabled:bg-gray-300"
          >
            {loading ? 'Creating...' : 'Create Delivery'}
          </button>
        </div>
      </div>
    </div>
  );
}