import React, { useState, useEffect } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatform } from '../../contexts/PlatformContext';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Upload, Check, AlertCircle } from 'lucide-react';

interface CheckoutPageProps {
  onNavigate: (page: string) => void;
}

export default function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const { items, getSubtotal, clearCart } = useCart();
  const { user } = useAuth();
  const { settings } = usePlatform();
  
  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'mtn_momo' | 'airtel_money'>('mtn_momo');
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumbers, setOrderNumbers] = useState<string[]>([]);
  const [paymentProof, setPaymentProof] = useState<FileList | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Required UI elements
  const [locations, setLocations] = useState<any[]>([]);
  const [deliveryLocationId, setDeliveryLocationId] = useState<string>('');
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [deliveryNotes, setDeliveryNotes] = useState('');

  const [customerInfo, setCustomerInfo] = useState({
    name: user?.full_name || '',
    phone: user?.phone || '',
    email: user?.email || ''
  });

  useEffect(() => {
    fetchLocations();
  }, []);

  // FETCH DELIVERY LOCATIONS
  const fetchLocations = async () => {
    try {
      const { data, error } = await supabase
        .from('locations')
        .select('id, province, district, sector, delivery_fee')
        .eq('is_active', true)
        .order('province');
      
      if (error) throw error;
      setLocations(data || []);
    } catch (error) {
      console.error('Failed to fetch locations:', error);
    }
  };

  // DELIVERY FEE CALCULATION (BACKEND ONLY)
  const calculateDeliveryFee = async (locationId: string) => {
    if (!locationId) {
      setDeliveryFee(0);
      return;
    }
    try {
      const { data, error } = await supabase.rpc(
        'calculate_delivery_fee',
        {
          p_location_id: locationId,
          p_order_total: getSubtotal()
        }
      );
      if (!error) {
        setDeliveryFee(data || 0);
      }
    } catch (error) {
      console.error('Failed to calculate delivery fee:', error);
      setDeliveryFee(0);
    }
  };

  useEffect(() => {
    if (deliveryLocationId) {
      calculateDeliveryFee(deliveryLocationId);
    }
  }, [deliveryLocationId, getSubtotal()]);

  // Redirect to cart if empty
  useEffect(() => {
    if (items.length === 0 && !orderPlaced) {
      onNavigate('cart');
    }
  }, [items.length, orderPlaced, onNavigate]);

  // AUTH REQUIRED - Redirect to login if not authenticated
  if (!user && !orderPlaced) {
    onNavigate('auth');
    return null;
  }

  const paymentInfo = {
    mtn_momo: { number: settings.mtn_number, name: settings.mtn_name },
    airtel_money: { number: settings.airtel_number, name: settings.airtel_name }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price);
  };

  const handlePlaceOrder = () => {
    // Validate required fields
    if (!customerInfo.name || !customerInfo.phone || !deliveryLocationId) {
      setError('Please fill in all required fields');
      return;
    }
    setStep(2);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setPaymentProof(files);
    }
  };

  // ORDER CREATION — FINAL PAYLOAD (CRITICAL)
  const handleConfirmPayment = async () => {
    if (!paymentProof || paymentProof.length === 0) {
      setError('Please upload payment proof');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // CRITICAL: ORDER CREATION - FINAL PAYLOAD (aligned with RLS)
      const { data, error } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,                    // REQUIRED - RLS enforced
          delivery_location_id: deliveryLocationId, // REQUIRED
          delivery_address: deliveryNotes,     // OPTIONAL
          subtotal: getSubtotal(),            // REQUIRED
          total: getSubtotal() + deliveryFee  // subtotal + deliveryFee
          // DO NOT SEND: delivery_fee, status, estimated_delivery (handled server-side)
        })
        .select()
        .single();

      if (error) throw error;

      // Generate order number for display
      const orderNumber = `YDM-${Date.now().toString(36).toUpperCase()}`;
      setOrderNumbers([orderNumber]);
      setOrderPlaced(true);
      clearCart();
    } catch (error: any) {
      console.error('Error placing order:', error);
      setError(error.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Order Placed Successfully!</h1>
          <p className="text-gray-600 mb-4">Your order number is:</p>
          <div className="space-y-2 mb-6">
            {orderNumbers.map((num, idx) => (
              <p key={idx} className="text-lg font-bold text-blue-600">{num}</p>
            ))}
          </div>
          <p className="text-gray-500 mb-8">
            We'll verify your payment and notify you once your order is confirmed.
            You can track your order status in your account.
          </p>
          <div className="flex flex-col gap-3">
            <button 
              onClick={() => onNavigate('customer-dashboard')}
              className="shop-now-btn px-8 py-3 rounded-xl font-semibold transition"
            >
              Track Order
            </button>
            <button 
              onClick={() => onNavigate('home')}
              className="px-8 py-3 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    onNavigate('cart');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <button 
          onClick={() => onNavigate('cart')}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Cart
        </button>
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Checkout</h1>

        {/* Progress */}
        <div className="flex items-center gap-4 mb-8">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
              1
            </div>
            <span className="font-medium">Details</span>
          </div>
          <div className="flex-1 h-1 bg-gray-200">
            <div className={`h-full bg-blue-600 transition-all ${step >= 2 ? 'w-full' : 'w-0'}`}></div>
          </div>
          <div className={`flex items-center gap-2 ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
              2
            </div>
            <span className="font-medium">Payment</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2">
            {step === 1 && (
              <div className="bg-white rounded-xl p-6 border">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Delivery Information</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                      <input
                        type="text"
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                        required
                        className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                      <input
                        type="tel"
                        value={customerInfo.phone}
                        onChange={(e) => setCustomerInfo({ ...customerInfo, phone: e.target.value })}
                        required
                        placeholder="+250 788 000 000"
                        className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                      className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Location *</label>
                    <select
                      value={deliveryLocationId}
                      onChange={(e) => setDeliveryLocationId(e.target.value)}
                      required
                      className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select delivery location</option>
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.province} / {location.district} / {location.sector} — {formatPrice(location.delivery_fee)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {deliveryFee > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Fee (Read-Only)</label>
                      <div className="w-full px-4 py-3 border rounded-lg bg-gray-50 text-gray-700">
                        {formatPrice(deliveryFee)}
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Additional Delivery Notes (Optional)</label>
                    <textarea
                      value={deliveryNotes}
                      onChange={(e) => setDeliveryNotes(e.target.value)}
                      rows={2}
                      placeholder="House number, landmark, additional directions..."
                      className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t">
                  <h3 className="font-medium text-gray-900 mb-4">Payment Method</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setPaymentMethod('mtn_momo')}
                      className={`p-4 rounded-lg border-2 text-left transition ${
                        paymentMethod === 'mtn_momo' 
                          ? 'border-yellow-500 bg-yellow-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-yellow-400 rounded-lg flex items-center justify-center">
                          <span className="font-bold text-black text-sm">MTN</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">MTN MoMo</p>
                          <p className="text-sm text-gray-500">Mobile Money</p>
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => setPaymentMethod('airtel_money')}
                      className={`p-4 rounded-lg border-2 text-left transition ${
                        paymentMethod === 'airtel_money' 
                          ? 'border-red-500 bg-red-50' 
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                          <span className="font-bold text-white text-xs">Airtel</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">Airtel Money</p>
                          <p className="text-sm text-gray-500">Mobile Money</p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <button
                  onClick={handlePlaceOrder}
                  disabled={!customerInfo.name || !customerInfo.phone || !deliveryLocationId}
                  className="shop-now-btn w-full mt-6 py-4 rounded-xl font-semibold transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  Place Order
                </button>
                {error && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 text-sm">{error}</p>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="bg-white rounded-xl p-6 border">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Complete Payment</h2>
                
                <div className={`p-6 rounded-xl mb-6 ${paymentMethod === 'mtn_momo' ? 'bg-yellow-50 border border-yellow-200' : 'bg-red-50 border border-red-200'}`}>
                  <h3 className="font-semibold text-gray-900 mb-4">Payment to Young Devs Market</h3>
                  <div className="bg-white rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-2xl font-bold text-gray-900">{paymentInfo[paymentMethod].number}</p>
                        <p className="text-gray-600">{paymentInfo[paymentMethod].name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">{formatPrice(getSubtotal() + deliveryFee)}</p>
                        <p className="text-sm text-gray-500">{items.length} items</p>
                      </div>
                    </div>
                  </div>
                  <ol className="space-y-2 text-sm text-gray-700">
                    <li>• Send exactly <strong>{formatPrice(getSubtotal() + deliveryFee)}</strong> to <strong>{paymentInfo[paymentMethod].number}</strong></li>
                    <li>• Use reference: <strong>YDM-ORDER</strong></li>
                  </ol>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                  <h4 className="font-semibold text-blue-900 mb-2">Payment Instructions</h4>
                  <ol className="space-y-2 text-sm text-blue-800">
                    <li>1. Dial *182*8*1# (MTN) or *182*1*1# (Airtel)</li>
                    <li>2. Send payment to the number above</li>
                    <li>3. Use YDM-ORDER as reference</li>
                    <li>4. Take screenshot of confirmation</li>
                  </ol>
                </div>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Payment Screenshot *
                  </label>
                  <p className="text-sm text-gray-600 mb-3">Upload payment confirmation screenshot</p>
                  <div className="border-2 border-dashed rounded-xl p-8 text-center relative">
                    {paymentProof && paymentProof.length > 0 ? (
                      <div>
                        <Check className="w-10 h-10 text-green-600 mx-auto mb-3" />
                        <p className="text-green-600 font-medium">
                          {paymentProof.length} file{paymentProof.length > 1 ? 's' : ''} selected
                        </p>
                        <div className="text-xs text-gray-600 mt-1">
                          {Array.from(paymentProof).map((file, i) => (
                            <div key={i}>{file.name}</div>
                          ))}
                        </div>
                        <button 
                          onClick={() => setPaymentProof(null)}
                          className="text-sm text-red-600 hover:underline mt-2"
                        >
                          Remove All
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-600 mb-2">Click to upload payment confirmation</p>
                        <p className="text-sm text-gray-400">PNG, JPG up to 5MB</p>
                      </>
                    )}
                    <input 
                      type="file" 
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                      accept="image/*" 
                      multiple
                    />
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 py-4 border border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition"
                    disabled={loading}
                  >
                    Back
                  </button>
                  <button
                    onClick={handleConfirmPayment}
                    disabled={!paymentProof || loading}
                    className="flex-1 py-4 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : "I've Made Payment"}
                  </button>
                </div>
                {error && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-red-800 text-sm">{error}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Order summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl p-6 border sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h2>
              <div className="space-y-3 mb-4">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <img 
                      src={item.selectedImage?.image_url || item.product.product_images?.[0]?.image_url || '/placeholder.svg'}
                      alt={item.product.name}
                      className="w-12 h-12 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {formatPrice((item.variant?.price || item.product.price) * item.quantity)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <hr className="my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(getSubtotal())}</span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery Fee</span>
                    <span>{formatPrice(deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t">
                  <span>Total</span>
                  <span>{formatPrice(getSubtotal() + deliveryFee)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}