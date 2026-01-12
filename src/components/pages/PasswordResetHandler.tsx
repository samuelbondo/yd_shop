import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { AlertCircle, CheckCircle, Loader2 } from 'lucide-react';

interface PasswordResetHandlerProps {
  onNavigate: (page: string) => void;
}

export default function PasswordResetHandler({ onNavigate }: PasswordResetHandlerProps) {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handlePasswordResetLink = async () => {
      try {
        // Get URL parameters from both hash and search
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const urlParams = new URLSearchParams(window.location.search);
        
        const accessToken = hashParams.get('access_token') || urlParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token') || urlParams.get('refresh_token');
        const type = hashParams.get('type') || urlParams.get('type');
        const error = hashParams.get('error') || urlParams.get('error');
        const errorDescription = hashParams.get('error_description') || urlParams.get('error_description');

        // Handle errors from the magic link
        if (error) {
          console.error('Password reset error:', error, errorDescription);
          setStatus('error');
          setMessage('Invalid or expired reset link. Please request a new password reset.');
          return;
        }

        // Handle recovery type magic link
        if (type === 'recovery' && accessToken && refreshToken) {
          console.log('Processing password recovery link...');
          
          const { data, error: sessionError } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });

          if (sessionError) {
            console.error('Session error:', sessionError);
            setStatus('error');
            setMessage('Invalid or expired reset link. Please request a new password reset.');
            return;
          }

          if (data.session) {
            console.log('Password reset session established');
            setStatus('success');
            setMessage('Reset link verified! You can now set your new password.');
            
            // Clear URL parameters and redirect to reset password form
            window.history.replaceState({}, document.title, '/reset-password');
            setTimeout(() => onNavigate('reset-password'), 1000);
            return;
          }
        }

        // If no recovery parameters, check for existing session
        const { data: sessionData } = await supabase.auth.getSession();
        
        if (sessionData.session) {
          setStatus('success');
          setMessage('You can now set your new password.');
          setTimeout(() => onNavigate('reset-password'), 1000);
        } else {
          setStatus('error');
          setMessage('Invalid or expired reset link. Please request a new password reset.');
        }

      } catch (err) {
        console.error('Password reset handler error:', err);
        setStatus('error');
        setMessage('Unable to process reset link. Please try again.');
      }
    };

    handlePasswordResetLink();
  }, [onNavigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          {status === 'loading' && (
            <>
              <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Verifying Reset Link</h2>
              <p className="text-gray-600">Please wait while we verify your password reset link...</p>
            </>
          )}

          {status === 'success' && (
            <>
              <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Link Verified!</h2>
              <p className="text-gray-600 mb-4">{message}</p>
              <p className="text-sm text-gray-500">Redirecting you to set your new password...</p>
            </>
          )}

          {status === 'error' && (
            <>
              <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Reset Link Issue</h2>
              <p className="text-gray-600 mb-6">{message}</p>
              <div className="space-y-3">
                <button 
                  onClick={() => onNavigate('forgot-password')}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Request New Reset Link
                </button>
                <button 
                  onClick={() => onNavigate('auth')}
                  className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                >
                  Back to Login
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}