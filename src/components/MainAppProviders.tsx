import React, { ReactNode } from 'react';
import { PlatformSettingsProvider } from '@/contexts/PlatformSettingsContext';
import { PlatformProvider } from '@/contexts/PlatformContext';
import { CartProvider } from '@/contexts/CartContext';
import { AppProvider } from '@/contexts/AppContext';
import { ProductCacheProvider } from '@/contexts/ProductCacheContext';
import { CategoriesProvider } from '@/contexts/CategoriesContext';
import { RealtimeProvider } from '@/realtime/RealtimeProvider';

interface MainAppProvidersProps {
  children: ReactNode;
}

export function MainAppProviders({ children }: MainAppProvidersProps) {
  return (
    <PlatformSettingsProvider>
      <PlatformProvider>
        <RealtimeProvider enabled={true}>
          <ProductCacheProvider>
            <CategoriesProvider>
              <CartProvider>
                <AppProvider>
                  {children}
                </AppProvider>
              </CartProvider>
            </CategoriesProvider>
          </ProductCacheProvider>
        </RealtimeProvider>
      </PlatformProvider>
    </PlatformSettingsProvider>
  );
}