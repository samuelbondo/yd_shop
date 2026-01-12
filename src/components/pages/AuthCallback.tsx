import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Check, AlertCircle } from 'lucide-react';

interface AuthCallbackProps {
  onNavigate: (page: string) => void;
}

export default function AuthCallback({ onNavigate }: AuthCallbackProps) {
  const { user } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing your email confirmation...');

  useEffect(() => {
    // Handle email confirmation callback
    const handleAuthCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const type = urlParams.get('type') || hashParams.get('type');
      const error = urlParams.get('error') || hashParams.get('error');
      const errorDescription = urlParams.get('error_description') || hashParams.get('error_description');
      
      if (error) {
        setStatus('error');
        setMessage(errorDescription || 'Email confirmation failed. Please try again.');
        setTimeout(() => {
          onNavigate('auth');
        }, 3000);
        return;
      }
      
      if (type === 'signup') {
        // Email confirmed successfully - check if user is now logged in
        if (user?.role === 'customer') {
          setStatus('success');
          setMessage('Welcome to YD Shop! Redirecting to your dashboard...');
          setTimeout(() => {
            onNavigate('customer-dashboard');
          }, 2000);
        } else {
          setStatus('success');
          setMessage('Your email has been confirmed successfully! You can now sign in to your account.');
          setTimeout(() => {
            onNavigate('auth');
          }, 3000);
        }
      } else {
        // Redirect to appropriate dashboard if user is logged in
        if (user?.role) {
          setStatus('success');
          setMessage('Welcome back! Redirecting to your dashboard...');
          setTimeout(() => {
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
                onNavigate('customer-dashboard');
            }
          }, 2000);
        } else {
          setStatus('success');
          setMessage('Email confirmed! Please sign in to continue.');
          setTimeout(() => {
            onNavigate('auth');
          }, 2000);
        }
      }
    };

    handleAuthCallback();
  }, [user, onNavigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-green-600 flex items-center justify-center py-12 px-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 text-center max-w-md w-full">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
          status === 'loading' ? 'bg-blue-100' :
          status === 'success' ? 'bg-green-100' : 'bg-red-100'
        }`}>
          {status === 'loading' && (
            <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"></div>
          )}
          {status === 'success' && (
            <Check className="w-8 h-8 text-green-600" />
          )}
          {status === 'error' && (
            <AlertCircle className="w-8 h-8 text-red-600" />
          )}
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          {status === 'loading' ? 'Confirming Email...' :
           status === 'success' ? 'Email Confirmed!' : 'Confirmation Failed'}
        </h1>
        
        <p className="text-gray-600 mb-6">{message}</p>
        
        {status === 'loading' && (
          <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
            <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
            Please wait...
          </div>
        )}
        
        {status !== 'loading' && (
          <button
            onClick={() => onNavigate('auth')}
            className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
          >
            Continue to Sign In
          </button>
        )}
      </div>
    </div>
  );
}