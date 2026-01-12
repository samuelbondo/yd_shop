import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { DeliveryService } from '../../lib/deliveryService';
import { Package, MapPin, Clock, CheckCircle, Camera, Upload } from 'lucide-react';

interface RiderDashboardProps {
  onNavigate: (page: string) => void;
}

export default function RiderDashboard({ onNavigate }: RiderDashboardProps) {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchDeliveries();
    }
  }, [user?.id]);

  // Fetch deliveries (RLS ensures rider sees only assigned deliveries)
  const fetchDeliveries = async () => {
    try {
      setLoading(true);
      const deliveries = await DeliveryService.getRiderDeliveries();
      setDeliveries(deliveries);
    } catch (error: any) {
      console.error('Failed to fetch deliveries:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Update status
  const updateDeliveryStatus = async (deliveryId: string, newStatus: string, additionalData: any = {}) => {
    setUpdatingStatus(deliveryId);
    try {
      await DeliveryService.updateDeliveryStatus(
        deliveryId, 
        newStatus, 
        additionalData.delivery_photo_url
      );
      await fetchDeliveries();
    } catch (error: any) {
      console.error('Failed to update status:', error);
      setError(error.message);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleFileUpload = async (deliveryId: string, file: File) => {
    try {
      const fileName = `${user?.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('delivery-photos')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('delivery-photos')
        .getPublicUrl(fileName);

      await updateDeliveryStatus(deliveryId, 'delivered', {
        delivery_photo_url: publicUrl
      });
    } catch (error: any) {
      console.error('Failed to upload photo:', error);
      setError(error.message);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'bg-blue-100 text-blue-800';
      case 'picked_up': return 'bg-orange-100 text-orange-800';
      case 'out_for_delivery': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getAvailableActions = (delivery: any) => {
    const actions = [];
    switch (delivery.status) {
      case 'assigned':
        actions.push({ label: 'Mark as Picked Up', action: 'picked_up', icon: Package });
        break;
      case 'picked_up':
        actions.push({ label: 'Out for Delivery', action: 'out_for_delivery', icon: MapPin });
        break;
      case 'out_for_delivery':
        actions.push({ label: 'Mark as Delivered', action: 'delivered', icon: CheckCircle, requiresPhoto: true });
        break;
    }
    return actions;
  };

  if (!user) {
    onNavigate('auth');
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading deliveries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">My Deliveries</h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {deliveries.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Deliveries Assigned</h2>
            <p className="text-gray-600">You don't have any deliveries assigned yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {deliveries.map((delivery) => (
              <div key={delivery.id} className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      Order #{String(delivery.orders?.id).slice(-8)}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {delivery.orders?.customer_name} • {formatPrice(delivery.orders?.total || 0)}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(delivery.status)}`}>
                    {delivery.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Delivery Address</h4>
                    <p className="text-sm text-gray-600">
                      {delivery.orders?.delivery_address}
                    </p>
                    <p className="text-sm text-gray-500">
                      {delivery.orders?.locations?.province} / {delivery.orders?.locations?.district} / {delivery.orders?.locations?.sector}
                    </p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Customer Contact</h4>
                    <p className="text-sm text-gray-600">{delivery.orders?.customer_phone}</p>
                  </div>
                </div>

                {delivery.notes && (
                  <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-1">Admin Notes</h4>
                    <p className="text-sm text-blue-800">{delivery.notes}</p>
                  </div>
                )}

                {/* Rider Actions */}
                <div className="flex flex-wrap gap-2">
                  {getAvailableActions(delivery).map((action) => (
                    <div key={action.action}>
                      {action.requiresPhoto ? (
                        <label className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition cursor-pointer">
                          <action.icon className="w-4 h-4" />
                          {action.label}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileUpload(delivery.id, file);
                            }}
                          />
                        </label>
                      ) : (
                        <button
                          onClick={() => updateDeliveryStatus(delivery.id, action.action)}
                          disabled={updatingStatus === delivery.id}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-gray-300"
                        >
                          <action.icon className="w-4 h-4" />
                          {updatingStatus === delivery.id ? 'Updating...' : action.label}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Timestamps */}
                <div className="mt-4 pt-4 border-t text-xs text-gray-500 space-y-1">
                  {delivery.picked_up_at && (
                    <p>Picked up: {new Date(delivery.picked_up_at).toLocaleString()}</p>
                  )}
                  {delivery.delivered_at && (
                    <p>Delivered: {new Date(delivery.delivered_at).toLocaleString()}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}