import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

interface AuthCallbackPageProps {
  onNavigate: (page: string) => void;
}

export default function AuthCallbackPage({ onNavigate }: AuthCallbackPageProps) {
  const { updateUser } = useAuth();
  const [message, setMessage] = useState('Processing authentication...');
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function handleAuth() {
      try {
        const { data, error } = await supabase.auth.getSessionFromUrl({ storeSession: true });

        if (!mounted) return;

        if (error) {
          console.error('Auth callback error:', error);
          setError('Authentication failed. Please try logging in manually.');
          return;
        }

        if (data.session?.user) {
          // Build full user object
          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('id', data.session.user.id)
            .single();

          const fullUser = profile || {
            id: data.session.user.id,
            email: data.session.user.email || '',
            full_name: data.session.user.user_metadata?.full_name || data.session.user.email?.split('@')[0] || '',
            role: 'customer',
            is_active: true,
            email_verified: !!data.session.user.email_confirmed_at,
            created_at: data.session.user.created_at,
            updated_at: data.session.user.updated_at
          };

          updateUser(fullUser);
          sessionStorage.setItem('justLoggedIn', 'true');

          // Redirect based on role
          switch (fullUser.role) {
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
              break;
          }
          return;
        }

        setError('No user session found. Please log in manually.');
      } catch (err: any) {
        console.error('Unexpected auth error:', err);
        setError('Authentication failed. Please try again.');
      }
    }

    handleAuth();

    return () => {
      mounted = false;
    };
  }, [updateUser, onNavigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-600 via-blue-700 to-green-600 px-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
        {error ? (
          <>
            <h1 className="text-xl font-semibold text-red-600 mb-4">Authentication Error</h1>
            <p className="text-gray-600">{error}</p>
            <button
              onClick={() => onNavigate('auth')}
              className="mt-6 w-full py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition"
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold text-gray-900 mb-4">Authentication in progress...</h1>
            <p className="text-gray-500">{message}</p>
            <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mt-4"></div>
          </>
        )}
      </div>
    </div>
  );
}