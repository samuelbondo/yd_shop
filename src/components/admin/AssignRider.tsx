import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { DeliveryService } from '../../lib/deliveryService';
import { UserCheck, AlertTriangle } from 'lucide-react';

interface AssignRiderProps {
  delivery: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AssignRider({ delivery, onClose, onSuccess }: AssignRiderProps) {
  const [riders, setRiders] = useState<any[]>([]);
  const [selectedRider, setSelectedRider] = useState(delivery.rider_id || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    fetchRiders();
  }, []);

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

  const handleAssignRider = () => {
    if (!selectedRider) {
      setError('Please select a rider');
      return;
    }
    setShowConfirmation(true);
  };

  // Reassignment logic
  const confirmAssignment = async () => {
    setLoading(true);
    setError(null);

    try {
      await DeliveryService.reassignRider(delivery.id, selectedRider);
      onSuccess();
    } catch (error: any) {
      console.error('Failed to assign rider:', error);
      setError(error.message);
    } finally {
      setLoading(false);
      setShowConfirmation(false);
    }
  };

  const currentRider = riders.find(r => r.user_id === delivery.rider_id);
  const newRider = riders.find(r => r.user_id === selectedRider);

  if (showConfirmation) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-xl max-w-md w-full p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-orange-500" />
            <h3 className="text-lg font-bold text-gray-900">Confirm Rider Assignment</h3>
          </div>
          
          <div className="space-y-3 mb-6">
            {currentRider && (
              <p className="text-sm text-gray-600">
                <strong>Current:</strong> {currentRider.full_name}
              </p>
            )}
            <p className="text-sm text-gray-600">
              <strong>New:</strong> {newRider?.full_name}
            </p>
            <p className="text-sm text-orange-700 bg-orange-50 p-3 rounded-lg">
              This will {currentRider ? 'reassign' : 'assign'} the delivery and reset status to "assigned".
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowConfirmation(false)}
              className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              onClick={confirmAssignment}
              disabled={loading}
              className="flex-1 py-3 bg-orange-600 text-white rounded-lg font-medium hover:bg-orange-700 transition disabled:bg-gray-300"
            >
              {loading ? 'Assigning...' : 'Confirm'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center gap-3 mb-6">
          <UserCheck className="w-6 h-6 text-blue-600" />
          <h2 className="text-xl font-bold text-gray-900">
            {delivery.rider_id ? 'Change Rider' : 'Assign Rider'}
          </h2>
        </div>

        {/* Show current rider (if assigned) */}
        {currentRider && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Current Rider:</strong> {currentRider.full_name} — {currentRider.locations?.district} / {currentRider.locations?.sector}
            </p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Rider *</label>
            <select
              value={selectedRider}
              onChange={(e) => setSelectedRider(e.target.value)}
              className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Choose a rider</option>
              {riders.map((rider) => (
                <option key={rider.user_id} value={rider.user_id}>
                  {rider.full_name || 'Unknown'} — {rider.locations?.district || 'Unknown'} / {rider.locations?.sector || 'Unknown'}
                </option>
              ))}
            </select>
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
            onClick={handleAssignRider}
            disabled={!selectedRider || loading}
            className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition disabled:bg-gray-300"
          >
            {delivery.rider_id ? 'Change Rider' : 'Assign Rider'}
          </button>
        </div>
      </div>
    </div>
  );
}