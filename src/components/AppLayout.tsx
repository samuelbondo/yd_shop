import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePlatformSettings } from '../contexts/PlatformSettingsContext';
import { Product } from '../types';
import Header from './ui/Header';
import Footer from './ui/Footer';
import FloatingWhatsApp from './ui/FloatingWhatsApp';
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
import SignupConfirmationPage from './pages/SignupConfirmationPage';
import HelpCenter from './pages/HelpCenter';
import MaintenanceMode from './MaintenanceMode';
import CustomerDashboard from './pages/CustomerDashboard';

function AppContent() {
  const { user, isLoading: authLoading } = useAuth();
  const { settings, ready: platformReady } = usePlatformSettings();
  
  // CRITICAL: Block until core contexts are ready
  if (!platformReady || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  
  const [currentPage, setCurrentPage] = useState(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const accessToken = urlParams.get('access_token');
    const type = urlParams.get('type');
    const pathname = window.location.pathname;
    
    if (urlParams.get('token')) {
      return 'create-account';
    } else if (accessToken && type === 'recovery') {
      return 'reset-password';
    } else if (accessToken && type === 'email_change') {
      return 'change-email';
    } else if (accessToken && type === 'signup') {
      return 'auth';
    } else if (pathname === '/signup' || pathname === '/login' || pathname === '/auth') {
      return 'auth';
    } else if (pathname === '/reset-password') {
      return 'reset-password';
    } else if (pathname === '/forgot-password') {
      return 'forgot-password';
    } else if (pathname === '/change-email') {
      return 'change-email';
    }
    
    return 'home';
  });
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const handleNavigate = (page: string) => {
    setCurrentPage(page);
    setSelectedProduct(null);
    window.scrollTo(0, 0);
  };

  // Auto-redirect users to their dashboards only after login
  React.useEffect(() => {
    if (user && currentPage === 'home') {
      // Only redirect if user just logged in (not on page refresh)
      const justLoggedIn = sessionStorage.getItem('justLoggedIn');
      if (justLoggedIn) {
        sessionStorage.removeItem('justLoggedIn');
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
            setCurrentPage('customer-dashboard');
            break;
        }
      }
    }
  }, [user]);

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
      case 'reset-password':
        return <ResetPasswordPage onNavigate={handleNavigate} />;
      case 'forgot-password':
        return <ForgotPasswordPage onNavigate={handleNavigate} />;
      case 'change-email':
        return <ChangeEmailPage onNavigate={handleNavigate} />;
      case 'signup':
        return <SignupConfirmationPage onNavigate={handleNavigate} />;
      case 'orders':
        return <OrdersPage onNavigate={handleNavigate} />;
      case 'customer-dashboard':
        return <CustomerDashboard onNavigate={handleNavigate} />;
      case 'vendor-dashboard':
        return user?.role === 'vendor' || user?.role === 'admin' ? (
          <VendorDashboard onNavigate={handleNavigate} />
        ) : (
          <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />
        );
      case 'rider-dashboard':
        return user?.role === 'rider' || user?.role === 'admin' ? (
          <RiderDashboard onNavigate={handleNavigate} />
        ) : (
          <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />
        );
      case 'admin-dashboard':
        return user?.role === 'admin' ? (
          <AdminDashboard onNavigate={handleNavigate} />
        ) : (
          <HomePage onViewProduct={handleViewProduct} onNavigate={handleNavigate} />
        );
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

  const showHeaderFooter = !['auth', 'create-account', 'forgot-password', 'reset-password', 'change-email', 'signup'].includes(currentPage);

  return (
    <div className="min-h-screen flex flex-col">
      {showHeaderFooter && <Header onNavigate={handleNavigate} currentPage={currentPage} />}
      <main className="flex-1">
        {renderPage()}
      </main>
      {showHeaderFooter && <Footer onNavigate={handleNavigate} />}
      {showHeaderFooter && <FloatingWhatsApp />}
    </div>
  );
}

export default function AppLayout() {
  return <AppContent />;
}