import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Package, UserCheck, Truck, MapPin, CheckCircle, Clock } from 'lucide-react';

interface DeliveryTimelineProps {
  orderId: string;
}

export default function DeliveryTimeline({ orderId }: DeliveryTimelineProps) {
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOrderDelivery();
  }, [orderId]);

  // Fetch order + delivery
  const fetchOrderDelivery = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select(`
          id,
          status,
          created_at,
          delivery_tracking (
            status,
            picked_up_at,
            delivered_at,
            created_at
          ),
          locations (
            estimated_delivery_minutes
          )
        `)
        .eq('id', orderId)
        .single();

      if (error) throw error;
      setOrderData(data);
    } catch (error: any) {
      console.error('Failed to fetch order delivery:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const getTimelineSteps = () => {
    const steps = [
      {
        id: 'confirmed',
        label: 'Order Confirmed',
        icon: Package,
        completed: orderData?.status === 'confirmed' || orderData?.delivery_tracking,
        timestamp: orderData?.created_at
      }
    ];

    if (orderData?.delivery_tracking) {
      const delivery = orderData.delivery_tracking;
      
      steps.push({
        id: 'assigned',
        label: 'Rider Assigned',
        icon: UserCheck,
        completed: true,
        timestamp: delivery.created_at
      });

      steps.push({
        id: 'picked_up',
        label: 'Picked Up',
        icon: Truck,
        completed: delivery.status === 'picked_up' || delivery.status === 'out_for_delivery' || delivery.status === 'delivered',
        timestamp: delivery.picked_up_at
      });

      steps.push({
        id: 'out_for_delivery',
        label: 'Out for Delivery',
        icon: MapPin,
        completed: delivery.status === 'out_for_delivery' || delivery.status === 'delivered',
        timestamp: null // We don't track this timestamp separately
      });

      steps.push({
        id: 'delivered',
        label: 'Delivered',
        icon: CheckCircle,
        completed: delivery.status === 'delivered',
        timestamp: delivery.delivered_at
      });
    }

    return steps;
  };

  const formatTimestamp = (timestamp: string | null) => {
    if (!timestamp) return null;
    return new Date(timestamp).toLocaleString('en-RW', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 border">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl p-6 border">
        <p className="text-red-600">Failed to load delivery status</p>
      </div>
    );
  }

  const steps = getTimelineSteps();
  const estimatedMinutes = orderData?.locations?.estimated_delivery_minutes;

  return (
    <div className="bg-white rounded-xl p-6 border">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Delivery Status</h3>
      
      {/* Optional: Delivery SLA Display (Frontend Only) */}
      {estimatedMinutes && !orderData?.delivery_tracking?.delivered_at && (
        <div className="mb-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <Clock className="w-4 h-4 inline mr-1" />
            Estimated delivery: ~{estimatedMinutes} minutes
          </p>
        </div>
      )}

      <div className="space-y-4">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isLast = index === steps.length - 1;
          
          return (
            <div key={step.id} className="flex items-start gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step.completed 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-gray-100 text-gray-400'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                {!isLast && (
                  <div className={`w-0.5 h-8 mt-2 ${
                    step.completed ? 'bg-green-200' : 'bg-gray-200'
                  }`}></div>
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={`font-medium ${
                    step.completed ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {step.label}
                  </p>
                  {step.timestamp && (
                    <p className="text-sm text-gray-500">
                      {formatTimestamp(step.timestamp)}
                    </p>
                  )}
                </div>
                
                {step.completed && !step.timestamp && step.id !== 'out_for_delivery' && (
                  <p className="text-sm text-gray-400">Completed</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!orderData?.delivery_tracking && (
        <div className="mt-4 p-3 bg-yellow-50 rounded-lg">
          <p className="text-sm text-yellow-800">
            Your order is confirmed and waiting for rider assignment.
          </p>
        </div>
      )}
    </div>
  );
}