import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { DeliveryService } from '../../lib/deliveryService';
import { supabase } from '../../lib/supabase';
import { Package, MapPin, CheckCircle, Upload } from 'lucide-react';

export default function MyDeliveries() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (user?.id) {
      fetchDeliveries();
    }
  }, [user?.id]);

  const fetchDeliveries = async () => {
    try {
      const data = await DeliveryService.getRiderDeliveries();
      setDeliveries(data);
    } catch (error) {
      console.error('Failed to fetch deliveries:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (deliveryId: string, status: string) => {
    setUpdating(deliveryId);
    try {
      await DeliveryService.updateDeliveryStatus(deliveryId, status);
      await fetchDeliveries();
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdating(null);
    }
  };

  const uploadProof = async (deliveryId: string, file: File) => {
    setUpdating(deliveryId);
    try {
      const fileName = `${user?.id}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from('delivery-photos')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('delivery-photos')
        .getPublicUrl(fileName);

      await DeliveryService.updateDeliveryStatus(deliveryId, 'delivered', publicUrl);
      await fetchDeliveries();
    } catch (error) {
      console.error('Failed to upload proof:', error);
    } finally {
      setUpdating(null);
    }
  };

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

        {deliveries.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Deliveries</h2>
            <p className="text-gray-600">You don't have any deliveries assigned yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {deliveries.map((delivery) => (
              <div key={delivery.id} className="bg-white rounded-xl p-6 border">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">
                    Order #{String(delivery.orders?.id).slice(-8)}
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    delivery.status === 'delivered' ? 'bg-green-100 text-green-800' :
                    delivery.status === 'out_for_delivery' ? 'bg-purple-100 text-purple-800' :
                    delivery.status === 'picked_up' ? 'bg-orange-100 text-orange-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {delivery.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-1">
                    <strong>Address:</strong> {delivery.orders?.delivery_address}
                  </p>
                  <p className="text-sm text-gray-500">
                    {delivery.orders?.locations?.district} / {delivery.orders?.locations?.sector}
                  </p>
                </div>

                {delivery.notes && (
                  <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-800">{delivery.notes}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  {delivery.status === 'assigned' && (
                    <button
                      onClick={() => updateStatus(delivery.id, 'picked_up')}
                      disabled={updating === delivery.id}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-gray-300"
                    >
                      <Package className="w-4 h-4" />
                      {updating === delivery.id ? 'Updating...' : 'Mark Picked Up'}
                    </button>
                  )}

                  {delivery.status === 'picked_up' && (
                    <button
                      onClick={() => updateStatus(delivery.id, 'out_for_delivery')}
                      disabled={updating === delivery.id}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:bg-gray-300"
                    >
                      <MapPin className="w-4 h-4" />
                      {updating === delivery.id ? 'Updating...' : 'Out for Delivery'}
                    </button>
                  )}

                  {delivery.status === 'out_for_delivery' && (
                    <label className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition cursor-pointer">
                      <CheckCircle className="w-4 h-4" />
                      {updating === delivery.id ? 'Uploading...' : 'Mark Delivered'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadProof(delivery.id, file);
                        }}
                      />
                    </label>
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