import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { User, Camera, Save, Phone, Mail, Calendar, Upload, Edit, Lock } from 'lucide-react';
import CustomerResetPassword from './CustomerResetPassword';

export default function CustomerProfile() {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
    avatar_url: ''
  });

  const handleChangeEmail = () => {
    window.location.href = '/change-email';
  };

  if (showResetPassword) {
    return <CustomerResetPassword onBack={() => setShowResetPassword(false)} />;
  }

  useEffect(() => {
    if (user) {
      setFormData({
        full_name: user.full_name || '',
        phone: user.phone || '',
        avatar_url: user.avatar_url || ''
      });
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user?.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('user-avatars')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      const { data } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(filePath);

      setFormData(prev => ({
        ...prev,
        avatar_url: data.publicUrl
      }));

    } catch (error: any) {
      alert('Error uploading avatar: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    setLoading(true);
    try {
      // Role enforcement: users can only update their own profile, not role
      const updateData = {
        full_name: formData.full_name,
        phone: formData.phone,
        avatar_url: formData.avatar_url,
        updated_at: new Date().toISOString()
        // Note: role field is excluded - only admins can change roles
      };

      const { error } = await supabase
        .from('users')
        .update(updateData)
        .eq('id', user.id); // RLS ensures users can only update their own record

      if (error) throw error;

      // Update auth context with new data
      updateUser({
        ...user,
        ...updateData
      });

      alert('Profile updated successfully!');
    } catch (error: any) {
      console.error('Profile update error:', error);
      alert('Error updating profile: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="bg-white rounded-xl border shadow-sm p-4 sm:p-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6">Profile Settings</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
          {/* Avatar Section */}
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div className="relative">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-gray-100 flex items-center justify-center">
                {formData.avatar_url ? (
                  <img 
                    src={formData.avatar_url} 
                    alt="Profile" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400" />
                )}
              </div>
              <label className="absolute bottom-0 right-0 w-6 h-6 sm:w-7 sm:h-7 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition">
                <Camera className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={uploadAvatar}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>
            <div className="text-center sm:text-left">
              <h3 className="font-semibold text-gray-900 text-sm sm:text-base">Profile Picture</h3>
              <p className="text-xs sm:text-sm text-gray-500 mb-2">
                Upload a photo to personalize your account
              </p>
              {uploading && (
                <div className="flex items-center justify-center sm:justify-start gap-2 text-xs sm:text-sm text-blue-600">
                  <Upload className="w-3 h-3 sm:w-4 sm:h-4 animate-pulse" />
                  Uploading...
                </div>
              )}
            </div>
          </div>

          {/* Personal Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                <User className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
                Full Name
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleInputChange}
                className="w-full px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                placeholder="Enter your full name"
                required
              />
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                <Phone className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="w-full px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                placeholder="+250 7XX XXX XXX"
              />
            </div>
          </div>

          {/* Read-only fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                <Mail className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
                Email Address
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={user?.email || ''}
                  className="flex-1 px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 text-sm"
                  readOnly
                />
                <button
                  type="button"
                  onClick={handleChangeEmail}
                  className="px-3 py-2 sm:px-4 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-1 sm:gap-2 text-xs sm:text-sm"
                >
                  <Edit className="w-3 h-3 sm:w-4 sm:h-4" />
                  <span className="hidden sm:inline">Change</span>
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Click 'Change' to update your email address</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4 inline mr-1 sm:mr-2" />
                  Member Since
                </label>
                <input
                  type="text"
                  value={user?.created_at ? new Date(user.created_at).toLocaleDateString() : ''}
                  className="w-full px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 text-sm"
                  readOnly
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1 sm:mb-2">
                  Last Updated
                </label>
                <input
                  type="text"
                  value={user?.updated_at ? new Date(user.updated_at).toLocaleDateString() : ''}
                  className="w-full px-3 py-2 sm:px-4 sm:py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 text-sm"
                  readOnly
                />
              </div>
            </div>
          </div>

          {/* Account Status */}
          <div className="bg-gray-50 rounded-lg p-3 sm:p-4">
            <h3 className="font-semibold text-gray-900 mb-2 sm:mb-3 text-sm sm:text-base">Account Status</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${user?.email_verified ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-xs sm:text-sm text-gray-600">
                  Email {user?.email_verified ? 'Verified' : 'Not Verified'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${user?.is_active ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className="text-xs sm:text-sm text-gray-600">
                  Account {user?.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-blue-500"></div>
                <span className="text-xs sm:text-sm text-gray-600 capitalize">
                  {user?.role} Account
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 pt-2 sm:pt-4">
            <button
              type="submit"
              disabled={loading || uploading}
              className="flex items-center justify-center gap-2 px-4 py-2 sm:px-6 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
            >
              <Save className="w-3 h-3 sm:w-4 sm:h-4" />
              {loading ? 'Updating...' : 'Update Profile'}
            </button>
            
            <button
              type="button"
              onClick={() => {
                setFormData({
                  full_name: user?.full_name || '',
                  phone: user?.phone || '',
                  avatar_url: user?.avatar_url || ''
                });
              }}
              className="px-4 py-2 sm:px-6 sm:py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm sm:text-base"
            >
              Reset Changes
            </button>
          </div>
        </form>

        {/* Additional Info */}
        <div className="mt-6 sm:mt-8 pt-4 sm:pt-6 border-t">
          <h3 className="font-semibold text-gray-900 mb-2 sm:mb-3 text-sm sm:text-base">Account Security</h3>
          <div className="space-y-2 sm:space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 rounded-lg gap-2 sm:gap-0">
              <div>
                <h4 className="font-medium text-gray-900 text-sm sm:text-base flex items-center gap-2">
                  <Lock className="w-3 h-3 sm:w-4 sm:h-4" />
                  Password
                </h4>
                <p className="text-xs sm:text-sm text-gray-600">Click to reset your password</p>
              </div>
              <button 
                onClick={() => setShowResetPassword(true)}
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-xs sm:text-sm w-full sm:w-auto"
              >
                Reset Password
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 bg-gray-50 rounded-lg gap-2 sm:gap-0">
              <div>
                <h4 className="font-medium text-gray-900 text-sm sm:text-base flex items-center gap-2">
                  <Mail className="w-3 h-3 sm:w-4 sm:h-4" />
                  Email Address
                </h4>
                <p className="text-xs sm:text-sm text-gray-600 break-all">{user?.email}</p>
              </div>
              <button 
                onClick={handleChangeEmail}
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-xs sm:text-sm w-full sm:w-auto"
              >
                Change Email
              </button>
            </div>
          </div>
          
          <h3 className="font-semibold text-gray-900 mb-2 sm:mb-3 mt-4 sm:mt-6 text-sm sm:text-base">Need Help?</h3>
          <p className="text-xs sm:text-sm text-gray-600 mb-2">
            If you have account issues or need assistance, please contact support.
          </p>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 text-xs sm:text-sm">
            <a href="mailto:support@youngdevsmarket.rw" className="text-blue-600 hover:text-blue-700 p-2 sm:p-0">
              Email Support
            </a>
            <a href="https://wa.me/250788000000" className="text-green-600 hover:text-green-700 p-2 sm:p-0">
              WhatsApp Support
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}