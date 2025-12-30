import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { User, Camera, Save, Phone, Mail, MapPin, Truck, Upload, FileText } from 'lucide-react';

export default function RiderProfile() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    avatar_url: '',
    vehicle_type: '',
    vehicle_plate: '',
    license_number: '',
    location_id: '',
    id_card_url: '',
    license_url: ''
  });

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user?.id) return;

    // Fetch locations
    const { data: locationsData } = await supabase
      .from('locations')
      .select('*')
      .eq('is_active', true)
      .order('district');
    setLocations(locationsData || []);

    // Fetch rider profile
    const { data: riderData } = await supabase
      .from('rider_profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    setFormData({
      full_name: user.full_name || '',
      phone: user.phone || '',
      avatar_url: user.avatar_url || '',
      vehicle_type: riderData?.vehicle_type || '',
      vehicle_plate: riderData?.vehicle_plate || '',
      license_number: riderData?.license_number || '',
      location_id: riderData?.location_id || '',
      id_card_url: riderData?.id_card_url || '',
      license_url: riderData?.license_url || ''
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const uploadFile = async (event: React.ChangeEvent<HTMLInputElement>, field: string) => {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) return;

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}-${field}-${Math.random()}.${fileExt}`;
      const filePath = `${field === 'avatar_url' ? 'avatars' : 'documents'}/${fileName}`;

      const bucket = field === 'avatar_url' ? 'user-avatars' : 'application-documents';
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      setFormData(prev => ({
        ...prev,
        [field]: data.publicUrl
      }));

    } catch (error: any) {
      alert(`Error uploading ${field}: ` + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    setLoading(true);
    try {
      // Update users table
      const { error: userError } = await supabase
        .from('users')
        .update({
          full_name: formData.full_name,
          phone: formData.phone,
          avatar_url: formData.avatar_url,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (userError) throw userError;

      // Update rider_profiles table
      const { error: riderError } = await supabase
        .from('rider_profiles')
        .upsert({
          user_id: user.id,
          vehicle_type: formData.vehicle_type,
          vehicle_plate: formData.vehicle_plate,
          license_number: formData.license_number,
          location_id: formData.location_id || null,
          id_card_url: formData.id_card_url,
          license_url: formData.license_url,
          updated_at: new Date().toISOString()
        });

      if (riderError) throw riderError;

      // Update auth context
      await updateUser({
        ...user,
        full_name: formData.full_name,
        phone: formData.phone,
        avatar_url: formData.avatar_url,
        updated_at: new Date().toISOString()
      });

      alert('Profile updated successfully!');
    } catch (error: any) {
      alert('Error updating profile: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl border shadow-sm p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Rider Profile</h2>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Avatar Section */}
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
                {formData.avatar_url ? (
                  <img src={formData.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-12 h-12 text-gray-400" />
                )}
              </div>
              <label className="absolute bottom-0 right-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition">
                <Camera className="w-4 h-4 text-white" />
                <input type="file" accept="image/*" onChange={(e) => uploadFile(e, 'avatar_url')} className="hidden" disabled={uploading} />
              </label>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">Profile Picture</h3>
              <p className="text-sm text-gray-500">Upload your profile photo</p>
              {uploading && <p className="text-sm text-blue-600">Uploading...</p>}
            </div>
          </div>

          {/* Personal Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                <input
                  type="text"
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="+250 7XX XXX XXX"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  className="w-full px-4 py-3 border rounded-lg bg-gray-50 text-gray-500"
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                <select
                  name="location_id"
                  value={formData.location_id}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select location</option>
                  {locations.map(loc => (
                    <option key={loc.id} value={loc.id}>
                      {loc.district} - {loc.sector}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Vehicle Information */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
                <select
                  name="vehicle_type"
                  value={formData.vehicle_type}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">Select vehicle type</option>
                  <option value="bicycle">Bicycle</option>
                  <option value="motorcycle">Motorcycle</option>
                  <option value="car">Car</option>
                  <option value="van">Van</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Plate Number</label>
                <input
                  type="text"
                  name="vehicle_plate"
                  value={formData.vehicle_plate}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="RAB 123A"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">License Number</label>
                <input
                  type="text"
                  name="license_number"
                  value={formData.license_number}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Driver's license number"
                />
              </div>
            </div>
          </div>

          {/* Documents */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Documents</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ID Card</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {formData.id_card_url ? (
                    <div className="text-center">
                      <FileText className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-sm text-green-600">ID Card uploaded</p>
                      <button
                        type="button"
                        onClick={() => window.open(formData.id_card_url, '_blank')}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        View Document
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">Upload ID Card</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => uploadFile(e, 'id_card_url')}
                    className="hidden"
                    id="id-card-upload"
                  />
                  <label
                    htmlFor="id-card-upload"
                    className="block w-full text-center mt-2 px-4 py-2 bg-blue-600 text-white rounded cursor-pointer hover:bg-blue-700 transition"
                  >
                    Choose File
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Driver's License</label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                  {formData.license_url ? (
                    <div className="text-center">
                      <FileText className="w-8 h-8 text-green-600 mx-auto mb-2" />
                      <p className="text-sm text-green-600">License uploaded</p>
                      <button
                        type="button"
                        onClick={() => window.open(formData.license_url, '_blank')}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        View Document
                      </button>
                    </div>
                  ) : (
                    <div className="text-center">
                      <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">Upload License</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => uploadFile(e, 'license_url')}
                    className="hidden"
                    id="license-upload"
                  />
                  <label
                    htmlFor="license-upload"
                    className="block w-full text-center mt-2 px-4 py-2 bg-blue-600 text-white rounded cursor-pointer hover:bg-blue-700 transition"
                  >
                    Choose File
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={loading || uploading}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {loading ? 'Updating...' : 'Update Profile'}
            </button>
            <button
              type="button"
              onClick={fetchData}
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