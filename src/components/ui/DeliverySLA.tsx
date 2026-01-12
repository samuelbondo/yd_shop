import React, { useState, useEffect } from 'react';
import { DeliveryService } from '../../lib/deliveryService';
import { Clock } from 'lucide-react';

interface DeliverySLAProps {
  locationId: string;
  className?: string;
}

export default function DeliverySLA({ locationId, className = '' }: DeliverySLAProps) {
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(60);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSLA();
  }, [locationId]);

  const fetchSLA = async () => {
    try {
      setLoading(true);
      const minutes = await DeliveryService.getLocationSLA(locationId);
      setEstimatedMinutes(minutes);
    } catch (error) {
      console.error('Failed to fetch SLA:', error);
      // Keep default 60 minutes on error
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`flex items-center gap-2 text-gray-500 ${className}`}>
        <Clock className="w-4 h-4 animate-pulse" />
        <span className="text-sm">Loading...</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 text-blue-600 ${className}`}>
      <Clock className="w-4 h-4" />
      <span className="text-sm">
        Estimated delivery: ~{estimatedMinutes} minutes
      </span>
    </div>
  );
}