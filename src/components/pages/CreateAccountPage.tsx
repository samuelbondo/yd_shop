import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { AccountCreationService } from '../../lib/accountCreationService';
import { ArrowLeft, Eye, EyeOff, Check, AlertCircle, Store, Truck } from 'lucide-react';

interface CreateAccountPageProps {
  onNavigate: (page: string) => void;
}

export default function CreateAccountPage({ onNavigate }: CreateAccountPageProps) {
  const { user } = useAuth();
  const [token, setToken] = useState('');
  const [tokenData, setTokenData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    // Get token from URL
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    
    if (!urlToken) {
      setError('Invalid access. Account creation link is required.');
      setLoading(false);
      return;
    }

    setToken(urlToken);
    validateToken(urlToken);
  }, []);

  // Redirect if user is already logged in
  useEffect(() => {
    if (user) {
      onNavigate('home');
    }
  }, [user]);

  const validateToken = async (tokenValue: string) => {
    try {
      const result = await AccountCreationService.validateToken(tokenValue);
      
      if (result.success && result.tokenData) {
        setTokenData(result.tokenData);
        setFormData(prev => ({ ...prev, fullName: result.tokenData?.email?.split('@')[0] || '' }));
      } else {
        setError(result.error || 'Invalid or expired token');
      }
    } catch (err: any) {
      setError('Failed to validate token');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!formData.fullName.trim()) {
      setError('Full name is required');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setCreating(true);

    try {
      const result = await AccountCreationService.createApprovedAccount(
        token,
        formData.password,
        formData.fullName.trim()
      );

      if (result.success) {
        setSuccess(true);
      } else {
        setError(result.error || 'Failed to create account');
      }
    } catch (err: any) {
      setError('Account creation failed. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Validating your account creation link...</p>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Account Created Successfully!</h1>
          <p className="text-gray-600 mb-8">
            Your {tokenData?.role} account has been created. You can now sign in and access your dashboard.
          </p>
          <button
            onClick={() => onNavigate('auth')}
            className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            Sign In to Your Account
          </button>
        </div>
      </div>
    );
  }

  if (error && !tokenData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full mx-4">
          <button 
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </button>
          
          <div className="text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="w-10 h-10 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Invalid Link</h1>
            <p className="text-gray-600 mb-8">{error}</p>
            <button
              onClick={() => onNavigate('home')}
              className="w-full py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition"
            >
              Go to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <button 
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-white/80 hover:text-white mb-6 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className={`w-20 h-20 rounded-xl flex items-center justify-center mx-auto mb-4 ${
              tokenData?.role === 'vendor' ? 'bg-blue-100' : 'bg-green-100'
            }`}>
              {tokenData?.role === 'vendor' ? (
                <Store className={`w-10 h-10 ${tokenData?.role === 'vendor' ? 'text-blue-600' : 'text-green-600'}`} />
              ) : (
                <Truck className={`w-10 h-10 ${tokenData?.role === 'vendor' ? 'text-blue-600' : 'text-green-600'}`} />
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              Create Your {tokenData?.role === 'vendor' ? 'Vendor' : 'Rider'} Account
            </h1>
            <p className="text-gray-500 mt-1">
              Your application has been approved! Set up your password to get started.
            </p>
          </div>

          {/* Success info */}
          <div className={`mb-6 p-4 rounded-lg ${
            tokenData?.role === 'vendor' ? 'bg-blue-50 border border-blue-200' : 'bg-green-50 border border-green-200'
          }`}>
            <div className="flex items-center gap-2">
              <Check className={`w-5 h-5 ${tokenData?.role === 'vendor' ? 'text-blue-600' : 'text-green-600'}`} />
              <p className={`font-medium ${tokenData?.role === 'vendor' ? 'text-blue-900' : 'text-green-900'}`}>
                Application Approved
              </p>
            </div>
            <p className={`text-sm mt-1 ${tokenData?.role === 'vendor' ? 'text-blue-800' : 'text-green-800'}`}>
              Email: {tokenData?.email}
            </p>
          </div>

          {/* Error message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Your full name"
                required
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Create a secure password"
                  required
                  className="w-full px-4 py-3 pr-12 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Must be at least 6 characters long</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Confirm your password"
                required
                className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className={`w-full py-3 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed ${
                tokenData?.role === 'vendor' 
                  ? 'bg-blue-600 hover:bg-blue-700' 
                  : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {creating ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Terms */}
          <p className="mt-4 text-xs text-gray-500 text-center">
            By creating an account, you agree to our{' '}
            <a href="#" className="text-blue-600">Terms of Service</a> and{' '}
            <a href="#" className="text-blue-600">Privacy Policy</a>
          </p>
        </div>
      </div>
    </div>
  );
}