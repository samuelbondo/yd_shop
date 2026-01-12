import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { MainAppProviders } from './MainAppProviders';

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthStable, isLoginInProgress, error, user } = useAuth();
  const [forceShow, setForceShow] = React.useState(false);

  // Emergency timeout - force show content after 2 seconds
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (isLoading || !isAuthStable) {
        sessionStorage.clear();
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('rememberedEmail');
        setForceShow(true);
      }
    }, 2000);
    
    return () => clearTimeout(timer);
  }, [isLoading, isAuthStable]);

  // Check if we're on an auth-related page where we should allow messages to be displayed
  const currentPath = window.location.pathname;
  const isOnAuthPage = currentPath === '/auth' || currentPath === '/auth/callback' ||
                      currentPath === '/reset-password' || currentPath === '/forgot-password' ||
                      currentPath === '/change-email';

  // Show loading overlay without changing component tree structure
  const shouldShowLoading = !forceShow && ((isLoginInProgress && !error && !user && !isOnAuthPage) || 
                           (isLoading && !isAuthStable && !user && !isOnAuthPage));

  // Add route debugging - only when needed
  React.useEffect(() => {
    const routeInfo = {
      path: window.location.pathname,
      isAuthenticated: !!user,
      userId: user?.id,
      role: user?.role,
      isAdmin: user?.role === 'admin',
      isOnAuthPage
    };
    console.log('[ROUTE]', JSON.stringify(routeInfo, null, 2));
  }, [user?.id, user?.role]); // Only log when auth state actually changes

  return (
    <>
      {shouldShowLoading && (
        <div className="fixed inset-0 z-50 min-h-screen flex items-center justify-center bg-white">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600">{isLoginInProgress ? 'Logging in...' : 'Loading...'}</p>
          </div>
        </div>
      )}
      {isOnAuthPage ? (
        children // NO providers on auth pages - this stops the redirect loop
      ) : (
        <MainAppProviders>
          {children}
        </MainAppProviders>
      )}
    </>
  );
}
