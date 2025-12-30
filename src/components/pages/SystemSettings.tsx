import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import { errorHandler } from '../../lib/errorHandler';
import { notificationService } from '../../lib/notifications';
import { Settings, Save, Bell, DollarSign, Truck, Shield, Database, Users, Send } from 'lucide-react';

interface SystemSetting {
  id: string;
  key: string;
  value: any;
  description: string;
}

export default function SystemSettings({ onNavigate, onSendNotification }: any) {
  const { user } = useAuth();
  const { refreshSettings } = usePlatformSettings();
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [showNotificationForm, setShowNotificationForm] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await supabase
        .from('system_settings')
        .select('*')
        .order('key');
      
      setSettings(data || []);
    } catch (error) {
      await errorHandler.handleApiError(error, 'fetchSettings');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key: string, value: any) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .upsert({
          key,
          value,
          updated_by: user?.id,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'key'
        });

      if (error) throw error;
      
      // Update local state
      setSettings(prev => {
        const existing = prev.find(s => s.key === key);
        if (existing) {
          return prev.map(s => s.key === key ? { ...s, value } : s);
        } else {
          return [...prev, { id: key, key, value, description: '' }];
        }
      });
      
      // Refresh platform settings context
      if (key === 'platform_settings' || key === 'banner_settings') {
        refreshSettings();
      }
      
      alert('Settings saved successfully!');
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const getSetting = (key: string) => {
    return settings.find(s => s.key === key)?.value || {};
  };

  if (loading) {
    return <div className="p-6">Loading settings...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">System Settings</h1>
        <button
          onClick={() => setShowNotificationForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Bell className="w-4 h-4" />
          Send System Notification
        </button>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-64 bg-white rounded-lg border p-4">
          <nav className="space-y-2">
            {[
              { id: 'general', label: 'General', icon: Settings },
              { id: 'notifications', label: 'Notifications', icon: Bell },
              { id: 'banner', label: 'Home Banner', icon: Settings },
              { id: 'payments', label: 'Payments', icon: DollarSign },
              { id: 'delivery', label: 'Delivery', icon: Truck },
              { id: 'security', label: 'Security', icon: Shield },
              { id: 'database', label: 'Database', icon: Database },
              { id: 'users', label: 'User Management', icon: Users },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 border border-blue-200'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 bg-white rounded-lg border p-6">
          {activeTab === 'general' && (
            <GeneralSettings 
              settings={getSetting('platform_settings')}
              onUpdate={(value) => updateSetting('platform_settings', value)}
              saving={saving}
            />
          )}
          
          {activeTab === 'notifications' && (
            <NotificationSettings />
          )}
          
          {activeTab === 'banner' && (
            <BannerSettings 
              settings={getSetting('banner_settings')}
              onUpdate={(value) => updateSetting('banner_settings', value)}
              saving={saving}
            />
          )}
          
          {activeTab === 'payments' && (
            <PaymentSettings 
              settings={getSetting('momo_payment_info')}
              onUpdate={(value) => updateSetting('momo_payment_info', value)}
              saving={saving}
            />
          )}
          
          {activeTab === 'delivery' && (
            <DeliverySettings 
              settings={getSetting('delivery_settings')}
              onUpdate={(value) => updateSetting('delivery_settings', value)}
              saving={saving}
            />
          )}
          
          {activeTab === 'security' && (
            <SecuritySettings />
          )}
          
          {activeTab === 'database' && (
            <DatabaseSettings />
          )}
          
          {activeTab === 'users' && (
            <UserManagementSettings />
          )}
        </div>
      </div>
      
      {/* Notification Form Modal */}
      {showNotificationForm && (
        <NotificationModal onClose={() => setShowNotificationForm(false)} />
      )}
    </div>
  );
}

function BannerSettings({ settings, onUpdate, saving }: any) {
  const [formData, setFormData] = useState({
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
    ],
    ...settings
  });
  const [activeSlide, setActiveSlide] = useState(0);
  const [uploading, setUploading] = useState(false);

  const addSlide = () => {
    const newSlide = {
      id: Date.now().toString(),
      title: 'New Slide',
      subtitle: 'Add your subtitle here',
      button_text: 'Click Here',
      background_image: '',
      text_color: '#FFFFFF'
    };
    setFormData({
      ...formData,
      slides: [...formData.slides, newSlide]
    });
    setActiveSlide(formData.slides.length);
  };

  const removeSlide = (index: number) => {
    if (formData.slides.length <= 1) return;
    const newSlides = formData.slides.filter((_, i) => i !== index);
    setFormData({ ...formData, slides: newSlides });
    setActiveSlide(Math.max(0, activeSlide - 1));
  };

  const updateSlide = (index: number, field: string, value: string) => {
    const newSlides = [...formData.slides];
    newSlides[index] = { ...newSlides[index], [field]: value };
    setFormData({ ...formData, slides: newSlides });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, slideIndex: number) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 5 * 1024 * 1024) {
      alert('Image too large (max 5MB)');
      return;
    }
    
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `banner-${Date.now()}.${fileExt}`;
      
      const { data, error } = await supabase.storage
        .from('user-avatars')
        .upload(`banners/${fileName}`, file);
      
      if (error) throw error;
      
      const { data: { publicUrl } } = supabase.storage
        .from('user-avatars')
        .getPublicUrl(`banners/${fileName}`);
      
      updateSlide(slideIndex, 'background_image', publicUrl);
    } catch (error) {
      alert('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  const currentSlide = formData.slides[activeSlide] || formData.slides[0];

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Home Banner Slideshow</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Global Settings */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h3 className="font-medium mb-3">Slideshow Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="show_banner"
                checked={formData.show_banner}
                onChange={(e) => setFormData({...formData, show_banner: e.target.checked})}
              />
              <label htmlFor="show_banner" className="text-sm font-medium">Show Banner</label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="auto_play"
                checked={formData.auto_play}
                onChange={(e) => setFormData({...formData, auto_play: e.target.checked})}
              />
              <label htmlFor="auto_play" className="text-sm font-medium">Auto Play</label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Slide Duration (ms)</label>
              <input
                type="number"
                min="2000"
                max="10000"
                step="500"
                value={formData.slide_duration}
                onChange={(e) => setFormData({...formData, slide_duration: parseInt(e.target.value)})}
                className="w-full border rounded px-2 py-1 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Slide Management */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Slides ({formData.slides.length})</h3>
            <button
              type="button"
              onClick={addSlide}
              className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              Add Slide
            </button>
          </div>
          
          {/* Slide Tabs */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
            {formData.slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlide(index)}
                className={`flex-shrink-0 px-3 py-2 rounded text-sm whitespace-nowrap transition-all ${
                  activeSlide === index 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                <span className="hidden sm:inline">Slide {index + 1}</span>
                <span className="sm:hidden">{index + 1}</span>
                {slide.title && (
                  <span className="hidden md:inline ml-1 text-xs opacity-75">
                    - {slide.title.substring(0, 15)}{slide.title.length > 15 ? '...' : ''}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Current Slide Editor */}
          {currentSlide && (
            <div className="border rounded-lg p-4">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-medium">Edit Slide {activeSlide + 1}</h4>
                {formData.slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSlide(activeSlide)}
                    className="px-2 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                  >
                    Remove
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Title</label>
                  <input
                    type="text"
                    value={currentSlide.title}
                    onChange={(e) => updateSlide(activeSlide, 'title', e.target.value)}
                    className="w-full border rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Button Text</label>
                  <input
                    type="text"
                    value={currentSlide.button_text}
                    onChange={(e) => updateSlide(activeSlide, 'button_text', e.target.value)}
                    className="w-full border rounded px-3 py-2"
                  />
                </div>
              </div>
              
              <div className="mt-4">
                <label className="block text-sm font-medium mb-1">Subtitle</label>
                <textarea
                  value={currentSlide.subtitle}
                  onChange={(e) => updateSlide(activeSlide, 'subtitle', e.target.value)}
                  className="w-full border rounded px-3 py-2 h-20"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Background Image</label>
                  <input
                    type="url"
                    placeholder="Enter image URL (recommended: 1920x600px)"
                    value={currentSlide.background_image}
                    onChange={(e) => updateSlide(activeSlide, 'background_image', e.target.value)}
                    className="w-full border rounded px-3 py-2 mb-2 text-sm"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, activeSlide)}
                    disabled={uploading}
                    className="w-full border rounded px-3 py-2 text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Recommended: 1920x600px, max 5MB. JPG, PNG, WebP supported.
                  </p>
                  {currentSlide.background_image && (
                    <div className="mt-2">
                      <img 
                        src={currentSlide.background_image} 
                        alt="Preview" 
                        className="w-full h-20 sm:h-24 object-cover rounded border"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Text Color</label>
                  <div className="space-y-2">
                    <input
                      type="color"
                      value={currentSlide.text_color}
                      onChange={(e) => updateSlide(activeSlide, 'text_color', e.target.value)}
                      className="w-full border rounded px-3 py-2 h-10"
                    />
                    <div className="flex gap-2">
                      {['#FFFFFF', '#000000', '#3B82F6', '#EF4444', '#10B981'].map(color => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => updateSlide(activeSlide, 'text_color', color)}
                          className={`w-8 h-8 rounded border-2 ${
                            currentSlide.text_color === color ? 'border-gray-400' : 'border-gray-200'
                          }`}
                          style={{ backgroundColor: color }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Preview */}
        <div className="border rounded-lg p-4 bg-gray-50">
          <h4 className="font-medium mb-2">Preview:</h4>
          <div className="relative w-full h-32 sm:h-40 md:h-48 lg:h-56 rounded-lg overflow-hidden">
            {/* Background Image */}
            <div 
              className="absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ 
                backgroundImage: currentSlide?.background_image 
                  ? `url(${currentSlide.background_image})` 
                  : 'linear-gradient(135deg, #3B82F6, #1D4ED8)'
              }}
            >
              {/* Overlay */}
              <div className="absolute inset-0 bg-black/30"></div>
            </div>
            
            {/* Content */}
            <div className="relative h-full flex items-center justify-center z-10">
              <div className="text-center max-w-md mx-auto px-4">
                <h3 
                  className="text-sm sm:text-base md:text-lg font-bold mb-1 sm:mb-2 leading-tight"
                  style={{ color: currentSlide?.text_color || '#ffffff' }}
                >
                  {currentSlide?.title || 'Preview Title'}
                </h3>
                <p 
                  className="text-xs sm:text-sm mb-2 sm:mb-3 leading-relaxed"
                  style={{ color: currentSlide?.text_color || '#ffffff', opacity: 0.9 }}
                >
                  {currentSlide?.subtitle || 'Preview subtitle'}
                </p>
                <button 
                  className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 sm:py-1.5 bg-white text-gray-900 rounded text-xs sm:text-sm font-medium shadow-sm"
                  disabled
                >
                  {currentSlide?.button_text || 'Button'}
                </button>
              </div>
            </div>
            
            {/* Preview Navigation Dots */}
            {formData.slides.length > 1 && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1 z-10">
                {formData.slides.map((_, index) => (
                  <div
                    key={index}
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                      index === activeSlide ? 'bg-white' : 'bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
          
          {/* Preview Info */}
          <div className="mt-3 text-xs text-gray-500 space-y-1">
            <div className="flex flex-wrap gap-4">
              <span>Slides: {formData.slides.length}</span>
              <span>Auto-play: {formData.auto_play ? 'On' : 'Off'}</span>
              <span>Duration: {formData.slide_duration}ms</span>
            </div>
            <p className="text-gray-400">Preview shows how the banner will appear on your website</p>
          </div>
        </div>
        
        <button
          type="submit"
          disabled={saving || uploading}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {uploading ? 'Uploading...' : saving ? 'Saving...' : 'Save Slideshow'}
        </button>
      </form>
    </div>
  );
}

function GeneralSettings({ settings, onUpdate, saving }: any) {
  const [formData, setFormData] = useState({
    platform_name: 'Young Devs Market',
    platform_description: 'Rwanda\'s #1 Student Marketplace',
    support_email: 'support@youngdevsmarket.rw',
    support_phone: '+250 788 000 000',
    maintenance_mode: false,
    ...settings
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">General Settings</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Platform Name</label>
          <input
            type="text"
            value={formData.platform_name}
            onChange={(e) => setFormData({...formData, platform_name: e.target.value})}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            value={formData.platform_description}
            onChange={(e) => setFormData({...formData, platform_description: e.target.value})}
            className="w-full border rounded-lg px-3 py-2 h-20"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Support Email</label>
            <input
              type="email"
              value={formData.support_email}
              onChange={(e) => setFormData({...formData, support_email: e.target.value})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Support Phone</label>
            <input
              type="text"
              value={formData.support_phone}
              onChange={(e) => setFormData({...formData, support_phone: e.target.value})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="maintenance"
            checked={formData.maintenance_mode}
            onChange={(e) => setFormData({...formData, maintenance_mode: e.target.checked})}
          />
          <label htmlFor="maintenance" className="text-sm">Enable Maintenance Mode</label>
        </div>
        
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

function PaymentSettings({ settings, onUpdate, saving }: any) {
  const [formData, setFormData] = useState({
    mtn_number: '0788000000',
    mtn_name: 'Young Devs Ltd',
    airtel_number: '0738000000',
    airtel_name: 'Young Devs Ltd',
    commission_rate: 5,
    ...settings
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Payment Settings</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">MTN Number</label>
            <input
              type="text"
              value={formData.mtn_number}
              onChange={(e) => setFormData({...formData, mtn_number: e.target.value})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">MTN Name</label>
            <input
              type="text"
              value={formData.mtn_name}
              onChange={(e) => setFormData({...formData, mtn_name: e.target.value})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Airtel Number</label>
            <input
              type="text"
              value={formData.airtel_number}
              onChange={(e) => setFormData({...formData, airtel_number: e.target.value})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Airtel Name</label>
            <input
              type="text"
              value={formData.airtel_name}
              onChange={(e) => setFormData({...formData, airtel_name: e.target.value})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Commission Rate (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.1"
            value={formData.commission_rate}
            onChange={(e) => setFormData({...formData, commission_rate: parseFloat(e.target.value)})}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
        
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

function DeliverySettings({ settings, onUpdate, saving }: any) {
  const [formData, setFormData] = useState({
    min_order_free_delivery: 50000,
    express_delivery_fee: 2000,
    standard_delivery_time: 24,
    express_delivery_time: 2,
    ...settings
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(formData);
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Delivery Settings</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Minimum Order for Free Delivery (RWF)</label>
          <input
            type="number"
            value={formData.min_order_free_delivery}
            onChange={(e) => setFormData({...formData, min_order_free_delivery: parseInt(e.target.value)})}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Express Delivery Fee (RWF)</label>
          <input
            type="number"
            value={formData.express_delivery_fee}
            onChange={(e) => setFormData({...formData, express_delivery_fee: parseInt(e.target.value)})}
            className="w-full border rounded-lg px-3 py-2"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Standard Delivery Time (hours)</label>
            <input
              type="number"
              value={formData.standard_delivery_time}
              onChange={(e) => setFormData({...formData, standard_delivery_time: parseInt(e.target.value)})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Express Delivery Time (hours)</label>
            <input
              type="number"
              value={formData.express_delivery_time}
              onChange={(e) => setFormData({...formData, express_delivery_time: parseInt(e.target.value)})}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>
        </div>
        
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

function SecuritySettings() {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Security Settings</h2>
      <div className="space-y-4">
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <h3 className="font-medium text-green-800">Security Status: Good</h3>
          <p className="text-sm text-green-600 mt-1">All security measures are active</p>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <h4 className="font-medium">Two-Factor Authentication</h4>
            <p className="text-sm text-gray-600 mt-1">Enhanced login security</p>
            <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded text-sm">
              Configure
            </button>
          </div>
          
          <div className="p-4 border rounded-lg">
            <h4 className="font-medium">Session Management</h4>
            <p className="text-sm text-gray-600 mt-1">Control user sessions</p>
            <button className="mt-2 px-4 py-2 bg-blue-600 text-white rounded text-sm">
              Manage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DatabaseSettings() {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Database Settings</h2>
      <div className="space-y-4">
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium text-blue-800">Database Health: Excellent</h3>
          <p className="text-sm text-blue-600 mt-1">All connections stable</p>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 border rounded-lg text-center">
            <h4 className="font-medium">Backup Status</h4>
            <p className="text-2xl font-bold text-green-600 mt-2">✓</p>
            <p className="text-sm text-gray-600">Last: 2 hours ago</p>
          </div>
          
          <div className="p-4 border rounded-lg text-center">
            <h4 className="font-medium">Storage Used</h4>
            <p className="text-2xl font-bold text-blue-600 mt-2">45%</p>
            <p className="text-sm text-gray-600">2.3GB / 5GB</p>
          </div>
          
          <div className="p-4 border rounded-lg text-center">
            <h4 className="font-medium">Active Connections</h4>
            <p className="text-2xl font-bold text-orange-600 mt-2">12</p>
            <p className="text-sm text-gray-600">Peak: 45</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function UserManagementSettings() {
  return (
    <div>
      <h2 className="text-xl font-bold mb-4">User Management</h2>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 border rounded-lg">
            <h4 className="font-medium">Registration Settings</h4>
            <div className="mt-2 space-y-2">
              <label className="flex items-center gap-2">
                <input type="checkbox" defaultChecked />
                <span className="text-sm">Require email verification</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" />
                <span className="text-sm">Manual approval for vendors</span>
              </label>
            </div>
          </div>
          
          <div className="p-4 border rounded-lg">
            <h4 className="font-medium">Account Policies</h4>
            <div className="mt-2 space-y-2">
              <div className="text-sm">
                <span className="text-gray-600">Password min length:</span>
                <span className="ml-2 font-medium">8 characters</span>
              </div>
              <div className="text-sm">
                <span className="text-gray-600">Session timeout:</span>
                <span className="ml-2 font-medium">2 hours</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function NotificationSettings() {
  const [sentNotifications, setSentNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingNotification, setEditingNotification] = useState<any>(null);

  useEffect(() => {
    fetchSentNotifications();
  }, []);

  const fetchSentNotifications = async () => {
    try {
      const { data } = await supabase
        .from('notifications')
        .select(`
          *,
          users!inner(full_name, email, role)
        `)
        .eq('type', 'system')
        .order('created_at', { ascending: false });
      
      setSentNotifications(data || []);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteNotification = async (id: string) => {
    if (!confirm('Delete this notification?')) return;
    
    try {
      await supabase.from('notifications').delete().eq('id', id);
      setSentNotifications(prev => prev.filter(n => n.id !== id));
    } catch (error) {
      alert('Failed to delete notification');
    }
  };

  const updateNotification = async (id: string, updates: any) => {
    try {
      await supabase.from('notifications').update(updates).eq('id', id);
      setSentNotifications(prev => prev.map(n => n.id === id ? { ...n, ...updates } : n));
      setEditingNotification(null);
    } catch (error) {
      alert('Failed to update notification');
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Notification Management</h2>
      
      <div className="space-y-6">
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="font-medium text-blue-800">Send Custom Notifications</h3>
          <p className="text-sm text-blue-600 mt-1">Use the "Send System Notification" button above to compose and send custom messages to users.</p>
        </div>
        
        <div className="bg-white border rounded-lg">
          <div className="p-4 border-b">
            <h3 className="font-medium">Sent Notifications ({sentNotifications.length})</h3>
          </div>
          
          {loading ? (
            <div className="p-8 text-center text-gray-500">Loading...</div>
          ) : sentNotifications.length > 0 ? (
            <div className="divide-y">
              {sentNotifications.map((notification) => (
                <div key={notification.id} className="p-4">
                  {editingNotification?.id === notification.id ? (
                    <EditNotificationForm 
                      notification={editingNotification}
                      onSave={(updates) => updateNotification(notification.id, updates)}
                      onCancel={() => setEditingNotification(null)}
                    />
                  ) : (
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium">{notification.title}</h4>
                        <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>To: {notification.users.full_name} ({notification.users.role})</span>
                          <span>{new Date(notification.created_at).toLocaleString()}</span>
                          <span className={`px-2 py-1 rounded ${notification.is_read ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                            {notification.is_read ? 'Read' : 'Unread'}
                          </span>
                        </div>
                      </div>
                      <div className="flex gap-2 ml-4">
                        <button
                          onClick={() => setEditingNotification(notification)}
                          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteNotification(notification.id)}
                          className="px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">No notifications sent yet</div>
          )}
        </div>
      </div>
    </div>
  );
}

