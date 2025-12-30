import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, Store, Truck, Upload, Check, AlertCircle, X } from 'lucide-react';

interface ApplicationPagesProps {
  type: 'vendor' | 'rider';
  onNavigate: (page: string) => void;
}

interface DocumentUploadProps {
  label: string;
  file: File | null;
  onFileSelect: (file: File | null) => void;
  required?: boolean;
}

function DocumentUpload({ label, file, onFileSelect, required = false }: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    setError('');

    if (!selectedFile) return;

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError('File too large (max 5MB)');
      return;
    }

    setUploading(true);
    setTimeout(() => {
      onFileSelect(selectedFile);
      setUploading(false);
    }, 800);
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label} {required && '*'}
      </label>
      
      {!file ? (
        <div className="relative">
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            required={required}
          />
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-green-400 transition">
            {uploading ? (
              <div className="animate-spin w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full mx-auto mb-2"></div>
            ) : (
              <Upload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
            )}
            <p className="text-xs text-gray-600">{uploading ? 'Uploading...' : 'Click to upload'}</p>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-2 bg-green-50 border border-green-200 rounded-lg">
          <Check className="w-4 h-4 text-green-600" />
          <span className="text-xs text-green-800 flex-1">{file.name}</span>
          <button
            type="button"
            onClick={() => onFileSelect(null)}
            className="text-red-500 hover:text-red-700"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function ApplicationPages({ type, onNavigate }: ApplicationPagesProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [error, setError] = useState('');
  
  useEffect(() => {
    fetchLocations();
  }, []);
  
  const fetchLocations = async () => {
    const { data } = await supabase
      .from('locations')
      .select('id, district, sector')
      .eq('is_active', true)
      .order('district');
    setLocations(data || []);
  };
  
  const [vendorForm, setVendorForm] = useState({
    fullName: user?.full_name || '',
    businessName: '',
    businessDescription: '',
    businessType: '',
    locationId: '',
    address: '',
    phone: user?.phone || '',
    email: user?.email || '',
    momoNumber: '',
    momoName: '',
    idCardFile: null as File | null,
    businessLicenseFile: null as File | null,
    applicantType: ''
  });

  const [riderForm, setRiderForm] = useState({
    fullName: user?.full_name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    locationId: '',
    address: '',
    vehicleType: '',
    vehiclePlate: ''
  });

  const [riderDocs, setRiderDocs] = useState({
    idCard: null as File | null,
    license: null as File | null,
    vehiclePhoto: null as File | null
  });

  const handleVendorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    if (!vendorForm.idCardFile) {
      setError('Please upload your ID card');
      setSubmitting(false);
      return;
    }
    
    try {
      // Upload ID card
      const fileExt = vendorForm.idCardFile.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('vendor-documents')
        .upload(`id-cards/${fileName}`, vendorForm.idCardFile);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('vendor-documents')
        .getPublicUrl(`id-cards/${fileName}`);
      
      const { error } = await supabase
        .from('vendor_applications')
        .insert({
          user_id: user?.id || null,
          full_name: vendorForm.fullName,
          business_name: vendorForm.businessName,
          business_description: vendorForm.businessDescription,
          business_type: vendorForm.businessType,
          location_id: vendorForm.locationId,
          address: vendorForm.address,
          phone: vendorForm.phone,
          email: vendorForm.email,
          momo_number: vendorForm.momoNumber,
          momo_name: vendorForm.momoName,
          id_card_url: publicUrl,
          status: 'pending'
        });
        
      if (error) throw error;
      setSubmitted(true);
    } catch (error: any) {
      console.error('Application error:', error);
      setError('Failed to submit application: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRiderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    if (!riderDocs.idCard || !riderDocs.license || !riderDocs.vehiclePhoto) {
      setError('Please upload all required documents');
      setSubmitting(false);
      return;
    }
    
    try {
      // Upload documents
      const uploadDocument = async (file: File, folder: string) => {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        
        const { data, error } = await supabase.storage
          .from('vendor-documents')
          .upload(`${folder}/${fileName}`, file);
        
        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage
          .from('vendor-documents')
          .getPublicUrl(`${folder}/${fileName}`);
        
        return publicUrl;
      };
      
      const [idCardUrl, licenseUrl, vehiclePhotoUrl] = await Promise.all([
        uploadDocument(riderDocs.idCard, 'rider-id-cards'),
        uploadDocument(riderDocs.license, 'rider-licenses'),
        uploadDocument(riderDocs.vehiclePhoto, 'rider-vehicles')
      ]);
      
      const { error } = await supabase
        .from('rider_applications')
        .insert({
          user_id: user?.id || null,
          full_name: riderForm.fullName,
          phone: riderForm.phone,
          email: riderForm.email,
          location_id: riderForm.locationId,
          address: riderForm.address,
          vehicle_type: riderForm.vehicleType,
          vehicle_plate: riderForm.vehiclePlate,
          id_card_url: idCardUrl,
          license_url: licenseUrl,
          vehicle_photo_url: vehiclePhotoUrl,
          status: 'pending'
        });
        
      if (error) throw error;
      setSubmitted(true);
    } catch (error: any) {
      console.error('Application error:', error);
      setError('Failed to submit application: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Application Submitted!</h1>
          <p className="text-gray-600 mb-8 text-left">
            Thank you for your interest in becoming a {type} on Young Devs Market. 
            Our team will review your application and get back to you within 2-3 business days.
            <br /><br />
            <strong>Next Steps:</strong><br />
            1. We'll review your application<br />
            2. If approved, we'll send you an account creation link to: <strong>{type === 'vendor' ? vendorForm.email : riderForm.email}</strong><br />
            3. You'll create your password using the link<br />
            4. You can then access your {type} dashboard
          </p>
          <button 
            onClick={() => onNavigate('home')}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Back button */}
        <button 
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-8 transition group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </button>

        {/* Header */}
        <div className="text-center mb-12">
          <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg ${
            type === 'vendor' ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 'bg-gradient-to-br from-green-500 to-green-600'
          }`}>
            {type === 'vendor' ? (
              <Store className="w-10 h-10 text-white" />
            ) : (
              <Truck className="w-10 h-10 text-white" />
            )}
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            {type === 'vendor' ? 'Become a Vendor' : 'Become a Rider'}
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {type === 'vendor' 
              ? 'Join Rwanda\'s fastest-growing marketplace and reach thousands of customers'
              : 'Earn money on your schedule by delivering orders in your area'
            }
          </p>
        </div>

        {/* Benefits */}
        <div className={`rounded-xl p-6 mb-8 ${type === 'vendor' ? 'bg-blue-50' : 'bg-green-50'}`}>
          <h3 className={`font-semibold mb-3 ${type === 'vendor' ? 'text-blue-900' : 'text-green-900'}`}>
            Why join us?
          </h3>
          <ul className="space-y-2">
            {type === 'vendor' ? (
              <>
                <li className="flex items-center gap-2 text-blue-800">
                  <Check className="w-4 h-4" /> Reach thousands of customers
                </li>
                <li className="flex items-center gap-2 text-blue-800">
                  <Check className="w-4 h-4" /> Low commission rates (5%)
                </li>
                <li className="flex items-center gap-2 text-blue-800">
                  <Check className="w-4 h-4" /> Easy product management
                </li>
                <li className="flex items-center gap-2 text-blue-800">
                  <Check className="w-4 h-4" /> Reliable delivery network
                </li>
              </>
            ) : (
              <>
                <li className="flex items-center gap-2 text-green-800">
                  <Check className="w-4 h-4" /> Flexible working hours
                </li>
                <li className="flex items-center gap-2 text-green-800">
                  <Check className="w-4 h-4" /> Competitive delivery fees
                </li>
                <li className="flex items-center gap-2 text-green-800">
                  <Check className="w-4 h-4" /> Weekly payments
                </li>
                <li className="flex items-center gap-2 text-green-800">
                  <Check className="w-4 h-4" /> Support and training
                </li>
              </>
            )}
          </ul>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl shadow-xl border p-8 backdrop-blur-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Form</h2>
            <p className="text-gray-600">Fill out the form below to get started</p>
          </div>
          
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <p className="text-red-800 font-medium">Error</p>
              </div>
              <p className="text-red-700 mt-1">{error}</p>
            </div>
          )}
          {type === 'vendor' ? (
            <form onSubmit={handleVendorSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={vendorForm.fullName}
                  onChange={(e) => setVendorForm({ ...vendorForm, fullName: e.target.value })}
                  required
                  placeholder="Your full name"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Name *</label>
                <input
                  type="text"
                  value={vendorForm.businessName}
                  onChange={(e) => setVendorForm({ ...vendorForm, businessName: e.target.value })}
                  required
                  placeholder="Your business name"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Description</label>
                <textarea
                  value={vendorForm.businessDescription}
                  onChange={(e) => setVendorForm({ ...vendorForm, businessDescription: e.target.value })}
                  rows={3}
                  placeholder="Tell us about your business..."
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Business Type *</label>
                  <select
                    value={vendorForm.businessType}
                    onChange={(e) => setVendorForm({ ...vendorForm, businessType: e.target.value })}
                    required
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select type</option>
                    <option value="electronics">Electronics</option>
                    <option value="fashion">Fashion</option>
                    <option value="food">Food & Groceries</option>
                    <option value="home">Home & Living</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
                  <select
                    value={vendorForm.locationId}
                    onChange={(e) => setVendorForm({ ...vendorForm, locationId: e.target.value })}
                    required
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select location</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.district}, {loc.sector}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Business Address *</label>
                <input
                  type="text"
                  value={vendorForm.address}
                  onChange={(e) => setVendorForm({ ...vendorForm, address: e.target.value })}
                  required
                  placeholder="Street address"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    required
                    placeholder="+250 788 000 000"
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={vendorForm.email}
                    onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
                    required
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-medium text-gray-900 mb-4">Payment Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">MoMo Number *</label>
                    <input
                      type="tel"
                      value={vendorForm.momoNumber}
                      onChange={(e) => setVendorForm({ ...vendorForm, momoNumber: e.target.value })}
                      required
                      placeholder="0788 000 000"
                      className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">MoMo Name *</label>
                    <input
                      type="text"
                      value={vendorForm.momoName}
                      onChange={(e) => setVendorForm({ ...vendorForm, momoName: e.target.value })}
                      required
                      placeholder="Name on MoMo"
                      className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-6">
                <h3 className="font-medium text-gray-900 mb-4">Required Documents</h3>
                
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Applicant Type *</label>
                  <select
                    value={vendorForm.applicantType}
                    onChange={(e) => setVendorForm({ ...vendorForm, applicantType: e.target.value })}
                    required
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select your status</option>
                    <option value="citizen">Rwandan Citizen</option>
                    <option value="student">Student (Local/International)</option>
                    <option value="foreigner">Foreign Resident</option>
                  </select>
                </div>
                
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Identification Document * 
                    <span className="text-gray-500 text-xs">
                      ({vendorForm.applicantType === 'citizen' ? 'National ID Card' : 
                        vendorForm.applicantType === 'student' ? 'Student ID or Passport' : 
                        vendorForm.applicantType === 'foreigner' ? 'Passport or Residence Permit' : 
                        'ID Card/Passport/Student ID'})
                    </span>
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    required
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) {
                        alert('File too large (max 5MB)');
                        return;
                      }
                      setVendorForm({ ...vendorForm, idCardFile: file });
                    }}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Upload clear photo of your identification document (max 5MB)</p>
                  {vendorForm.idCardFile && (
                    <p className="text-sm text-green-600 mt-1">✓ {vendorForm.idCardFile.name}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Business License (Optional)
                    <span className="text-gray-500 text-xs"> - For registered businesses</span>
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file && file.size > 5 * 1024 * 1024) {
                        alert('File too large (max 5MB)');
                        return;
                      }
                      setVendorForm({ ...vendorForm, businessLicenseFile: file });
                    }}
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">Upload business registration if available (max 5MB)</p>
                  {vendorForm.businessLicenseFile && (
                    <p className="text-sm text-green-600 mt-1">✓ {vendorForm.businessLicenseFile.name}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input type="checkbox" required className="mt-1" />
                <p className="text-sm text-gray-600">
                  I agree to the <a href="#" className="text-blue-600">Terms of Service</a> and{' '}
                  <a href="#" className="text-blue-600">Vendor Agreement</a>
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 transition-all transform hover:scale-[1.02] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              >
                {submitting ? 'Submitting Application...' : 'Submit Application'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRiderSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  value={riderForm.fullName}
                  onChange={(e) => setRiderForm({ ...riderForm, fullName: e.target.value })}
                  required
                  placeholder="Your full name"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    value={riderForm.phone}
                    onChange={(e) => setRiderForm({ ...riderForm, phone: e.target.value })}
                    required
                    placeholder="+250 788 000 000"
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={riderForm.email}
                    onChange={(e) => setRiderForm({ ...riderForm, email: e.target.value })}
                    required
                    placeholder="you@example.com"
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
                  <select
                    value={riderForm.locationId}
                    onChange={(e) => setRiderForm({ ...riderForm, locationId: e.target.value })}
                    required
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">Select location</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.district}, {loc.sector}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type *</label>
                  <select
                    value={riderForm.vehicleType}
                    onChange={(e) => setRiderForm({ ...riderForm, vehicleType: e.target.value })}
                    required
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                  >
                    <option value="">Select vehicle</option>
                    <option value="bicycle">Bicycle</option>
                    <option value="motorcycle">Motorcycle</option>
                    <option value="car">Car</option>
                    <option value="van">Van</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address *</label>
                <input
                  type="text"
                  value={riderForm.address}
                  onChange={(e) => setRiderForm({ ...riderForm, address: e.target.value })}
                  required
                  placeholder="Your address"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>

              {(riderForm.vehicleType === 'motorcycle' || riderForm.vehicleType === 'car' || riderForm.vehicleType === 'van') && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Plate Number *</label>
                  <input
                    type="text"
                    value={riderForm.vehiclePlate}
                    onChange={(e) => setRiderForm({ ...riderForm, vehiclePlate: e.target.value })}
                    required
                    placeholder="RAA 123 A"
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500"
                  />
                </div>
              )}

              <div className="border-t pt-6">
                <h3 className="font-medium text-gray-900 mb-4">Documents *</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <DocumentUpload 
                    label="ID Card" 
                    file={riderDocs.idCard}
                    onFileSelect={(file) => setRiderDocs({...riderDocs, idCard: file})}
                    required
                  />
                  <DocumentUpload 
                    label="License" 
                    file={riderDocs.license}
                    onFileSelect={(file) => setRiderDocs({...riderDocs, license: file})}
                    required
                  />
                  <DocumentUpload 
                    label="Vehicle Photo" 
                    file={riderDocs.vehiclePhoto}
                    onFileSelect={(file) => setRiderDocs({...riderDocs, vehiclePhoto: file})}
                    required
                  />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <input type="checkbox" required className="mt-1" />
                <p className="text-sm text-gray-600">
                  I agree to the <a href="#" className="text-green-600">Terms of Service</a> and{' '}
                  <a href="#" className="text-green-600">Rider Agreement</a>
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Submitting Application...' : 'Submit Application'}
              </button>
            </form>
          )}
        </div>

        {/* Info box */}
        <div className="mt-6 p-4 bg-yellow-50 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-yellow-800 font-medium">Application Review</p>
            <p className="text-sm text-yellow-700">
              Applications are typically reviewed within 2-3 business days. 
              You'll receive an email notification once your application is processed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
