import React from 'react';
import { Settings, Mail, Phone } from 'lucide-react';
import { usePlatformSettings } from '../contexts/PlatformSettingsContext';

export default function MaintenanceMode({ onNavigate }: { onNavigate: (page: string) => void }) {
  const { settings } = usePlatformSettings();

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <Settings className="w-8 h-8 text-blue-600" />
        </div>
        
        <h1 className="text-xl font-bold text-gray-900 mb-4">We'll Be Right Back!</h1>
        
        <p className="text-gray-600 mb-6">
          {settings.platform_name} is currently undergoing maintenance. We'll be back online shortly.
        </p>
        
        <div className="space-y-2 text-sm text-gray-500 mb-6">
          <div className="flex items-center justify-center gap-2">
            <Mail className="w-4 h-4" />
            <span>{settings.support_email}</span>
          </div>
          
          <div className="flex items-center justify-center gap-2">
            <Phone className="w-4 h-4" />
            <span>{settings.support_phone}</span>
          </div>
        </div>
        
        <button
          onClick={() => onNavigate('auth')}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          Admin Access
        </button>
      </div>
    </div>
  );
}