import React, { useState } from 'react';
import { useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { formatPrice, locations } from '../../data/products';
import { Trash2, Minus, Plus, ShoppingBag, ArrowLeft, MapPin, Truck, Package, Store, User } from 'lucide-react';

interface CartPageProps {
  onNavigate: (page: string) => void;
}

export default function CartPage({ onNavigate }: CartPageProps) {
  const { items, removeItem, updateQuantity, getSubtotal, getTotal, deliveryFee, setDeliveryFee, clearCart, getItemsByVendor, getVendorTotals, loading } = useCart();
  const { user } = useAuth();
  const [deliveryType, setDeliveryType] = useState<'delivery' | 'pickup'>('delivery');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [vendorInfo, setVendorInfo] = useState<any>({});

  const handleLocationChange = (locationId: string) => {
    setSelectedLocation(locationId);
    const location = locations.find(l => l.id === locationId);
    if (location && deliveryType === 'delivery') {
      setDeliveryFee(location.delivery_fee);
    }
  };

  const handleDeliveryTypeChange = (type: 'delivery' | 'pickup') => {
    setDeliveryType(type);
    if (type === 'pickup') {
      setDeliveryFee(0);
    } else if (selectedLocation) {
      const location = locations.find(l => l.id === selectedLocation);
      if (location) {
        setDeliveryFee(location.delivery_fee);
      }
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-16">
        <div className="max-w-2xl mx-auto px-4 text-center">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="w-12 h-12 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
          <p className="text-gray-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
          <button 
            onClick={() => onNavigate('home')}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            Start Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <button 
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-2 transition"
            >
              <ArrowLeft className="w-5 h-5" />
              Continue Shopping
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
            <p className="text-gray-500">{items.length} item{items.length !== 1 ? 's' : ''} in your cart</p>
          </div>
          <button 
            onClick={clearCart}
            className="text-red-600 hover:text-red-700 text-sm font-medium"
          >
            Clear Cart
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart items - grouped by vendor */}
          <div className="lg:col-span-2 space-y-6">
            {Object.entries(getItemsByVendor()).map(([vendorId, vendorItems]) => {
              const isAdmin = vendorId === 'admin';
              const vendorName = isAdmin ? 'Young Devs Market' : vendorInfo[vendorId]?.business_name || `Vendor ${vendorId.slice(-8)}`;
              
              return (
              <div key={vendorId} className="bg-white rounded-xl p-6 shadow-sm border">
                <div className="flex items-center gap-3 mb-4 pb-3 border-b">
                  <div className={`p-2 rounded-lg ${isAdmin ? 'bg-green-100' : 'bg-blue-100'}`}>
                    {isAdmin ? (
                      <Store className={`w-5 h-5 ${isAdmin ? 'text-green-600' : 'text-blue-600'}`} />
                    ) : (
                      <User className={`w-5 h-5 ${isAdmin ? 'text-green-600' : 'text-blue-600'}`} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{vendorName}</h3>
                    <p className="text-sm text-gray-500">
                      {isAdmin ? 'Platform Products' : 'Vendor Products'} • {vendorItems.length} item{vendorItems.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="ml-auto">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      isAdmin ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {isAdmin ? 'Platform' : 'Vendor'}
                    </span>
                  </div>
                </div>
                <div className="space-y-4">
                  {vendorItems.map((item) => (
                    <div key={item.id} className="flex gap-4 relative">
                      <div className="relative">
                        <img 
                          src={item.selectedImage?.image_url || item.product.product_images?.[0]?.image_url || '/placeholder.svg'}
                          alt={item.selectedImage?.alt_text || item.product.product_images?.[0]?.alt_text || item.product.name}
                          className="w-20 h-20 object-cover rounded-lg"
                        />
                        {item.selectedImage && (
                          <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs px-1 rounded">
                            ✓
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between">
                          <div>
                            <h4 className="font-medium text-gray-900">{item.product.name}</h4>
                            {item.variant && (
                              <p className="text-sm text-blue-600 font-medium">{item.variant.name}</p>
                            )}
                            {item.selectedImage && (
                              <p className="text-xs text-green-600 font-medium">
                                Image: {item.selectedImage.alt_text || 'Custom Selection'}
                                {item.selectedImage.brand && ` • ${item.selectedImage.brand}`}
                                {item.selectedImage.color && ` • ${item.selectedImage.color}`}
                              </p>
                            )}
                            <p className="text-sm text-gray-500">{item.product.category?.name}</p>
                          </div>
                          <button 
                            onClick={() => removeItem(item.id)}
                            className="text-gray-400 hover:text-red-500 transition"
                            disabled={loading}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="w-7 h-7 border rounded flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
                              disabled={loading}
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-medium text-sm">{item.quantity}</span>
                            <button 
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="w-7 h-7 border rounded flex items-center justify-center hover:bg-gray-50 disabled:opacity-50"
                              disabled={loading}
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <p className="font-bold text-gray-900">
                            {formatPrice((item.variant?.price || item.product.price) * item.quantity)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t flex justify-between text-sm">
                  <span className="text-gray-600">Group Subtotal:</span>
                  <span className="font-medium">{formatPrice(getVendorTotals()[vendorId].subtotal)}</span>
                </div>
              </div>
              );
            })}
          </div>

          {/* Order summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl p-6 shadow-sm border sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h2>

              {/* Delivery options */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-3">Delivery Option</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleDeliveryTypeChange('delivery')}
                    className={`p-3 rounded-lg border-2 text-center transition ${
                      deliveryType === 'delivery' 
                        ? 'border-blue-600 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Truck className={`w-6 h-6 mx-auto mb-1 ${deliveryType === 'delivery' ? 'text-blue-600' : 'text-gray-400'}`} />
                    <p className={`text-sm font-medium ${deliveryType === 'delivery' ? 'text-blue-600' : 'text-gray-600'}`}>
                      Delivery
                    </p>
                  </button>
                  <button
                    onClick={() => handleDeliveryTypeChange('pickup')}
                    className={`p-3 rounded-lg border-2 text-center transition ${
                      deliveryType === 'pickup' 
                        ? 'border-blue-600 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Package className={`w-6 h-6 mx-auto mb-1 ${deliveryType === 'pickup' ? 'text-blue-600' : 'text-gray-400'}`} />
                    <p className={`text-sm font-medium ${deliveryType === 'pickup' ? 'text-blue-600' : 'text-gray-600'}`}>
                      Pickup
                    </p>
                  </button>
                </div>
              </div>

              {/* Location selector */}
              {deliveryType === 'delivery' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MapPin className="w-4 h-4 inline mr-1" />
                    Delivery Location
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => handleLocationChange(e.target.value)}
                    className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select location</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.district}, {loc.sector} - {formatPrice(loc.delivery_fee)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Price breakdown */}
              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(getSubtotal())}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Fee</span>
                  <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : 'Free'}</span>
                </div>
                <hr />
                <div className="flex justify-between text-lg font-bold text-gray-900">
                  <span>Total</span>
                  <span>{formatPrice(getTotal())}</span>
                </div>
              </div>

              {/* Free delivery notice */}
              {getSubtotal() < 50000 && deliveryType === 'delivery' && (
                <div className="mb-4 p-3 bg-yellow-50 rounded-lg text-sm text-yellow-800">
                  Add {formatPrice(50000 - getSubtotal())} more for free delivery!
                </div>
              )}

              {/* Checkout button */}
              <button 
                onClick={() => user ? onNavigate('checkout') : onNavigate('auth')}
                disabled={deliveryType === 'delivery' && !selectedLocation}
                className="w-full py-4 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition disabled:bg-gray-300 disabled:cursor-not-allowed"
              >
                {user ? 'Proceed to Checkout' : 'Login to Checkout'}
              </button>

              {/* Payment methods */}
              <div className="mt-4 pt-4 border-t">
                <p className="text-xs text-gray-500 text-center mb-2">We accept</p>
                <div className="flex justify-center gap-3">
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded">MTN MoMo</span>
                  <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-medium rounded">Airtel Money</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
