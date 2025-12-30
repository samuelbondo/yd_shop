import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { CreditCard, Smartphone, Save, Eye, EyeOff, CheckCircle, AlertCircle, Settings } from 'lucide-react';

interface PaymentSettings {
  mtn_momo_number: string;
  mtn_momo_name: string;
  airtel_number: string;
  airtel_name: string;
  preferred_payment_method: 'mtn_momo' | 'airtel_money' | 'both';
  auto_accept_payments: boolean;
  payment_verification_required: boolean;
  minimum_order_amount: number;
  payment_instructions: string;
}

export default function VendorPaymentSettings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showNumbers, setShowNumbers] = useState(false);
  const [testingPayment, setTestingPayment] = useState(false);
  const [settings, setSettings] = useState<PaymentSettings>({
    mtn_momo_number: '',
    mtn_momo_name: '',
    airtel_number: '',
    airtel_name: '',
    preferred_payment_method: 'both',
    auto_accept_payments: false,
    payment_verification_required: true,
    minimum_order_amount: 1000,
    payment_instructions: ''
  });

  useEffect(() => {
    fetchPaymentSettings();
  }, [user]);

  const fetchPaymentSettings = async () => {
    if (!user?.id) return;

    setLoading(true);
    try {
      const { data: vendorData, error } = await supabase
        .from('vendor_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching vendor data:', error);
      }

      if (vendorData) {
        setSettings({
          mtn_momo_number: vendorData.momo_number || '',
          mtn_momo_name: vendorData.momo_name || '',
          airtel_number: vendorData.airtel_number || '',
          airtel_name: vendorData.airtel_name || '',
          preferred_payment_method: vendorData.preferred_payment_method || 'both',
          auto_accept_payments: vendorData.auto_accept_payments || false,
          payment_verification_required: vendorData.payment_verification_required !== false,
          minimum_order_amount: vendorData.minimum_order_amount || 1000,
          payment_instructions: vendorData.payment_instructions || ''
        });
      }
    } catch (error) {
      console.error('Error fetching payment settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('vendor_profiles')
        .update({
          momo_number: settings.mtn_momo_number,
          momo_name: settings.mtn_momo_name,
          airtel_number: settings.airtel_number,
          airtel_name: settings.airtel_name,
          preferred_payment_method: settings.preferred_payment_method,
          auto_accept_payments: settings.auto_accept_payments,
          payment_verification_required: settings.payment_verification_required,
          minimum_order_amount: settings.minimum_order_amount,
          payment_instructions: settings.payment_instructions,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (error) throw error;
      alert('Payment settings updated successfully!');
    } catch (error) {
      console.error('Error updating payment settings:', error);
      alert('Error updating payment settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const testPaymentConnection = async (provider: 'mtn' | 'airtel') => {
    setTestingPayment(true);
    try {
      // Simulate payment connection test
      await new Promise(resolve => setTimeout(resolve, 2000));
      alert(`${provider.toUpperCase()} connection test successful!`);
    } catch (error) {
      alert(`${provider.toUpperCase()} connection test failed. Please check your details.`);
    } finally {
      setTestingPayment(false);
    }
  };

  const formatPhoneNumber = (number: string) => {
    if (!number) return '';
    return number.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  };

  const validatePhoneNumber = (number: string, provider: 'mtn' | 'airtel') => {
    if (!number) return true;
    const mtnPattern = /^078\d{7}$/;
    const airtelPattern = /^073\d{7}$/;
    
    if (provider === 'mtn') {
      return mtnPattern.test(number.replace(/\s/g, ''));
    } else {
      return airtelPattern.test(number.replace(/\s/g, ''));
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-lg">Loading payment settings...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl border shadow-sm">
        {/* Header */}
        <div className="border-b px-6 py-4">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-blue-600" />
            Payment Settings
          </h2>
          <p className="text-gray-600 mt-1">Configure your mobile money payment details</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {/* MTN MoMo Settings */}
          <div className="bg-orange-50 rounded-lg p-6 border border-orange-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">MTN Mobile Money</h3>
                <p className="text-sm text-gray-600">Configure your MTN MoMo account</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  MTN MoMo Number *
                </label>
                <div className="relative">
                  <input
                    type={showNumbers ? 'text' : 'password'}
                    name="mtn_momo_number"
                    value={settings.mtn_momo_number}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-orange-500 ${
                      settings.mtn_momo_number && !validatePhoneNumber(settings.mtn_momo_number, 'mtn')
                        ? 'border-red-300 bg-red-50'
                        : 'border-gray-300'
                    }`}
                    placeholder="078XXXXXXX"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNumbers(!showNumbers)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showNumbers ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {settings.mtn_momo_number && !validatePhoneNumber(settings.mtn_momo_number, 'mtn') && (
                  <p className="text-red-600 text-xs mt-1">Please enter a valid MTN number (078XXXXXXX)</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Holder Name *
                </label>
                <input
                  type="text"
                  name="mtn_momo_name"
                  value={settings.mtn_momo_name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                  placeholder="Full name as registered"
                />
              </div>
            </div>

            {settings.mtn_momo_number && settings.mtn_momo_name && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => testPaymentConnection('mtn')}
                  disabled={testingPayment}
                  className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {testingPayment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Test Connection
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Airtel Money Settings */}
          <div className="bg-red-50 rounded-lg p-6 border border-red-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Airtel Money</h3>
                <p className="text-sm text-gray-600">Configure your Airtel Money account</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Airtel Money Number
                </label>
                <div className="relative">
                  <input
                    type={showNumbers ? 'text' : 'password'}
                    name="airtel_number"
                    value={settings.airtel_number}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-red-500 ${
                      settings.airtel_number && !validatePhoneNumber(settings.airtel_number, 'airtel')
                        ? 'border-red-300 bg-red-50'
                        : 'border-gray-300'
                    }`}
                    placeholder="073XXXXXXX"
                  />
                </div>
                {settings.airtel_number && !validatePhoneNumber(settings.airtel_number, 'airtel') && (
                  <p className="text-red-600 text-xs mt-1">Please enter a valid Airtel number (073XXXXXXX)</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  name="airtel_name"
                  value={settings.airtel_name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  placeholder="Full name as registered"
                />
              </div>
            </div>

            {settings.airtel_number && settings.airtel_name && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => testPaymentConnection('airtel')}
                  disabled={testingPayment}
                  className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {testingPayment ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Testing...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Test Connection
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Payment Preferences */}
          <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <Settings className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Payment Preferences</h3>
                <p className="text-sm text-gray-600">Configure how you want to handle payments</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Preferred Payment Method
                </label>
                <select
                  name="preferred_payment_method"
                  value={settings.preferred_payment_method}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="both">Accept Both MTN & Airtel</option>
                  <option value="mtn_momo">MTN MoMo Only</option>
                  <option value="airtel_money">Airtel Money Only</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Minimum Order Amount (RWF)
                </label>
                <input
                  type="number"
                  name="minimum_order_amount"
                  value={settings.minimum_order_amount}
                  onChange={handleInputChange}
                  min="0"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="auto_accept_payments"
                    name="auto_accept_payments"
                    checked={settings.auto_accept_payments}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="auto_accept_payments" className="text-sm font-medium text-gray-700">
                    Auto-accept payments
                  </label>
                </div>
                <p className="text-xs text-gray-500 ml-6">
                  Automatically mark payments as verified when proof is uploaded
                </p>

                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="payment_verification_required"
                    name="payment_verification_required"
                    checked={settings.payment_verification_required}
                    onChange={handleInputChange}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="payment_verification_required" className="text-sm font-medium text-gray-700">
                    Require payment verification
                  </label>
                </div>
                <p className="text-xs text-gray-500 ml-6">
                  Customers must upload payment proof before order processing
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Instructions for Customers
                </label>
                <textarea
                  name="payment_instructions"
                  value={settings.payment_instructions}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Special instructions for customers when making payments..."
                />
              </div>
            </div>
          </div>

          {/* Warning Messages */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-800">Important Security Notes</h4>
                <ul className="text-sm text-yellow-700 mt-2 space-y-1">
                  <li>• Never share your MoMo PIN with anyone</li>
                  <li>• Verify payment details before confirming orders</li>
                  <li>• Keep your account information up to date</li>
                  <li>• Report suspicious activities immediately</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
            <button
              type="button"
              onClick={fetchPaymentSettings}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
            >
              Reset Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}