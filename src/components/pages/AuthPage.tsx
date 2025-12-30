import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Mail, Lock, User, Phone, Eye, EyeOff, ArrowLeft } from 'lucide-react';

interface AuthPageProps {
  onNavigate: (page: string) => void;
}

export default function AuthPage({ onNavigate }: AuthPageProps) {
  const { login, loginWithOTP, verifyOTP, register, isLoading, user } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'otp-request' | 'otp-verify'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    confirmPassword: '',
    otpCode: ''
  });

  // Redirect user to appropriate dashboard after login
  useEffect(() => {
    if (isLoading || !user?.role) return;

    switch (user.role) {
      case 'admin':
        onNavigate('admin-dashboard');
        break;
      case 'vendor':
        onNavigate('vendor-dashboard');
        break;
      case 'rider':
        onNavigate('rider-dashboard');
        break;
      default:
        onNavigate('home');
    }
  }, [isLoading, user?.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'register') {
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
    }

    try {
      if (mode === 'login') {
        await login(formData.email, formData.password);
      } else if (mode === 'register') {
        await register(formData.email, formData.password, formData.fullName, formData.phone);
        setSuccess('Registration successful! Please check your email to confirm your account.');
      } else if (mode === 'otp-request') {
        await loginWithOTP(formData.email);
        setOtpEmail(formData.email);
        setMode('otp-verify');
        setSuccess('Verification code sent to your email!');
      } else if (mode === 'otp-verify') {
        await verifyOTP(otpEmail, formData.otpCode);
      }
      // Navigation will be handled by useEffect when user state changes
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Back button */}
        <button 
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2 text-white/80 hover:text-white mb-6 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Home
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-xl overflow-hidden flex items-center justify-center mx-auto mb-4">
              <img 
                src="/logo.jpeg" 
                alt="Young Devs Market Logo" 
                className="w-full h-full object-cover"
              />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              {mode === 'login' ? 'Welcome Back!' : 
               mode === 'register' ? 'Create Account' :
               mode === 'otp-request' ? 'Sign In with Code' :
               'Enter Verification Code'}
            </h1>
            <p className="text-gray-500 mt-1">
              {mode === 'login' ? 'Sign in to continue shopping' : 
               mode === 'register' ? 'Join YD Shop today' :
               mode === 'otp-request' ? 'We\'ll send you a verification code' :
               `Code sent to ${otpEmail}`}
            </p>
          </div>

          {/* Success message */}
          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-600 text-sm">
              {success}
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* OTP Request Form */}
            {mode === 'otp-request' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="you@example.com"
                    required
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}

            {/* OTP Verification Form */}
            {mode === 'otp-verify' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                <input
                  type="text"
                  value={formData.otpCode}
                  onChange={(e) => setFormData({ ...formData, otpCode: e.target.value })}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  required
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-lg font-mono"
                />
                <p className="text-xs text-gray-500 mt-1 text-center">
                  Didn't receive the code? 
                  <button 
                    type="button" 
                    onClick={() => {
                      setMode('otp-request');
                      setFormData({ ...formData, otpCode: '' });
                    }}
                    className="text-blue-600 hover:text-blue-700 ml-1"
                  >
                    Resend
                  </button>
                </p>
              </div>
            )}

            {/* Regular Login/Register Forms */}
            {(mode === 'login' || mode === 'register') && (
              <>
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="John Doe"
                    required
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+250 788 000 000"
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    required
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}
              </>  
            )}

            {/* Submit Button */}
            {(mode === 'login' || mode === 'register' || mode === 'otp-request' || mode === 'otp-verify') && (
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-blue-400"
              >
                {isLoading ? 'Please wait...' : 
                 mode === 'login' ? 'Sign In' :
                 mode === 'register' ? 'Create Account' :
                 mode === 'otp-request' ? 'Send Code' :
                 'Verify Code'}
              </button>
            )}
          </form>

          {/* Login Options */}
          {mode === 'login' && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-center text-sm">
                <button 
                  type="button" 
                  onClick={() => onNavigate('forgot-password')}
                  className="text-blue-600 hover:text-blue-700"
                >
                  Forgot password?
                </button>
              </div>
            </div>
          )}

          {/* Back to Login from OTP */}
          {(mode === 'otp-request' || mode === 'otp-verify') && (
            <div className="mt-6 text-center">
              <button 
                type="button" 
                onClick={() => {
                  setMode('login');
                  setFormData({ ...formData, otpCode: '' });
                  setSuccess('');
                }}
                className="text-sm text-gray-600 hover:text-gray-700"
              >
                ← Back to password login
              </button>
            </div>
          )}

          {/* Toggle mode */}
          {(mode === 'login' || mode === 'register') && (
            <div className="mt-6 text-center">
              <p className="text-gray-600">
                {mode === 'login' ? "Don't have an account?" : 'Already have an account?'}
                <button
                  onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                  className="ml-2 text-blue-600 font-medium hover:text-blue-700"
                >
                  {mode === 'login' ? 'Sign Up' : 'Sign In'}
                </button>
              </p>
            </div>
          )}

          {/* Terms */}
          {mode === 'register' && (
            <p className="mt-4 text-xs text-gray-500 text-center">
              By creating an account, you agree to our{' '}
              <a href="#" className="text-blue-600">Terms of Service</a> and{' '}
              <a href="#" className="text-blue-600">Privacy Policy</a>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
