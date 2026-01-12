import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AdminProfileService } from '../../lib/adminProfileService';
import { DisplaySanitizer } from '../../lib/displaySanitizer';
import { supabase, getImageUrl } from '../../lib/supabase';
import { User, Camera, Save, Phone, Mail, Shield, Calendar, Upload, Trash2, FileText, AlertCircle } from 'lucide-react';
export default function AdminProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  useEffect(() => {
    loadProfile();
  }, []);
  const loadProfile = async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      const result = await AdminProfileService.getProfile(user.id);
      if (result.success) {
        setProfile(result.data);
      } else {
        setError(result.error || 'Failed to load profile');
      }
    } catch (err) {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };
  const handleSave = async () => {
    if (!user?.id || !profile) return;
    try {
      setSaving(true);
      setError('');
      setSuccess('');
      const result = await AdminProfileService.updateProfile(user.id, {
        full_name: profile.full_name,
        phone: profile.phone,
        bio: profile.bio
      });
      if (result.success) {
        setSuccess('Profile updated successfully');
      } else {
        setError(result.error || 'Failed to update profile');
      }
    } catch (err) {
      setError('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };
  const handleAvatarUpload = async (file) => {
    if (!user?.id) return;
    try {
      setUploadingAvatar(true);
      setError('');
      setSuccess('');
      const result = await AdminProfileService.uploadProfileImage(file, user.id);
      if (result.success) {
        setProfile(prev => ({ ...prev, avatar_url: result.imageUrl }));
        setSuccess('Avatar updated successfully');
      } else {
        setError(result.error || 'Failed to upload avatar');
      }
    } catch (err) {
      setError('Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };
  const handleDeleteAvatar = async () => {
    if (!user?.id) return;
    try {
      setUploadingAvatar(true);
      const result = await AdminProfileService.deleteProfileImage(user.id);
      if (result.success) {
        setProfile(prev => ({ ...prev, avatar_url: null }));
        setSuccess('Avatar deleted successfully');
      } else {
        setError(result.error || 'Failed to delete avatar');
      }
    } catch (err) {
      setError('Failed to delete avatar');
    } finally {
      setUploadingAvatar(false);
    }
  };
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b">
          <h1 className="text-2xl font-bold text-gray-900">Admin Profile</h1>
          <p className="text-gray-600 mt-1">Manage your administrator profile information</p>
        </div>
        <div className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded flex items-center gap-2">
              <Shield className="w-5 h-5" />
              {success}
            </div>
          )}
          {/* Avatar Section */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              {profile?.avatar_url ? (
                <img
                  src={getImageUrl(profile.avatar_url)}
                  alt="Profile"
                  className="w-20 h-20 rounded-full object-cover"
                />
              ) : (
                <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="w-8 h-8 text-gray-400" />
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 flex gap-1">
                <label className="bg-blue-600 text-white p-1 rounded-full cursor-pointer hover:bg-blue-700">
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleAvatarUpload(file);
                      }
                    }}
                    className="hidden"
                  />
                </label>
                {profile?.avatar_url && (
                  <button
                    onClick={handleDeleteAvatar}
                    className="bg-red-600 text-white p-1 rounded-full cursor-pointer hover:bg-red-700"
                    disabled={uploadingAvatar}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            <div>
              <h3 className="text-lg font-medium text-gray-900">{profile?.full_name || 'Admin User'}</h3>
              <p className="text-gray-500">Administrator</p>
              {uploadingAvatar && <p className="text-sm text-blue-600 mt-1">Processing...</p>}
            </div>
          </div>
          {/* Profile Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
              <input
                type="text"
                value={profile?.full_name || ''}
                onChange={(e) => setProfile(prev => ({ ...prev, full_name: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  value={profile?.email || ''}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-gray-400" />
                <input
                  type="tel"
                  value={profile?.phone || ''}
                  onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Role</label>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value="Administrator"
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50 text-gray-500"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
              <textarea
                value={profile?.bio || ''}
                onChange={(e) => setProfile(prev => ({ ...prev, bio: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Tell us about yourself..."
              />
            </div>
          </div>
          {/* Account Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Account Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-500">Member since:</span>
                <span className="ml-2 text-gray-900">
                  {profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-gray-500">Last updated:</span>
                <span className="ml-2 text-gray-900">
                  {profile?.updated_at ? new Date(profile.updated_at).toLocaleDateString() : 'N/A'}
                </span>
              </div>
            </div>
          </div>
          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
