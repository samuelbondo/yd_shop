import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Check, AlertCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';

interface CreateAccountPageProps {
  onNavigate: (page: string) => void;
}

export default function CreateAccountPage({ onNavigate }: CreateAccountPageProps) {
  const [token, setToken] = useState('');
  const [tokenData, setTokenData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    // Get token from URL
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    
    if (urlToken) {
      setToken(urlToken);
      verifyToken(urlToken);
    } else {
      setError('Invalid or missing token');
      setLoading(false);
    }
  }, []);

  const verifyToken = async (tokenValue: string) => {
    try {
      const { data, error } = await supabase
        .from('account_creation_tokens')
        .select('*')
        .eq('token', tokenValue)
        .eq('used', false)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error || !data) {
        setError('Invalid or expired token');
        return;
      }

      setTokenData(data);
    } catch (err) {
      setError('Failed to verify token');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setCreating(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setCreating(false);
      return;
    }

    try {
      // Create user account with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: tokenData.email,
        password: formData.password,
        options: {
          data: {
            full_name: tokenData.application_type === 'vendor' ? 'Vendor' : 'Rider'
          }
        }
      });

      if (authError) throw authError;

      if (authData.user) {
        // Get application data
        const tableName = tokenData.application_type === 'vendor' ? 'vendor_applications' : 'rider_applications';
        const { data: application } = await supabase
          .from(tableName)
          .select('*')
          .eq('id', tokenData.application_id)
          .single();

        if (application) {
          // Create user record in users table
          await supabase.from('users').insert({
            id: authData.user.id,
            email: tokenData.email,
            full_name: application.full_name,
            phone: application.phone,
            role: tokenData.application_type,
            is_active: true,
            email_verified: true
          });

          // Create profile based on application type
          if (tokenData.application_type === 'vendor') {
            await supabase.from('vendor_profiles').insert({
              user_id: authData.user.id,
              business_name: application.business_name,
              business_description: application.business_description,
              address: application.address,
              momo_number: application.momo_number,
              momo_name: application.momo_name,
              is_verified: true
            });
          } else {
            await supabase.from('rider_profiles').insert({
              user_id: authData.user.id,
              vehicle_type: application.vehicle_type,
              vehicle_plate: application.vehicle_plate,
              is_verified: true,
              availability: 'offline'
            });
          }
        }

        // Mark token as used
        await supabase
          .from('account_creation_tokens')
          .update({ used: true })
          .eq('token', token);

        setSuccess(true);
      }
    } catch (err: any) {
      setError('Failed to create account: ' + err.message);
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying token...</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Account Created Successfully!</h1>
          <p className="text-gray-600 mb-8">
            Your {tokenData?.application_type} account has been created. You can now login with your email and password.
          </p>
          <button 
            onClick={() => onNavigate('auth')}
            className="px-8 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  if (error && !tokenData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Invalid Token</h1>
          <p className="text-gray-600 mb-8">{error}</p>
          <button 
            onClick={() => onNavigate('home')}
            className="px-8 py-3 bg-gray-600 text-white rounded-xl font-semibold hover:bg-gray-700 transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-md mx-auto px-4 py-12">
        <button 
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-8 transition group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          Back to Home
        </button>

        <div className="bg-white rounded-2xl shadow-xl border p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Create Your Account</h1>
            <p className="text-gray-600">
              Your {tokenData?.application_type} application has been approved!
              <br />Create your password to access your account.
            </p>
          </div>

          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-800">
              <strong>Email:</strong> {tokenData?.email}
            </p>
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

          <form onSubmit={handleCreateAccount} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Profile Photo (Optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;
                  if (file && file.size > 2 * 1024 * 1024) {
                    setError('Image too large (max 2MB)');
                    return;
                  }
                  setFormData({ ...formData, avatar: file });
                }}
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">Upload a profile photo (max 2MB)</p>
              {formData.avatar && (
                <p className="text-sm text-green-600 mt-1">✓ {formData.avatar.name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  minLength={6}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Confirm Password *
              </label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                required
                placeholder="Confirm your password"
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-blue-800 transition-all transform hover:scale-[1.02] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {creating ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}