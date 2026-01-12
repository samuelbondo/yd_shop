import React, { useState } from 'react';
import { AuthProvider } from '../contexts/AuthContext-simple';
import { CartProvider } from '../contexts/CartContext-simple';
import { PlatformProvider } from '../contexts/PlatformContext-simple';
import { PlatformSettingsProvider } from '../contexts/PlatformSettingsContext';
import SimpleHome from './pages/SimpleHome';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
function AppContent() {
  const [currentPage, setCurrentPage] = useState('home');
  const handleNavigate = (page: string) => {
    setCurrentPage(page);
  };
  const handleViewProduct = (product: any) => {
    // If logging is needed, sanitize the product data:
    // const sanitizedProduct = typeof product === 'object' && product !== null
    //   ? { id: product.id, name: String(product.name || '').substring(0, 100) }
    //   : String(product).substring(0, 100);
    // console.log('Viewing product:', sanitizedProduct);
  };
  const renderPage = () => {
    switch (currentPage) {
      case 'forgot-password':
        return <ForgotPasswordPage onNavigate={handleNavigate} />;
      default:
        return <SimpleHome onViewProduct={handleViewProduct} onNavigate={handleNavigate} />;
    }
  };
  return (
    <div className="min-h-screen">
      {renderPage()}
    </div>
  );
}
export default function AppLayout() {
  return (
    <AuthProvider>
      <PlatformSettingsProvider>
        <PlatformProvider>
          <CartProvider>
            <AppContent />
          </CartProvider>
        </PlatformProvider>
      </PlatformSettingsProvider>
    </AuthProvider>
  );
}