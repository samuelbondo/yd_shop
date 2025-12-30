import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { CacheService } from '@/lib/cacheService';

interface PlatformSettings {
  platform_name: string;
  platform_description: string;
  platform_commission: number;
  mtn_number: string;
  mtn_name: string;
  airtel_number: string;
  airtel_name: string;
  support_phone: string;
  support_email: string;
  support_whatsapp: string;
  maintenance_mode: boolean;
  allow_new_registrations: boolean;
}

interface PlatformContextType {
  settings: PlatformSettings;
  refreshSettings: () => void;
}

const defaultSettings: PlatformSettings = {
  platform_name: 'Young Devs Market',
  platform_description: 'Multi-vendor e-commerce platform for Rwanda',
  platform_commission: 5,
  mtn_number: '+250 788 000 000',
  mtn_name: 'Young Devs Ltd',
  airtel_number: '+250 738 000 000',
  airtel_name: 'Young Devs Ltd',
  support_phone: '+250794047261',
  support_email: 'support@youngdevsmarket.rw',
  support_whatsapp: '+250794047261',
  maintenance_mode: false,
  allow_new_registrations: true
};

const PlatformContext = createContext<PlatformContextType>({
  settings: defaultSettings,
  refreshSettings: () => {}
});

export const usePlatform = () => useContext(PlatformContext);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<PlatformSettings>(defaultSettings);

  const fetchSettings = async () => {
    try {
      const cacheKey = 'platform_settings';
      const cached = CacheService.get(cacheKey);
      if (cached) {
        setSettings(cached);
        return;
      }

      const { data } = await supabase
        .from('system_settings')
        .select('*');

      if (data) {
        const settingsMap = new Map(data.map(s => [s.key, s.value]));
        
        const newSettings = {
          platform_name: settingsMap.get('platform_info')?.name || defaultSettings.platform_name,
          platform_description: settingsMap.get('platform_info')?.description || defaultSettings.platform_description,
          platform_commission: settingsMap.get('platform_commission')?.percentage || defaultSettings.platform_commission,
          mtn_number: settingsMap.get('momo_payment_info')?.mtn_number || defaultSettings.mtn_number,
          mtn_name: settingsMap.get('momo_payment_info')?.mtn_name || defaultSettings.mtn_name,
          airtel_number: settingsMap.get('momo_payment_info')?.airtel_number || defaultSettings.airtel_number,
          airtel_name: settingsMap.get('momo_payment_info')?.airtel_name || defaultSettings.airtel_name,
          support_phone: settingsMap.get('support_contact')?.phone || defaultSettings.support_phone,
          support_email: settingsMap.get('support_contact')?.email || defaultSettings.support_email,
          support_whatsapp: settingsMap.get('support_contact')?.whatsapp || defaultSettings.support_whatsapp,
          maintenance_mode: settingsMap.get('platform_status')?.maintenance_mode || defaultSettings.maintenance_mode,
          allow_new_registrations: settingsMap.get('platform_status')?.allow_new_registrations || defaultSettings.allow_new_registrations
        };
        
        setSettings(newSettings);
        CacheService.set(cacheKey, newSettings, 5);
      }
    } catch (error) {
      console.error('Error fetching platform settings:', error);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <PlatformContext.Provider value={{ settings, refreshSettings: fetchSettings }}>
      {children}
    </PlatformContext.Provider>
  );
};