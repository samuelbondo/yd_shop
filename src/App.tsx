import React from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/contexts/AuthContext";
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
  React.useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const sanitizedReason = event.reason instanceof Error 
        ? `${event.reason.name}: ${event.reason.message}`
        : String(event.reason).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Unhandled promise rejection:', sanitizedReason);
      
      // Clear auth data if auth-related error
      if (sanitizedReason.includes('auth') || sanitizedReason.includes('session') || sanitizedReason.includes('token')) {
        sessionStorage.clear();
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('rememberedEmail');
      }
      
      event.preventDefault();
    };

    const handleError = (event: ErrorEvent) => {
      const sanitizedError = event.error instanceof Error
        ? `${event.error.name}: ${event.error.message}`
        : String(event.error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Global error:', sanitizedError);
      
      // Clear auth data if auth-related error
      if (sanitizedError.includes('auth') || sanitizedError.includes('session') || sanitizedError.includes('token')) {
        sessionStorage.clear();
        localStorage.removeItem('rememberMe');
        localStorage.removeItem('rememberedEmail');
      }
    };

    // Clear stale data on app start
    const lastActivity = localStorage.getItem('lastActivity');
    const now = Date.now();
    if (!lastActivity || now - parseInt(lastActivity) > 24 * 60 * 60 * 1000) {
      sessionStorage.clear();
    }
    localStorage.setItem('lastActivity', now.toString());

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
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <AuthGate>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/auth" element={<Index />} />
                    <Route path="/auth/callback" element={<Index />} />
                    <Route path="/reset-password" element={<Index />} />
                    <Route path="/forgot-password" element={<Index />} />
                    <Route path="/change-email" element={<Index />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </AuthGate>
              </BrowserRouter>
            </TooltipProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default App;