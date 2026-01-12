import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Mail, Lock, User, Phone, Eye, EyeOff, ArrowLeft } from 'lucide-react';
interface AuthPageProps {
  onNavigate: (page: string) => void;
}
export default function AuthPage({ onNavigate }: AuthPageProps) {
  const { login, loginWithOTP, verifyOTP, register, isLoading, user, error: authError, clearError } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loginSuccess, setLoginSuccess] = useState(false);

  // Use auth error directly for immediate display
  const displayError = authError || error;
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'customer',
    confirmPassword: '',
    rememberMe: false
  });
  // Initialize form with remembered email if available
  useEffect(() => {
    const rememberMe = localStorage.getItem('rememberMe') === 'true';
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberMe && rememberedEmail) {
      setFormData(prev => ({ ...prev, email: rememberedEmail, rememberMe: true }));
    }
  }, []);

  // Clear any existing errors when switching between login/register modes
  useEffect(() => {
    clearError(); // Clear auth context error
    setError('');
    setSuccess('');
  }, [mode, clearError]);

  // Handle redirect after successful login
  useEffect(() => {
    if (loginSuccess && user) {
      setSuccess('Login successful! Redirecting to dashboard...');
      // Redirect after showing success message
      const timer = setTimeout(() => {
        window.location.href = '/'; // Force navigation to dashboard
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [loginSuccess, user]);

  // Handle case where user is already logged in when visiting auth page
  useEffect(() => {
    if (user && !loginSuccess && !isLoading) {
      setSuccess('You are already logged in! Redirecting to dashboard...');
      // Redirect after showing message
      const timer = setTimeout(() => {
        window.location.href = '/'; // Force navigation to dashboard
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [user, loginSuccess, isLoading]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clear any existing errors
    clearError();
    setError('');
    setSuccess('');

    // Client-side validation for login
    if (mode === 'login') {
      if (!formData.email?.trim()) {
        setError('Please enter your email address');
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setError('Please enter a valid email address');
        return;
      }
      if (!formData.password?.trim()) {
        setError('Please enter your password');
        return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters long');
        return;
      }
    }

    if (mode === 'register') {
      // Client-side validation
      if (!formData.email?.trim()) {
        setError('Email is required');
        return;
      }
      if (!formData.fullName?.trim() || formData.fullName.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters)');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
      if (formData.phone && formData.phone.trim() && !/^[+]?[0-9\s\-()]{10,}$/.test(formData.phone.trim())) {
        setError('Please enter a valid phone number');
        return;
      }
    }

    try {
      if (mode === 'login') {
        const success = await login(formData.email, formData.password, formData.rememberMe);
        if (success) {
          setLoginSuccess(true);

          // Set session storage flags for homepage success message
          sessionStorage.setItem('loginSuccess', 'true');
          sessionStorage.setItem('loginMessage', 'Login successful! Welcome back to YD Shop.');
        }
        // Error will be displayed via authError if login fails
        return;
      } else if (mode === 'register') {
        const result = await register(formData.email, formData.password, formData.fullName, formData.phone);
        if (result.success) {
          setSuccess('Registration successful! Please check your email to confirm your account before signing in.');

          // Set session storage flags for homepage success message
          sessionStorage.setItem('signupSuccess', 'true');
          sessionStorage.setItem('signupMessage', 'Registration successful! Please check your email to confirm your account.');

          // Clear form data but keep email for easy login
          setFormData({
            email: formData.email, // Keep email for convenience
            password: '',
            fullName: '',
            phone: '',
            role: 'customer',
            confirmPassword: '',
            rememberMe: false
          });
          // Auto-switch to login mode after 5 seconds to give time to read the message
          setTimeout(() => {
            setMode('login');
            setSuccess('');
          }, 5000);
          return;
        }
      }
      // Navigation will be handled by useEffect when user state changes
    } catch (err: any) {
      // Only handle registration errors here since login errors are handled in AuthContext
      if (mode === 'register') {
        let errorMessage = err.message || 'Registration failed';
        
        if (errorMessage.includes('User already registered')) {
          setError('An account with this email already exists. Please sign in instead.');
        } else if (errorMessage.includes('Password should be at least')) {
          setError('Password must be at least 6 characters long.');
        } else if (errorMessage.includes('Invalid email')) {
          setError('Please enter a valid email address.');
        } else if (errorMessage.includes('signup disabled')) {
          setError('New registrations are temporarily disabled. Please try again later.');
        } else {
          setError(errorMessage.length > 100 ? 'Something went wrong. Please try again or contact support.' : errorMessage);
        }
      }
    }
  };
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        {/* Back button */}
        <button 
          onClick={() => {
            clearError();
            onNavigate('home');
          }}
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
              {mode === 'login' ? 'Welcome Back!' : 'Create Account'}
            </h1>
            <p className="text-gray-500 mt-1">
              {mode === 'login' ? 'Sign in to continue shopping' : 'Join YD Shop today'}
            </p>
          </div>
          {/* Success message */}
          {success && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="text-green-600 text-sm mb-3">
                {success}
              </div>
              {mode === 'register' && success.includes('Registration successful') && (
                <>
                  <div className="text-sm text-gray-600 mb-3">
                    Switching to login in 3 seconds...
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setSuccess('');
                      setFormData({ ...formData, password: '', confirmPassword: '' });
                    }}
                    className="shop-now-btn w-full py-2 rounded-lg font-medium transition text-sm"
                  >
                    Continue to Sign In Now
                  </button>
                </>
              )}
            </div>
          )}
          {/* Loading indicator */}
          {isLoading && (
            <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center justify-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
                <span className="text-blue-600 text-sm">Processing your request...</span>
              </div>
            </div>
          )}
          {/* Error message */}
          {displayError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
              {displayError}
            </div>
          )}
          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Registration Notice */}
            {mode === 'register' && (
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm text-blue-800">
                  <strong>Customer Registration Only</strong><br/>
                  Want to become a vendor or rider? <button 
                    type="button"
                    onClick={() => {
                      clearError();
                      onNavigate('become-vendor');
                    }}
                    className="text-blue-600 underline hover:text-blue-700"
                  >Apply as Vendor</button> or <button 
                    type="button"
                    onClick={() => {
                      clearError();
                      onNavigate('become-rider');
                    }}
                    className="text-blue-600 underline hover:text-blue-700"
                  >Apply as Rider</button>
                </div>
              </div>
            )}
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
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  className="w-full pl-10 pr-12 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setShowPassword(!showPassword);
                    }
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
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
                    autoComplete="new-password"
                    required
                    className="w-full pl-10 pr-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}
            {/* Remember Me checkbox for login */}
            {mode === 'login' && (
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="rememberMe"
                  checked={formData.rememberMe}
                  onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="rememberMe" className="ml-2 block text-sm text-gray-700">
                  Remember me for 30 days
                </label>
              </div>
            )}
            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="shop-now-btn w-full py-3 rounded-lg font-semibold transition disabled:bg-blue-400"
            >
              {isLoading ? 'Please wait...' : 
               mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>
          {/* Login Options */}
          {mode === 'login' && (
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-center text-sm">
                <button 
                  type="button" 
                  onClick={() => {
                    clearError();
                    onNavigate('forgot-password');
                  }}
                  className="text-blue-600 hover:text-blue-700"
                >
                  Forgot password?
                </button>
              </div>
            </div>
          )}
          {/* Toggle mode */}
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
