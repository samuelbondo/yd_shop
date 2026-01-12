import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Check, AlertCircle, ArrowLeft } from 'lucide-react';
interface SignupConfirmationPageProps {
  onNavigate: (page: string) => void;
}
export default function SignupConfirmationPage({ onNavigate }: SignupConfirmationPageProps) {
  const { user } = useAuth();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  useEffect(() => {
    // Check if this is an email confirmation
    const urlParams = new URLSearchParams(window.location.search);
    const accessToken = urlParams.get('access_token');
    const type = urlParams.get('type');
    const error = urlParams.get('error');
    const errorDescription = urlParams.get('error_description');
    
    if (error) {
      setStatus('error');
      setMessage(errorDescription || 'Email confirmation failed');
    } else if (accessToken && (type === 'signup' || type === 'email')) {
      setStatus('success');
      setMessage('Your email has been confirmed successfully!');
      
      // Update user's email_verified status if they're logged in
      if (user) {
        // Trigger a refresh of user data to update email_verified status
        window.location.reload();
      }
    } else if (user?.email_verified) {
      setStatus('success');
      setMessage('Welcome! Your account is ready.');
    } else if (user) {
      setStatus('success');
      setMessage('Your email has been confirmed! You can now access all features.');
    } else {
      setStatus('error');
      setMessage('Invalid confirmation link or session expired');
    }
  }, [user]);
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center py-12 px-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white">Confirming your email...</p>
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
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6 ${
            status === 'success' ? 'bg-green-100' : 'bg-red-100'
          }`}>
            {status === 'success' ? (
              <Check className="w-8 h-8 text-green-600" />
            ) : (
              <AlertCircle className="w-8 h-8 text-red-600" />
            )}
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">
            {status === 'success' ? 'Email Confirmed!' : 'Confirmation Failed'}
          </h1>
          <p className="text-gray-600 mb-8">{message}</p>
          <div className="space-y-3">
            {status === 'success' ? (
              <>
                <button 
                  onClick={() => onNavigate('auth')}
                  className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  Sign In Now
                </button>
                <button 
                  onClick={() => onNavigate('home')}
                  className="w-full py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition"
                >
                  Continue Browsing
                </button>
              </>
            ) : (
              <>
                <button 
                  onClick={() => onNavigate('auth')}
                  className="w-full py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  Try Again
                </button>
                <button 
                  onClick={() => onNavigate('home')}
                  className="w-full py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition"
                >
                  Back to Home
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}