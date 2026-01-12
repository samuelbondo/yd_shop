import React, { useState } from 'react';
import { Truck } from 'lucide-react';
import CreateDelivery from './CreateDelivery';

interface AdminDeliveryButtonProps {
  order: any;
  onDeliveryCreated?: () => void;
}

export default function AdminDeliveryButton({ order, onDeliveryCreated }: AdminDeliveryButtonProps) {
  const [showCreateDelivery, setShowCreateDelivery] = useState(false);

  const handleSuccess = () => {
    setShowCreateDelivery(false);
    onDeliveryCreated?.();
  };

  return (
    <>
      <button
        onClick={() => setShowCreateDelivery(true)}
        className="inline-flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
      >
        <Truck className="w-4 h-4" />
        Create Delivery
      </button>

      {showCreateDelivery && (
        <CreateDelivery
          order={order}
          onClose={() => setShowCreateDelivery(false)}
          onSuccess={handleSuccess}
        />
      )}
    </>
  );
}