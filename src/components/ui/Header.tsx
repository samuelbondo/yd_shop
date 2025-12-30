import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { usePlatform } from '../../contexts/PlatformContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import { notificationService } from '../../lib/notifications';
import { supabase } from '../../lib/supabase';
import { ShoppingCart, User, Menu, X, Search, Bell, MapPin, ChevronDown } from 'lucide-react';

interface HeaderProps {
  onNavigate: (page: string) => void;
  currentPage: string;
}

export default function Header({ onNavigate, currentPage }: HeaderProps) {
  const { user, logout } = useAuth();
  const { getItemCount } = useCart();
  const { settings } = usePlatform();
  const { settings: platformSettings } = usePlatformSettings();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.user-menu-container')) {
        setUserMenuOpen(false);
      }
    };

    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [userMenuOpen]);

  // Close mobile menu when scrolling
  useEffect(() => {
    const handleScroll = () => {
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };

    if (mobileMenuOpen) {
      window.addEventListener('scroll', handleScroll);
    }

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (user?.id) {
      fetchNotifications();
      notificationService.subscribeToNotifications(user.id, (notification) => {
        setNotifications(prev => [notification.new, ...prev.slice(0, 9)]);
        setUnreadCount(prev => prev + 1);
      });
    }
    return () => {
      if (user?.id) {
        notificationService.unsubscribeFromNotifications(user.id);
      }
    };
  }, [user]);

  const fetchNotifications = async () => {
    if (!user?.id) return;
    const count = await notificationService.getUnreadCount(user.id);
    setUnreadCount(count);
  };

  const cartCount = getItemCount();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onNavigate('home');
      // Trigger search on homepage
      setTimeout(() => {
        const event = new CustomEvent('headerSearch', { detail: { query: searchQuery.trim() } });
        window.dispatchEvent(event);
      }, 100);
    }
  };

  const getDashboardLink = () => {
    if (!user) return null;
    switch (user.role) {
      case 'vendor': return { label: 'Vendor Dashboard', page: 'vendor-dashboard' };
      case 'rider': return { label: 'Rider Dashboard', page: 'rider-dashboard' };
      case 'admin': return { label: 'Admin Dashboard', page: 'admin-dashboard' };
      case 'customer': return { label: 'My Dashboard', page: 'customer-dashboard' };
      default: return null;
    }
  };

  const dashboardLink = getDashboardLink();

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      {/* Top bar */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm py-2">
        <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              <span>Delivering to Nyanza, Huye, Kigali</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm">
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('help'); }} className="hover:text-blue-200 transition">Help</a>
            <span className="hidden xs:inline">|</span>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('become-vendor'); }} className="hover:text-blue-200 transition">Sell</a>
            <span className="hidden xs:inline">|</span>
            <a href="#" onClick={(e) => { e.preventDefault(); onNavigate('become-rider'); }} className="hover:text-blue-200 transition">Rider</a>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-2 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo */}
          <button 
            onClick={() => onNavigate('home')}
            className="flex items-center gap-1 sm:gap-2 flex-shrink-0"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg overflow-hidden flex items-center justify-center">
              <img 
                src="/logo.jpeg" 
                alt="Young Devs Market Logo" 
                className="w-full h-full object-cover"
              />
            </div>
            <div className="hidden xs:block sm:block">
              <h1 className="text-sm sm:text-xl font-bold text-gray-900">YD Shop</h1>
              <p className="text-xs text-gray-500 -mt-1 hidden sm:block">Rwanda's Student Marketplace</p>
            </div>
          </button>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-xl hidden md:block">
            <div className="relative">
              <input
                type="text"
                placeholder="Search products, vendors..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-4 pr-12 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button 
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Right side */}
          <div className="flex items-center gap-1 sm:gap-3">
            {/* Notifications */}
            {user && (
              <button 
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-1.5 sm:p-2 text-gray-600 hover:text-blue-600 transition"
              >
                <Bell className="w-5 h-5 sm:w-6 sm:h-6" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* Cart */}
            <button 
              onClick={() => onNavigate('cart')}
              className="relative p-1.5 sm:p-2 text-gray-600 hover:text-blue-600 transition"
            >
              <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-orange-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                  {cartCount > 9 ? '9+' : cartCount}
                </span>
              )}
            </button>

            {/* User menu */}
            {user ? (
              <div className="relative user-menu-container">
                <button 
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-2 text-gray-600 hover:text-blue-600 transition"
                >
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                    {user.avatar_url ? (
                      <img 
                        src={user.avatar_url} 
                        alt={user.full_name} 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-blue-600" />
                    )}
                  </div>
                  <span className="hidden lg:block text-sm font-medium">{user.full_name.split(' ')[0]}</span>
                  <ChevronDown className="w-4 h-4 hidden lg:block" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border py-2 z-50">
                    <div className="px-4 py-2 border-b">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                          {user.avatar_url ? (
                            <img 
                              src={user.avatar_url} 
                              alt={user.full_name} 
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <User className="w-6 h-6 text-blue-600" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{user.full_name}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                          <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full capitalize">
                            {user.role}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => { onNavigate('orders'); setUserMenuOpen(false); }}
                      className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50"
                    >
                      My Orders
                    </button>
                    {dashboardLink && (
                      <button 
                        onClick={() => { onNavigate(dashboardLink.page); setUserMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50"
                      >
                        {dashboardLink.label}
                      </button>
                    )}
                    <hr className="my-2" />
                    <button 
                      onClick={() => { 
                        setUserMenuOpen(false);
                        logout();
                        onNavigate('home');
                      }}
                      className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button 
                onClick={() => onNavigate('auth')}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
              >
                Sign In
              </button>
            )}

            {/* Mobile menu button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-gray-600 md:hidden"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        <form onSubmit={handleSearch} className="mt-2 sm:mt-4 md:hidden">
          <div className="relative">
            <input
              type="text"
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-4 pr-12 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-base"
              style={{ fontSize: '16px' }} // Prevents zoom on iOS
            />
            <button 
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white rounded-md"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Category navigation */}
      <nav className="border-t bg-gray-50 hidden md:block">
        <div className="max-w-7xl mx-auto px-4">
          <ul className="flex items-center gap-6 py-3 text-sm">
            <li>
              <button 
                onClick={() => onNavigate('home')}
                className={`font-medium transition ${currentPage === 'home' ? 'text-blue-600' : 'text-gray-700 hover:text-blue-600'}`}
              >
                All Products
              </button>
            </li>
            <li>
              <button 
                onClick={() => {
                  onNavigate('home');
                  // Trigger category filter on homepage
                  setTimeout(() => {
                    const event = new CustomEvent('categoryFilter', { detail: { categoryName: 'Electronics' } });
                    window.dispatchEvent(event);
                  }, 100);
                }}
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Electronics
              </button>
            </li>
            <li>
              <button 
                onClick={() => {
                  onNavigate('home');
                  setTimeout(() => {
                    const event = new CustomEvent('categoryFilter', { detail: { categoryName: 'Fashion' } });
                    window.dispatchEvent(event);
                  }, 100);
                }}
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Fashion
              </button>
            </li>
            <li>
              <button 
                onClick={() => {
                  onNavigate('home');
                  setTimeout(() => {
                    const event = new CustomEvent('categoryFilter', { detail: { categoryName: 'Food & Groceries' } });
                    window.dispatchEvent(event);
                  }, 100);
                }}
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Food & Groceries
              </button>
            </li>
            <li>
              <button 
                onClick={() => {
                  onNavigate('home');
                  setTimeout(() => {
                    const event = new CustomEvent('categoryFilter', { detail: { categoryName: 'Home & Living' } });
                    window.dispatchEvent(event);
                  }, 100);
                }}
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Home & Living
              </button>
            </li>
            <li>
              <button 
                onClick={() => {
                  onNavigate('home');
                  setTimeout(() => {
                    const event = new CustomEvent('categoryFilter', { detail: { categoryName: 'Books & Stationery' } });
                    window.dispatchEvent(event);
                  }, 100);
                }}
                className="text-gray-700 hover:text-blue-600 transition"
              >
                Books
              </button>
            </li>
            <li>
              <button 
                onClick={() => onNavigate('home')}
                className="text-orange-600 font-medium hover:text-orange-700 transition"
              >
                Deals
              </button>
            </li>
          </ul>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-white">
          <div className="px-4 py-4 space-y-3">
            <button 
              onClick={() => { onNavigate('home'); setMobileMenuOpen(false); }}
              className="block w-full text-left py-2 text-gray-700"
            >
              All Products
            </button>
            <button 
              onClick={() => { onNavigate('help'); setMobileMenuOpen(false); }}
              className="block w-full text-left py-2 text-gray-700"
            >
              Help
            </button>
              <button 
                onClick={() => { onNavigate('become-vendor'); setMobileMenuOpen(false); }}
                className="block w-full text-left py-2 text-gray-700"
              >
                Sell on YDS
              </button>
            <button 
              onClick={() => { onNavigate('become-rider'); setMobileMenuOpen(false); }}
              className="block w-full text-left py-2 text-gray-700"
            >
              Become a Rider
            </button>
            {user && dashboardLink && (
              <button 
                onClick={() => { onNavigate(dashboardLink.page); setMobileMenuOpen(false); }}
                className="block w-full text-left py-2 text-blue-600 font-medium"
              >
                {dashboardLink.label}
              </button>
            )}
          </div>
        </div>
      )}
      
      {/* Notifications Panel */}
      {showNotifications && (
        <NotificationPanel 
          notifications={notifications}
          onClose={() => setShowNotifications(false)}
          onMarkAllRead={() => {
            if (user?.id) {
              notificationService.markAllAsRead(user.id);
              setUnreadCount(0);
            }
          }}
        />
      )}
    </header>
  );
}

function NotificationPanel({ notifications, onClose, onMarkAllRead }: any) {
  const markAsRead = async (notificationId: string) => {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Notifications</h2>
          <div className="flex gap-2">
            <button
              onClick={onMarkAllRead}
              className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              Mark All Read
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>
        
        {notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notification: any) => (
              <div 
                key={notification.id} 
                className={`p-3 rounded-lg border cursor-pointer ${
                  notification.is_read ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'
                }`}
                onClick={() => markAsRead(notification.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{notification.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(notification.created_at).toLocaleString()}
                    </p>
                  </div>
                  {!notification.is_read && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        markAsRead(notification.id);
                      }}
                      className="text-blue-600 text-sm hover:text-blue-700 ml-2"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No notifications</p>
        )}
      </div>
    </div>
  );
}
