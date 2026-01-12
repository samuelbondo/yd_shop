import React, { useState, useEffect } from 'react';
import { DeliveryService } from '../../lib/deliveryService';
import { Package, Truck, MapPin, CheckCircle, Clock } from 'lucide-react';

interface UserDeliveryStatusProps {
  orderId: string;
}

export default function UserDeliveryStatus({ orderId }: UserDeliveryStatusProps) {
  const [deliveryData, setDeliveryData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeliveryStatus();
  }, [orderId]);

  const fetchDeliveryStatus = async () => {
    try {
      const data = await DeliveryService.getDeliveryWithOrder(orderId);
      setDeliveryData(data);
    } catch (error) {
      console.error('Failed to fetch delivery status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-4 border">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  if (!deliveryData?.delivery_tracking) {
    return (
      <div className="bg-white rounded-lg p-4 border">
        <h3 className="font-medium text-gray-900 mb-2">Delivery Status</h3>
        <p className="text-sm text-gray-600">Order confirmed - waiting for rider assignment</p>
      </div>
    );
  }

  const delivery = deliveryData.delivery_tracking;
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'assigned': return Truck;
      case 'picked_up': return Package;
      case 'out_for_delivery': return MapPin;
      case 'delivered': return CheckCircle;
      default: return Clock;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'assigned': return 'text-blue-600';
      case 'picked_up': return 'text-orange-600';
      case 'out_for_delivery': return 'text-purple-600';
      case 'delivered': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const StatusIcon = getStatusIcon(delivery.status);

  return (
    <div className="bg-white rounded-lg p-4 border">
      <h3 className="font-medium text-gray-900 mb-3">Delivery Status</h3>
      
      <div className="flex items-center gap-3 mb-3">
        <StatusIcon className={`w-5 h-5 ${getStatusColor(delivery.status)}`} />
        <span className="font-medium capitalize">
          {delivery.status.replace('_', ' ')}
        </span>
      </div>

      <div className="text-sm text-gray-600 space-y-1">
        {delivery.created_at && (
          <p>Assigned: {new Date(delivery.created_at).toLocaleString()}</p>
        )}
        {delivery.picked_up_at && (
          <p>Picked up: {new Date(delivery.picked_up_at).toLocaleString()}</p>
        )}
        {delivery.delivered_at && (
          <p>Delivered: {new Date(delivery.delivered_at).toLocaleString()}</p>
        )}
      </div>
    </div>
  );
}