import React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/AuthContext";
import { PlatformSettingsProvider } from "@/contexts/PlatformSettingsContext";
import { PlatformProvider } from "@/contexts/PlatformContext";
import { CartProvider } from "@/contexts/CartContext";
import { AppProvider } from "@/contexts/AppContext";
import { ProductCacheProvider } from "@/contexts/ProductCacheContext";
import { RealtimeProvider } from "@/realtime/RealtimeProvider";
import ErrorBoundary from "@/components/ErrorBoundary";
import AuthGate from "@/components/AuthGate";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

const App = () => {
  console.log('🔥 APP RENDERED');
  
  React.useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      event.preventDefault();
    };
    
    const handleError = (event: ErrorEvent) => {
      console.error('Global error:', event.error);
    };
    
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);
    
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);
  
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <PlatformSettingsProvider>
              <PlatformProvider>
                <RealtimeProvider enabled={true}>
                  <ProductCacheProvider>
                    <CartProvider>
                      <AppProvider>
                        <TooltipProvider>
                          <Toaster />
                          <Sonner />
                          <BrowserRouter>
                            <AuthGate>
                              <Routes>
                                <Route path="/" element={<Index />} />
                                <Route path="/auth" element={<Index />} />
                                <Route path="/reset-password" element={<Index />} />
                                <Route path="/forgot-password" element={<Index />} />
                                <Route path="/change-email" element={<Index />} />
                                <Route path="*" element={<NotFound />} />
                              </Routes>
                            </AuthGate>
                          </BrowserRouter>
                        </TooltipProvider>
                      </AppProvider>
                    </CartProvider>
                  </ProductCacheProvider>
                </RealtimeProvider>
              </PlatformProvider>
            </PlatformSettingsProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;