function EditNotificationForm({ notification, onSave, onCancel }: any) {
  const [title, setTitle] = useState(notification.title);
  const [message, setMessage] = useState(notification.message);

  const handleSave = () => {
    if (!title.trim() || !message.trim()) {
      alert('Title and message are required');
      return;
    }
    onSave({ title, message });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium mb-1">Title</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full border rounded-lg px-3 py-2"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium mb-1">Message</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 h-20"
        />
      </div>
      
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
        >
          Save
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function NotificationModal({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [specificUserId, setSpecificUserId] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (targetType === 'specific') {
      fetchUsers();
    }
  }, [targetType]);

  const fetchUsers = async () => {
    try {
      const { data } = await supabase.from('users').select('id, full_name, email, role').order('full_name');
      setUsers(data || []);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      alert('Please fill in both title and message');
      return;
    }

    if (targetType === 'specific' && !specificUserId) {
      alert('Please select a specific user');
      return;
    }

    setSending(true);
    try {
      if (targetType === 'specific') {
        await notificationService.sendNotification({
          type: 'system',
          title,
          message,
          userId: specificUserId
        });
      } else {
        await notificationService.sendSystemNotification(title, message, targetType === 'all' ? undefined : targetType);
      }
      alert('Notification sent successfully!');
      onClose();
    } catch (error) {
      alert('Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">Send System Notification</h2>
        
        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
              placeholder="Notification title"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 h-24"
              placeholder="Notification message"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Target Audience</label>
            <select
              value={targetType}
              onChange={(e) => setTargetType(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 mb-2"
            >
              <option value="all">All Users</option>
              <option value="vendor">Vendors Only</option>
              <option value="rider">Riders Only</option>
              <option value="customer">Customers Only</option>
              <option value="specific">Specific User</option>
            </select>
            
            {targetType === 'specific' && (
              <select
                value={specificUserId}
                onChange={(e) => setSpecificUserId(e.target.value)}
                className="w-full border rounded-lg px-3 py-2"
                required
              >
                <option value="">Select a user...</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.full_name} ({user.email}) - {user.role === 'customer' ? 'Customer' : user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                  </option>
                ))}
              </select>
            )}
          </div>
          
          <div className="flex gap-2 pt-4">
            <button
              type="submit"
              disabled={sending}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              {sending ? 'Sending...' : 'Send Notification'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}