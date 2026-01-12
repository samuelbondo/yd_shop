import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { CheckCircle, XCircle, Eye, Clock, Filter, Store, User } from 'lucide-react';
interface Payment {
  id: string;
  amount: number;
  payment_method: string;
  status: string;
  proof_image_url: string;
  payer_phone: string;
  payer_name: string;
  created_at: string;
  orders: {
    id: string;
    order_number: string;
    customer_name: string;
    total: number;
    vendor_id?: string;
  };
}
interface PaymentVerificationProps {
  onNavigate: (page: string) => void;
}
export default function PaymentVerification({ onNavigate }: PaymentVerificationProps) {
  const { user } = useAuth();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [verificationNotes, setVerificationNotes] = useState('');
  const [vendorFilter, setVendorFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('uploaded');
  const [vendors, setVendors] = useState<any[]>([]);

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchPendingPayments();
      fetchVendors();
    }
  }, [user]);

  const fetchPendingPayments = async () => {
    const { data } = await supabase
      .from('payments')
      .select(`
        *,
        orders(
          id,
          order_number,
          customer_name,
          total,
          vendor_id
        )
      `)
      .order('created_at', { ascending: false });
    setPayments(data || []);
    setLoading(false);
  };

  const fetchVendors = async () => {
    const { data } = await supabase
      .from('vendor_profiles')
      .select('id, business_name, user_id')
      .order('business_name');
    setVendors(data || []);
  };

  const verifyPayment = async (paymentId: string, status: 'verified' | 'rejected') => {
    try {
      const { error } = await supabase.rpc('verify_payment', {
        payment_id: paymentId,
        verification_status: status,
        admin_id: user?.id,
        verification_notes: verificationNotes || null
      });
      if (error) throw error;
      fetchPendingPayments();
      setSelectedPayment(null);
      setVerificationNotes('');
    } catch (error) {
      console.error('Error verifying payment:', error);
      alert('Failed to verify payment. Please try again.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'uploaded': return 'text-yellow-600 bg-yellow-50';
      case 'verified': return 'text-green-600 bg-green-50';
      case 'rejected': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'uploaded': return <Clock className="w-4 h-4" />;
      case 'verified': return <CheckCircle className="w-4 h-4" />;
      case 'rejected': return <XCircle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getVendorName = (payment: Payment) => {
    if (!payment.orders?.vendor_id) return 'Platform Order';
    return 'Vendor Order';
  };

  // SINGLE GUARD SECTION
  if (user?.role !== 'admin') {
    return <div className="p-6">Access denied. Admin only.</div>;
  }

  if (loading) {
    return <div className="p-6">Loading payments...</div>;
  }

  const filteredPayments = payments.filter(payment => {
    const matchesVendor = vendorFilter === 'all' || 
      (vendorFilter === 'admin' && !payment.orders?.vendor_id) ||
      (payment.orders?.vendor_id === vendorFilter);
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    return matchesVendor && matchesStatus;
  });
  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Payment Verification</h1>
        {/* Filters */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Status</option>
              <option value="uploaded">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={vendorFilter}
              onChange={(e) => setVendorFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Vendors</option>
              <option value="admin">Platform Orders</option>
              {vendors.map(vendor => (
                <option key={vendor.id} value={vendor.id}>
                  {String(vendor.business_name || '').replace(/[<>&"']/g, '').substring(0, 100)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {/* Payment Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Pending Payments</p>
              <p className="text-xl font-bold">{filteredPayments.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Store className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Vendor Payments</p>
              <p className="text-xl font-bold">
                {filteredPayments.filter(p => p.orders?.vendor_id).length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <User className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Platform Payments</p>
              <p className="text-xl font-bold">
                {filteredPayments.filter(p => !p.orders?.vendor_id).length}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-4">
        {filteredPayments.map(payment => (
          <div key={payment.id} className="border rounded-lg p-4">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-lg">Order: {payment.orders?.order_number}</h3>
                <p className="text-gray-600">Customer: {String(payment.orders?.customer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                <p className="text-gray-600">Vendor: {getVendorName(payment)}</p>
                <p className="text-gray-600">Payer: {String(payment.payer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                <p className="text-gray-600">Phone: {String(payment.payer_phone || '').replace(/[<>&"']/g, '').substring(0, 20)}</p>
                <p className="text-gray-600">Method: {payment.payment_method.replace('_', ' ').toUpperCase()}</p>
              </div>
              <div className="text-right">
                <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(payment.status)}`}>
                  {getStatusIcon(payment.status)}
                  {payment.status.toUpperCase()}
                </div>
                <p className="text-lg font-bold text-green-600 mt-2">
                  {payment.amount?.toLocaleString()} RWF
                </p>
                <p className="text-sm text-gray-500">
                  {new Date(payment.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSelectedPayment(payment)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center gap-2"
              >
                <Eye className="w-4 h-4" />
                View Proof
              </button>
              {payment.status === 'uploaded' && (
                <>
                  <button
                    onClick={() => verifyPayment(payment.id, 'verified')}
                    className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Verify
                  </button>
                  <button
                    onClick={() => {
                      setSelectedPayment(payment);
                      setVerificationNotes('');
                    }}
                    className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 flex items-center gap-2"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </>
              )}
              {payment.status === 'verified' && (
                <>
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded text-sm font-medium mr-2">
                    ✓ Verified
                  </span>
                  <button
                    onClick={() => verifyPayment(payment.id, 'rejected')}
                    className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                  >
                    Mark as Rejected
                  </button>
                </>
              )}
              {payment.status === 'rejected' && (
                <>
                  <span className="px-3 py-1 bg-red-100 text-red-700 rounded text-sm font-medium mr-2">
                    ✗ Rejected
                  </span>
                  <button
                    onClick={() => verifyPayment(payment.id, 'verified')}
                    className="px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                  >
                    Mark as Verified
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      {selectedPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Payment Verification</h2>
              <button onClick={() => setSelectedPayment(null)} className="text-gray-500 hover:text-gray-700">
                ×
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold">Payment Information</h3>
                <p>Order: {selectedPayment.orders?.order_number}</p>
                <p>Vendor: {getVendorName(selectedPayment)}</p>
                <p>Amount: {selectedPayment.amount?.toLocaleString()} RWF</p>
                <p>Method: {selectedPayment.payment_method.replace('_', ' ').toUpperCase()}</p>
                <p>Payer: {String(selectedPayment.payer_name || '').replace(/[<>&"']/g, '').substring(0, 100)}</p>
                <p>Phone: {String(selectedPayment.payer_phone || '').replace(/[<>&"']/g, '').substring(0, 20)}</p>
                <p>Date: {new Date(selectedPayment.created_at).toLocaleString()}</p>
              </div>
              {selectedPayment.proof_image_url && (
                <div>
                  <h3 className="font-semibold mb-3">Payment Proof ({selectedPayment.proof_image_url.split(',').length} images)</h3>
                  <div className="grid gap-4">
                    {selectedPayment.proof_image_url.split(',').map((url, index) => (
                      <div key={index} className="border rounded-lg overflow-hidden">
                        <div className="bg-gray-50 px-3 py-2 border-b">
                          <p className="text-sm font-medium text-gray-700">Image {index + 1}</p>
                        </div>
                        <div className="p-3">
                          <img 
                            src={url.trim()} 
                            alt={`Payment proof ${index + 1}`} 
                            className="max-w-full h-auto rounded cursor-pointer hover:opacity-90 transition"
                            onClick={() => window.open(url.trim(), '_blank')}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Verification Notes</label>
                <textarea
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 h-24"
                  placeholder="Add notes about this verification..."
                />
              </div>
              {selectedPayment.status === 'uploaded' && (
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => verifyPayment(selectedPayment.id, 'verified')}
                    className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    Verify Payment
                  </button>
                  <button
                    onClick={() => verifyPayment(selectedPayment.id, 'rejected')}
                    className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Reject Payment
                  </button>
                </div>
              )}
              {selectedPayment.status !== 'uploaded' && (
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => verifyPayment(selectedPayment.id, 'verified')}
                    className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                  >
                    Mark as Verified
                  </button>
                  <button
                    onClick={() => verifyPayment(selectedPayment.id, 'rejected')}
                    className="px-6 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                  >
                    Mark as Rejected
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {filteredPayments.length === 0 && (
        <div className="text-center py-12">
          <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">
            {vendorFilter === 'all' 
              ? 'No pending payments to verify' 
              : `No pending payments for ${vendorFilter === 'admin' ? 'platform orders' : 'selected vendor'}`
            }
          </p>
        </div>
      )}
    </div>
  );
}