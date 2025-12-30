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
    console.log('View product:', product);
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