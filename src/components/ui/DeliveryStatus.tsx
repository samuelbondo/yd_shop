import React from 'react';
import { Package, User, Truck, MapPin, Clock } from 'lucide-react';

interface DeliveryStatusProps {
  order: any;
}

export default function DeliveryStatus({ order }: DeliveryStatusProps) {
  const delivery = order.delivery_tracking;
  const estimatedMinutes = order.locations?.estimated_delivery_minutes || 60;
  
  // Read-only timeline steps
  const steps = [
    { 
      key: 'confirmed', 
      label: 'Order confirmed', 
      icon: Package, 
      completed: true,
      timestamp: order.created_at
    },
    { 
      key: 'assigned', 
      label: 'Rider assigned', 
      icon: User, 
      completed: !!delivery,
      timestamp: delivery?.created_at
    },
    { 
      key: 'picked_up', 
      label: 'Picked up', 
      icon: Package, 
      completed: delivery?.status === 'picked_up' || delivery?.status === 'out_for_delivery' || delivery?.status === 'delivered',
      timestamp: delivery?.picked_up_at
    },
    { 
      key: 'out_for_delivery', 
      label: 'Out for delivery', 
      icon: Truck, 
      completed: delivery?.status === 'out_for_delivery' || delivery?.status === 'delivered'
    },
    { 
      key: 'delivered', 
      label: 'Delivered', 
      icon: MapPin, 
      completed: delivery?.status === 'delivered',
      timestamp: delivery?.delivered_at
    }
  ];

  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium text-gray-900">Delivery Status</h4>
        <div className="flex items-center gap-1 text-sm text-gray-500">
          <Clock className="w-4 h-4" />
          <span>~{estimatedMinutes} min</span>
        </div>
      </div>
      
      <div className="space-y-3">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.key} className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                step.completed 
                  ? 'bg-green-100 text-green-600' 
                  : 'bg-gray-100 text-gray-400'
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className={`text-sm font-medium ${
                  step.completed ? 'text-gray-900' : 'text-gray-500'
                }`}>
                  {step.label}
                </p>
                {step.timestamp && (
                  <p className="text-xs text-gray-500">
                    {new Date(step.timestamp).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}