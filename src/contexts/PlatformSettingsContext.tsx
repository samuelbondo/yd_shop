import React, { createContext, useContext, useState, useEffect } from 'react';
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

  const fetchSettings = async () => {
    try {
      // Set ready immediately with defaults - NEVER block UI
      setSettings(defaultSettings);
      setBannerSettings(defaultBannerSettings);
      setReady(true); // CRITICAL: Always set ready
      setLoading(false);
      
      const platformCacheKey = 'platform_settings_v2';
      const bannerCacheKey = 'banner_settings_v2';
      
      const cachedPlatform = CacheService.get(platformCacheKey);
      const cachedBanner = CacheService.get(bannerCacheKey);
      
      if (cachedPlatform && cachedBanner) {
        setSettings(cachedPlatform);
        setBannerSettings(cachedBanner);
        return;
      }

      // Try to fetch from database in background - non-blocking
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
      
      const finalPlatformSettings = platformData?.value ? { ...defaultSettings, ...platformData.value } : defaultSettings;
      const finalBannerSettings = bannerData?.value ? { ...defaultBannerSettings, ...bannerData.value } : defaultBannerSettings;
      
      setSettings(finalPlatformSettings);
      setBannerSettings(finalBannerSettings);
      
      CacheService.set(platformCacheKey, finalPlatformSettings, 5);
      CacheService.set(bannerCacheKey, finalBannerSettings, 5);
      
    } catch (error) {
      console.warn('Using default settings:', error);
      // Always ensure defaults are set
      setSettings(defaultSettings);
      setBannerSettings(defaultBannerSettings);
    } finally {
      // CRITICAL: Always set ready and loading false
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
      
      // Update local state
      setBannerSettings(newSettings);
    } catch (error) {
      console.error('Error saving banner settings:', error);
      throw error;
    }
  };

  const refreshSettings = () => {
    fetchSettings();
  };

  useEffect(() => {
    fetchSettings();

    // Subscribe to settings changes
    const subscription = supabase
      .channel('platform-settings')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'system_settings',
        filter: 'key=eq.platform_settings'
      }, () => {
        fetchSettings();
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'system_settings',
        filter: 'key=eq.banner_settings'
      }, () => {
        fetchSettings();
      })
      .subscribe();

    return () => subscription.unsubscribe();
  }, []);

  return (
    <PlatformSettingsContext.Provider value={{ settings, bannerSettings, refreshSettings, saveBannerSettings, loading, ready }}>
      {children}
    </PlatformSettingsContext.Provider>
  );
};