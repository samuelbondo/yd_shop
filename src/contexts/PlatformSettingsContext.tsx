import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { CacheService } from '@/lib/cacheService';
interface PlatformSettings {
  platform_name: string;
  platform_description: string;
  support_email: string;
  support_phone: string;
  maintenance_mode: boolean;
}
interface BannerSettings {
  show_banner: boolean;
  auto_play: boolean;
  slide_duration: number;
  slides: Array<{
    id: string;
    title: string;
    subtitle: string;
    button_text: string;
    background_image: string;
    text_color: string;
  }>;
}
interface PlatformSettingsContextType {
  settings: PlatformSettings;
  bannerSettings: BannerSettings;
  refreshSettings: () => void;
  saveBannerSettings: (newSettings: BannerSettings) => Promise<void>;
  loading: boolean;
  ready: boolean; // Added ready state
}
const defaultSettings: PlatformSettings = {
  platform_name: 'Young Devs Market',
  platform_description: 'Rwanda\'s #1 Student Marketplace',
  support_email: 'support@youngdevsmarket.rw',
  support_phone: '+250 788 000 000',
  maintenance_mode: false
};
const defaultBannerSettings: BannerSettings = {
  show_banner: true,
  auto_play: true,
  slide_duration: 5000,
  slides: [
    {
      id: '1',
      title: 'Welcome to Young Devs Market',
      subtitle: 'Rwanda\'s fastest-growing student marketplace',
      button_text: 'Shop Now',
      background_image: '',
      text_color: '#FFFFFF'
    },
    {
      id: '2',
      title: 'Quality Products for Students',
      subtitle: 'Find everything you need at affordable prices',
      button_text: 'Explore Now',
      background_image: '',
      text_color: '#FFFFFF'
    }
  ]
};
const PlatformSettingsContext = createContext<PlatformSettingsContextType>({
  settings: defaultSettings,
  bannerSettings: defaultBannerSettings,
  refreshSettings: () => {},
  saveBannerSettings: async () => {},
  loading: false,
  ready: false // Added ready default
});
export const usePlatformSettings = () => useContext(PlatformSettingsContext);
export const PlatformSettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<PlatformSettings>(defaultSettings);
  const [bannerSettings, setBannerSettings] = useState<BannerSettings>(defaultBannerSettings);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(true); // Start ready immediately
  const fetchedRef = useRef(false);
  const fetchSettings = async () => {
    try {
      setLoading(true);
      
      // Clear cache to ensure fresh data
      const platformCacheKey = 'platform_settings_v2';
      const bannerCacheKey = 'banner_settings_v2';
      CacheService.clear(platformCacheKey);
      CacheService.clear(bannerCacheKey);
      
      // Fetch fresh data from database
      const { data: platformData } = await supabase
        .from('system_settings')
        .select('*')
        .eq('key', 'platform_settings')
        .maybeSingle();
      
      const { data: bannerData } = await supabase
        .from('system_settings')
        .select('*')
        .eq('key', 'banner_settings')
        .maybeSingle();
      
      console.log('🎨 Banner data from DB:', JSON.stringify(bannerData, null, 2));
      
      const finalPlatformSettings = platformData?.value ? { ...defaultSettings, ...platformData.value } : defaultSettings;
      let finalBannerSettings = bannerData?.value ? { ...defaultBannerSettings, ...bannerData.value } : defaultBannerSettings;
      
      // Ensure banner is shown and has slides
      finalBannerSettings.show_banner = true;
      if (!finalBannerSettings.slides || finalBannerSettings.slides.length === 0) {
        finalBannerSettings.slides = defaultBannerSettings.slides;
      }
      
      console.log('🎨 Final banner settings:', JSON.stringify(finalBannerSettings, null, 2));
      
      setSettings(finalPlatformSettings);
      setBannerSettings(finalBannerSettings);
      
      // Cache the fresh data
      CacheService.set(platformCacheKey, finalPlatformSettings, 5);
      CacheService.set(bannerCacheKey, finalBannerSettings, 5);
      
    } catch (error) {
      console.warn('Using default settings:', error);
      setSettings(defaultSettings);
      setBannerSettings({ ...defaultBannerSettings, show_banner: true });
    } finally {
      setReady(true);
      setLoading(false);
    }
  };
  const saveBannerSettings = async (newSettings: BannerSettings) => {
    try {
      // Try to save to database
      const { error } = await supabase
        .from('system_settings')
        .upsert({
          key: 'banner_settings',
          value: newSettings,
          updated_at: new Date().toISOString()
        });
      if (error) throw error;

      // Clear banner cache immediately so changes are visible
      CacheService.clear('banner_settings_v2');

      // Update local state immediately to prevent need for refetch
      setBannerSettings(newSettings);

      console.log('🎨 Banner settings saved and cache cleared:', JSON.stringify(newSettings, null, 2));
    } catch (error) {
      console.error('Error saving banner settings:', error);
      throw error;
    }
  };
  const refreshSettings = () => {
    // ❌ TEMPORARILY DISABLED - causing infinite loop
    // fetchSettings();
  };
  useEffect(() => {
    console.log('[PlatformSettings deps]', 'mounting once');
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    
    // ONLY initial fetch - NO REALTIME
    fetchSettings();
  }, []); // MUST BE EMPTY
  return (
    <PlatformSettingsContext.Provider value={{ settings, bannerSettings, refreshSettings, saveBannerSettings, loading, ready }}>
      {children}
    </PlatformSettingsContext.Provider>
  );
};