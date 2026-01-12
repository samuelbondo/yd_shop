import React, { useState, useEffect } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatform } from '../../contexts/PlatformContext';
import { supabase } from '../../lib/supabase';
import { DeliveryService } from '../../lib/deliveryService';
import { PaymentDistributionService } from '../../lib/paymentDistribution';
import { EscrowService } from '../../lib/escrowService';
import { ArrowLeft, CreditCard, Upload, Check, Copy, AlertCircle } from 'lucide-react';
interface CheckoutPageProps {
  onNavigate: (page: string) => void;
}
export default function CheckoutPage({ onNavigate }: CheckoutPageProps) {
  const { items, getSubtotal, getTotal, clearCart, getItemsByVendor, getVendorTotals } = useCart();
  const { user } = useAuth();
  const { settings } = usePlatform();
  const [step, setStep] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'mtn_momo' | 'airtel_money'>('mtn_momo');
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [orderNumbers, setOrderNumbers] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [paymentProof, setPaymentProof] = useState<FileList | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vendorPaymentInfo, setVendorPaymentInfo] = useState<Record<string, any>>({});
  const [locations, setLocations] = useState<any[]>([]);
  useEffect(() => {
    fetchVendorPaymentInfo();
    fetchLocations();
  }, []);
  const fetchVendorPaymentInfo = async () => {
    const vendorGroups = getItemsByVendor();
    const vendorIds = Object.keys(vendorGroups).filter(id => id !== 'admin');
    if (vendorIds.length > 0) {
      const { data } = await supabase
        .from('vendor_profiles')
        .select('user_id, business_name, momo_number, momo_name, airtel_number, airtel_name')
        .in('user_id', vendorIds);
      const vendorInfo = {};
      data?.forEach(vendor => {
        vendorInfo[vendor.user_id] = vendor;
      });
      setVendorPaymentInfo(vendorInfo);
    }
  };

  const fetchLocations = async () => {
    try {
      const locationData = await DeliveryService.getActiveLocations();
      setLocations(locationData);
    } catch (error) {
      console.error('Failed to fetch locations:', error);
    }
  };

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
  const [customerInfo, setCustomerInfo] = useState({
    name: user?.full_name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    address: '',
    notes: ''
  });
  const [deliveryLocationId, setDeliveryLocationId] = useState<string | null>(null);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  // Redirect to cart if empty or require login for checkout
  useEffect(() => {
    if (items.length === 0 && !orderPlaced) {
      onNavigate('cart');
    }
  }, [items.length, orderPlaced, onNavigate]);
  // Check if user is logged in for checkout
  if (!user && !orderPlaced) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Login Required</h1>
          <p className="text-gray-600 mb-6">
            Please login to proceed with checkout and payment.
          </p>
          <button 
            onClick={() => onNavigate('auth')}
            className="shop-now-btn px-8 py-3 rounded-xl font-semibold transition"
          >
            Login to Continue
          </button>
        </div>
      </div>
    );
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
    const vendorGroups = getItemsByVendor();
    const newOrderNumbers = Object.keys(vendorGroups).map(() => 
      `YDM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substr(2, 3).toUpperCase()}`
    );
    setOrderNumbers(newOrderNumbers);
    setStep(2);
  };
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setPaymentProof(files);
    }
  };
  const handleConfirmPayment = async () => {
    if (!paymentProof || paymentProof.length === 0) {
      setError('Please upload payment proof');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Upload all payment proof files
      const uploadPromises = Array.from(paymentProof).map(async (file, index) => {
        const fileName = `${user?.id}/${Date.now()}-${index}-${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('payment-proofs')
          .upload(fileName, file);
        if (uploadError) throw uploadError;
        const { data: { publicUrl } } = supabase.storage
          .from('payment-proofs')
          .getPublicUrl(fileName);
        return publicUrl;
      });
      const uploadedUrls = await Promise.all(uploadPromises);
      const proofUrls = uploadedUrls.join(',');
      // Create orders for each vendor group
      const vendorGroups = getItemsByVendor();
      const vendorTotals = getVendorTotals();
      const createdOrders = [];
      for (const [vendorId, vendorItems] of Object.entries(vendorGroups)) {
        const orderIndex = Object.keys(vendorGroups).indexOf(vendorId);
        const orderNumber = orderNumbers[orderIndex];
        const vendorTotal = vendorTotals[vendorId];
        // Always use fallback method for reliability
        const { data: newOrder, error: insertError } = await supabase
          .from('orders')
          .insert({
            order_number: orderNumber,
            user_id: user?.id,
            vendor_id: vendorId === 'admin' ? null : vendorId,
            subtotal: vendorTotal.subtotal,
            total: vendorTotal.subtotal + deliveryFee,
            delivery_location_id: deliveryLocationId,
            delivery_address: deliveryNotes,
            customer_name: customerInfo.name,
            customer_phone: customerInfo.phone,
            customer_email: customerInfo.email
          })
          .select('id')
          .single();
        if (insertError) throw insertError;
        // Insert order items
        const { error: itemsError } = await supabase
          .from('order_items')
          .insert(vendorItems.map(item => ({
            order_id: newOrder.id,
            product_id: item.product.id,
            product_name: item.product.name,
            quantity: item.quantity,
            unit_price: item.variant?.price || item.product.price,
            total_price: (item.variant?.price || item.product.price) * item.quantity,
            selected_image_id: item.selectedImage?.id || null
          })));
        if (itemsError) throw itemsError;
        // Insert payment
        const { error: paymentError } = await supabase.from('payments').insert({
          order_id: newOrder.id,
          amount: vendorTotal.total,
          payment_method: paymentMethod,
          proof_image_url: proofUrls,
          payer_phone: customerInfo.phone,
          payer_name: customerInfo.name,
          status: 'uploaded'
        });
        if (paymentError) throw paymentError;
        createdOrders.push(newOrder);
      }
      setOrderPlaced(true);
      clearCart();
    } catch (error: any) {
      console.error('Error placing order:', error);
      setError(error.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Orders Placed Successfully!</h1>
          <p className="text-gray-600 mb-4">Your order numbers are:</p>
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
                      value={deliveryLocationId || ''}
                      onChange={(e) => setDeliveryLocationId(e.target.value || null)}
                      required
                      className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select delivery location</option>
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.province} / {location.district} / {location.sector} — {location.delivery_fee} RWF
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
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Notes</label>
                    <textarea
                      value={customerInfo.notes}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, notes: e.target.value })}
                      rows={2}
                      placeholder="Any special instructions..."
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
                  Continue to Payment
                </button>
              </div>
            )}
            {step === 2 && (
              <div className="bg-white rounded-xl p-6 border">
                <h2 className="text-lg font-bold text-gray-900 mb-6">Complete Payment</h2>
                {/* Multi-Vendor Payment Instructions */}
                {Object.entries(getItemsByVendor()).map(([vendorId, vendorItems]) => {
                  const isAdmin = vendorId === 'admin';
                  const vendorTotal = getVendorTotals()[vendorId];
                  const vendorPayment = isAdmin ? paymentInfo[paymentMethod] : {
                    number: vendorPaymentInfo[vendorId]?.[paymentMethod === 'mtn_momo' ? 'momo_number' : 'airtel_number'] || paymentInfo[paymentMethod].number,
                    name: vendorPaymentInfo[vendorId]?.[paymentMethod === 'mtn_momo' ? 'momo_name' : 'airtel_name'] || paymentInfo[paymentMethod].name
                  };
                  return (
                    <div key={vendorId} className={`p-6 rounded-xl mb-6 ${paymentMethod === 'mtn_momo' ? 'bg-yellow-50 border border-yellow-200' : 'bg-red-50 border border-red-200'}`}>
                      <h3 className="font-semibold text-gray-900 mb-4">
                        Payment to {isAdmin ? 'Young Devs Market' : vendorPaymentInfo[vendorId]?.business_name || 'Vendor'}
                      </h3>
                      <div className="bg-white rounded-lg p-4 mb-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-2xl font-bold text-gray-900">{vendorPayment.number}</p>
                            <p className="text-gray-600">{vendorPayment.name}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-bold text-green-600">{formatPrice(vendorTotal.total)}</p>
                            <p className="text-sm text-gray-500">{vendorItems.length} items</p>
                          </div>
                        </div>
                      </div>
                      <ol className="space-y-2 text-sm text-gray-700">
                        <li>• Send exactly <strong>{formatPrice(vendorTotal.total)}</strong> to <strong>{vendorPayment.number}</strong></li>
                        <li>• Use reference: <strong>{orderNumbers[Object.keys(getItemsByVendor()).indexOf(vendorId)]}</strong></li>
                      </ol>
                    </div>
                  );
                })}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                  <h4 className="font-semibold text-blue-900 mb-2">Payment Instructions</h4>
                  <ol className="space-y-2 text-sm text-blue-800">
                    <li>1. Dial *182*8*1# (MTN) or *182*1*1# (Airtel)</li>
                    <li>2. Send payments to each vendor separately</li>
                    <li>3. Use the order numbers as references</li>
                    <li>4. Take screenshots of all confirmations</li>
                  </ol>
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload Payment Screenshots *
                  </label>
                  <p className="text-sm text-gray-600 mb-3">Upload all payment confirmations (one file with multiple screenshots or separate files)</p>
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
                        <p className="text-gray-600 mb-2">Click to upload payment confirmations</p>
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
                <div className="flex items-start gap-3 p-4 bg-orange-50 rounded-xl mb-6">
                  <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-orange-800 font-medium">Multi-Vendor Payment</p>
                    <p className="text-sm text-orange-700">
                      You need to make separate payments to each vendor. Upload all payment confirmations together.
                    </p>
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
              {/* Vendor Groups */}
              {Object.entries(getItemsByVendor()).map(([vendorId, vendorItems]) => {
                const vendorTotal = getVendorTotals()[vendorId];
                return (
                  <div key={vendorId} className="mb-6 p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-gray-900 mb-3">
                      {vendorId === 'admin' ? 'Platform Products' : `Vendor ${vendorId.slice(-8)}`}
                    </h3>
                    <div className="space-y-3 mb-3">
                      {vendorItems.map((item) => (
                        <div key={item.id} className="flex gap-3">
                          <img 
                            src={item.selectedImage?.image_url || item.product.product_images?.[0]?.image_url || '/placeholder.svg'}
                            alt={item.product.name}
                            className="w-12 h-12 object-cover rounded-lg"
                          />
                          {item.selectedImage && (
                            <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs px-1 rounded">
                              ✓
                            </div>
                          )}
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900 line-clamp-1">{item.product.name}</p>
                            {item.selectedImage && (
                              <p className="text-xs text-green-600">
                                Selected: {item.selectedImage.alt_text || 'Custom image'}
                              </p>
                            )}
                            <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                            <p className="text-sm font-medium text-gray-900">
                              {formatPrice((item.variant?.price || item.product.price) * item.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="text-sm border-t pt-2">
                      <div className="flex justify-between text-gray-600">
                        <span>Subtotal</span>
                        <span>{formatPrice(vendorTotal.subtotal)}</span>
                      </div>
                      <div className="flex justify-between font-medium text-gray-900">
                        <span>Group Total</span>
                        <span>{formatPrice(vendorTotal.total)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
              <hr className="my-4" />
              <div className="flex justify-between text-lg font-bold text-gray-900">
                <span>Grand Total</span>
                <span>{formatPrice(getSubtotal() + deliveryFee)}</span>
              </div>
              {deliveryFee > 0 && (
                <div className="text-sm text-gray-600 mt-1">
                  Includes delivery fee: {formatPrice(deliveryFee)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}