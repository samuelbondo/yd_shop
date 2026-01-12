import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePlatformSettings } from '../contexts/PlatformSettingsContext';
import { Product } from '../types';
import Header from './ui/Header';
import Footer from './ui/Footer';
import FloatingWhatsApp from './ui/FloatingWhatsApp';
import BackToTopButton from './ui/BackToTopButton';
import HomePage from './pages/HomePage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import AuthPage from './pages/AuthPage';
import OrdersPage from './pages/OrdersPage';
import VendorDashboard from './pages/VendorDashboard';
import RiderDashboard from './pages/RiderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import ApplicationPages from './pages/ApplicationPages';
import CreateAccountPage from './pages/CreateAccountPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import ChangeEmailPage from './pages/ChangeEmailPage';
import AuthCallbackPage from './pages/AuthCallbackPage';
import HelpCenter from './pages/HelpCenter';
import MaintenanceMode from './MaintenanceMode';
import AuthCallback from './pages/AuthCallback';
import AdminApplicationManagement from './pages/AdminApplicationManagement';
import CustomerDashboard from './pages/CustomerDashboard';
function AppContent() {
  const { user, isLoading: authLoading, isLoginInProgress } = useAuth();
  const { settings, ready: platformReady } = usePlatformSettings();
  
  const [currentPage, setCurrentPage] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const pathname = window.location.pathname;
    
    // Check for account creation token
    if (urlParams.get('token')) {
      return 'create-account';
    }
    
    // Check for password recovery (both PKCE and hash-based)
    const code = urlParams.get('code');
    const accessToken = hashParams.get('access_token') || urlParams.get('access_token');
    const type = hashParams.get('type') || urlParams.get('type');
    
    if ((code && pathname === '/reset-password') || (accessToken && type === 'recovery') || pathname === '/reset-password') {
      return 'reset-password';
    }
    
    // Check for email change
    if (accessToken && type === 'email_change') {
      return 'change-email';
    }
    
    // Check for signup confirmation
    if ((accessToken && type === 'signup') || pathname === '/auth/callback') {
      return 'auth-callback';
    }
    
    // Check pathname-based routing
    if (pathname === '/auth/callback') {
      return 'auth/callback';
    } else if (pathname === '/signup' || pathname === '/login' || pathname === '/auth') {
      return 'auth';
    } else if (pathname === '/auth/callback') {
      return 'auth/callback';
    } else if (pathname === '/forgot-password') {
      return 'forgot-password';
    } else if (pathname === '/change-email') {
      return 'change-email';
    }
    
    return 'home';
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Show loading overlay without changing component tree structure
  const shouldShowLoading = !platformReady || authLoading;
  const handleNavigate = (page: string) => {
    setCurrentPage(page);
    setSelectedProduct(null);
    window.scrollTo(0, 0);
  };
  // FIXED: Remove redirect loop - only redirect on successful login, not on every render
  React.useEffect(() => {
    // Only redirect if user just logged in from auth page
    const justLoggedIn = sessionStorage.getItem('justLoggedIn');
    if (user && currentPage === 'auth' && justLoggedIn && !isLoginInProgress) {
      sessionStorage.removeItem('justLoggedIn');
      
      // Redirect to appropriate dashboard based on user role
      switch (user.role) {
        case 'admin':
          setCurrentPage('admin-dashboard');
          break;
        case 'vendor':
          setCurrentPage('vendor-dashboard');
          break;
        case 'rider':
          setCurrentPage('rider-dashboard');
          break;
        case 'customer':
        default:
          setCurrentPage('customer-dashboard');
          break;
      }
    }
  }, [user?.id, user?.role, isLoginInProgress]); // CRITICAL: Remove currentPage from deps to prevent loop
  // SAFE maintenance mode check - only after ready
  if (
    platformReady &&
    settings?.maintenance_mode === true &&
    user?.role !== 'admin' &&
    !['auth', 'create-account', 'forgot-password', 'change-email', 'signup'].includes(currentPage)
  ) {
    return <MaintenanceMode onNavigate={handleNavigate} />;
  }
  const handleViewProduct = (product: Product) => {
    setSelectedProduct(product);
    setCurrentPage('product-detail');
    window.scrollTo(0, 0);
  };
  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />;
      case 'product-detail': {
        // Extract productId from URL params for direct access
        const urlParams = new URLSearchParams(window.location.search);
        const productId = urlParams.get('id');
        return (
          <ProductDetailPage
            product={selectedProduct}
            productId={productId || undefined}
            onBack={() => handleNavigate('home')}
            onNavigate={handleNavigate}
          />
        );
      }
      case 'cart':
        return <CartPage onNavigate={handleNavigate} />;
      case 'checkout':
        return <CheckoutPage onNavigate={handleNavigate} />;
      case 'auth':
        return <AuthPage onNavigate={handleNavigate} />;
      case 'auth-callback':
        return <AuthCallback onNavigate={handleNavigate} />;
      case 'reset-password':
        return <ResetPasswordPage onNavigate={handleNavigate} />;
      case 'forgot-password':
        return <ForgotPasswordPage onNavigate={handleNavigate} />;
      case 'change-email':
        return <ChangeEmailPage onNavigate={handleNavigate} />;
      case 'auth/callback':
        return <AuthCallbackPage onNavigate={handleNavigate} />;
      case 'signup':
        return <AuthCallbackPage onNavigate={handleNavigate} />;
      case 'orders':
        return <OrdersPage onNavigate={handleNavigate} />;
      case 'customer-dashboard':
        return <CustomerDashboard onNavigate={handleNavigate} />;
      case 'vendor-dashboard':
        // Strict role-based access control - only vendors and admins can access vendor dashboard
        if (!user) {
          setCurrentPage('auth');
          return <AuthPage onNavigate={handleNavigate} />;
        }
        if (user.role !== 'vendor' && user.role !== 'admin') {
          // Redirect unauthorized users to their appropriate dashboard or home
          switch (user.role) {
            case 'rider':
              setCurrentPage('rider-dashboard');
              return <RiderDashboard onNavigate={handleNavigate} />;
            case 'customer':
              setCurrentPage('customer-dashboard');
              return <CustomerDashboard onNavigate={handleNavigate} />;
            default:
              setCurrentPage('home');
              return <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />;
          }
        }
        return <VendorDashboard onNavigate={handleNavigate} />;
      case 'rider-dashboard':
        // Strict role-based access control - only riders and admins can access rider dashboard
        if (!user) {
          setCurrentPage('auth');
          return <AuthPage onNavigate={handleNavigate} />;
        }
        if (user.role !== 'rider' && user.role !== 'admin') {
          // Redirect unauthorized users to their appropriate dashboard or home
          switch (user.role) {
            case 'vendor':
              setCurrentPage('vendor-dashboard');
              return <VendorDashboard onNavigate={handleNavigate} />;
            case 'customer':
              setCurrentPage('customer-dashboard');
              return <CustomerDashboard onNavigate={handleNavigate} />;
            default:
              setCurrentPage('home');
              return <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />;
          }
        }
        return <RiderDashboard onNavigate={handleNavigate} />;
      case 'admin-applications':
        if (!user || user.role !== 'admin') {
          setCurrentPage('auth');
          return <AuthPage onNavigate={handleNavigate} />;
        }
        return <AdminApplicationManagement onNavigate={handleNavigate} />;
      case 'admin-dashboard':
        // Strict role-based access control - only admins can access admin dashboard
        if (!user) {
          setCurrentPage('auth');
          return <AuthPage onNavigate={handleNavigate} />;
        }
        if (user.role !== 'admin') {
          // Redirect unauthorized users to their appropriate dashboard or home
          switch (user.role) {
            case 'vendor':
              setCurrentPage('vendor-dashboard');
              return <VendorDashboard onNavigate={handleNavigate} />;
            case 'rider':
              setCurrentPage('rider-dashboard');
              return <RiderDashboard onNavigate={handleNavigate} />;
            case 'customer':
              setCurrentPage('customer-dashboard');
              return <CustomerDashboard onNavigate={handleNavigate} />;
            default:
              setCurrentPage('home');
              return <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />;
          }
        }
        return <AdminDashboard onNavigate={handleNavigate} user={user} />;
      case 'create-account':
        return <CreateAccountPage onNavigate={handleNavigate} />;
      case 'help':
        return <HelpCenter onNavigate={handleNavigate} />;
      case 'become-vendor':
        return <ApplicationPages type="vendor" onNavigate={handleNavigate} />;
      case 'become-rider':
        return <ApplicationPages type="rider" onNavigate={handleNavigate} />;
      default:
        return <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />;
    }
  };
  const showHeaderFooter = !['auth', 'auth-callback', 'create-account', 'forgot-password', 'reset-password', 'change-email', 'signup'].includes(currentPage);
  const isDashboard = ['customer-dashboard', 'vendor-dashboard', 'rider-dashboard', 'admin-dashboard'].includes(currentPage);
  
  return (
    <div className="min-h-screen flex flex-col">
      {shouldShowLoading && (
        <div className="fixed inset-0 z-50 min-h-screen flex items-center justify-center bg-white">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      )}
      {showHeaderFooter && <Header onNavigate={handleNavigate} currentPage={currentPage} />}
      <main className="flex-1">
        {renderPage()}
      </main>
      {showHeaderFooter && <Footer onNavigate={handleNavigate} />}
      {showHeaderFooter && <FloatingWhatsApp />}
      {showHeaderFooter && !isDashboard && <BackToTopButton />}
    </div>
  );
}
export default function AppLayout() {
  return <AppContent />;
}