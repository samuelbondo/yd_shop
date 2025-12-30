import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { CreditCard, Phone, User, Building } from 'lucide-react';

interface VendorPaymentInfoProps {
  vendorId: string | null;
  productId: string;
}

export default function VendorPaymentInfo({ vendorId, productId }: VendorPaymentInfoProps) {
  const [paymentInfo, setPaymentInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPaymentInfo();
  }, [vendorId, productId]);

  const fetchPaymentInfo = async () => {
    setLoading(true);
    try {
      if (!vendorId) {
        // Admin product - get admin payment settings
        const { data } = await supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'admin_payment_settings')
          .single();
        
        if (data?.value) {
          setPaymentInfo({
            ...data.value,
            is_admin: true
          });
        } else {
          // Fallback admin settings
          setPaymentInfo({
            business_name: 'Young Devs Market',
            momo_number: '0781234567',
            momo_name: 'Young Devs Market',
            airtel_number: '0731234567', 
            airtel_name: 'Young Devs Market',
            payment_instructions: 'Send payment to the number above and upload proof of payment.',
            is_admin: true
          });
        }
      } else {
        // Vendor product - get vendor payment info
        const { data } = await supabase
          .from('vendor_profiles')
          .select('business_name, momo_number, momo_name, airtel_number, airtel_name, payment_instructions')
          .eq('id', vendorId)
          .single();
        
        if (data) {
          setPaymentInfo({
            ...data,
            is_admin: false
          });
        }
      }
    } catch (error) {
      console.error('Error fetching payment info:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (!paymentInfo) {
    return (
      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-gray-500 text-sm">Payment information not available</p>
      </div>
    );
  }

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-3">
        <CreditCard className="w-5 h-5 text-blue-600" />
        <h4 className="font-semibold text-blue-900">Payment Information</h4>
      </div>
      
      <div className="space-y-2 text-sm">
        <div className="flex items-center gap-2">
          <Building className="w-4 h-4 text-blue-600" />
          <span className="font-medium">{paymentInfo.business_name}</span>
          {paymentInfo.is_admin && (
            <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">Official Store</span>
          )}
        </div>
        
        {paymentInfo.momo_number && (
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-orange-600" />
            <span>MTN MoMo: {paymentInfo.momo_number}</span>
            {paymentInfo.momo_name && (
              <span className="text-gray-600">({paymentInfo.momo_name})</span>
            )}
          </div>
        )}
        
        {paymentInfo.airtel_number && (
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-red-600" />
            <span>Airtel Money: {paymentInfo.airtel_number}</span>
            {paymentInfo.airtel_name && (
              <span className="text-gray-600">({paymentInfo.airtel_name})</span>
            )}
          </div>
        )}
        
        {paymentInfo.payment_instructions && (
          <div className="mt-3 p-2 bg-blue-100 rounded text-blue-800">
            <p className="text-xs">{paymentInfo.payment_instructions}</p>
          </div>
        )}
      </div>
    </div>
  );
}