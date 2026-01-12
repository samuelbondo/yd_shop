import React, { useState, useMemo, useEffect } from 'react';
import { Product } from '../../types';
import { ProductService } from '../../lib/productService';
import { supabase } from '../../lib/supabase';
import { DisplaySanitizer } from '../../lib/displaySanitizer';
import { usePlatform } from '../../contexts/PlatformContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import ProductCard from '../ui/ProductCard';
import { Search, Filter, ChevronRight, Truck, Shield, Clock, CreditCard, ArrowRight, Star, X } from 'lucide-react';

interface HomePageProps {
  onViewProduct: (product: Product) => void;
  onNavigate: (page: string) => void;
}

export default function HomePage({ onViewProduct, onNavigate }: HomePageProps) {
  const platform = usePlatform();
  const { bannerSettings, refreshSettings } = usePlatformSettings();
  const { error: authError, clearError } = useAuth();

  // ❌ TEMPORARILY DISABLED - causing infinite loop
  // Force refresh banner settings on mount
  // useEffect(() => {
  //   refreshSettings();
  // }, [refreshSettings]);

  // Show auth error toast on homepage
  const [showAuthError, setShowAuthError] = useState(false);
  // Show auth success messages on homepage
  const [showAuthSuccess, setShowAuthSuccess] = useState(false);
  const [authSuccessMessage, setAuthSuccessMessage] = useState('');

  useEffect(() => {
    if (authError) {
      setShowAuthError(true);
      const timer = setTimeout(() => {
        setShowAuthError(false);
        clearError();
      }, 5000); // Show for 5 seconds
      return () => clearTimeout(timer);
    }
  }, [authError, clearError]);

  // Check for signup success messages on homepage load
  useEffect(() => {
    const signupSuccess = sessionStorage.getItem('signupSuccess');
    const signupMessage = sessionStorage.getItem('signupMessage');

    if (signupSuccess && signupMessage) {
      console.log('🎉 Showing signup success message on homepage:', signupMessage);
      setAuthSuccessMessage(signupMessage);
      setShowAuthSuccess(true);

      // Clear the flags
      sessionStorage.removeItem('signupSuccess');
      sessionStorage.removeItem('signupMessage');

      // Auto-hide after 5 seconds
      const timer = setTimeout(() => {
        setShowAuthSuccess(false);
        setAuthSuccessMessage('');
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, []);

  // Safe defaults - never block rendering
  const settings = platform?.settings ?? {
    platform_name: 'YD Shop',
    mtn_name: 'MTN',
    airtel_name: 'Airtel',
    support_whatsapp: '+250794047261',
  };

  // Use banner settings from context with safe defaults
  const bannerSettingsWithDefaults = bannerSettings || {
    show_banner: true,
    slides: [{
      id: '1',
      title: `Welcome to ${settings.platform_name}`,
      subtitle: "Rwanda's fastest-growing student marketplace",
      button_text: 'Shop Now',
      background_image: '',
      text_color: '#FFFFFF'
    }],
    auto_play: true,
    slide_duration: 5000
  };

  // Force banner to always show
  bannerSettingsWithDefaults.show_banner = true;

  console.log('🎨 HomePage banner settings:', JSON.stringify(bannerSettingsWithDefaults, null, 2));
  
  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000000]);
  const [sortBy, setSortBy] = useState('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false); // Start with false - no blocking
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  
  // Separate loading states - never block UI
  const [productsLoading, setProductsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);
  
  // Fetch data after render - NEVER BLOCK UI
  useEffect(() => {
    // PRODUCTS + CATEGORIES
    (async () => {
      try {
        const [productsResult, categoriesResult] = await Promise.all([
          ProductService.getPublicProducts(),
          ProductService.getCategories()
        ]);
        if (!productsResult.error) {
          setProducts(productsResult.data.filter(p => p.status === 'active'));
        }
        if (!categoriesResult.error) {
          setCategories(categoriesResult.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setProductsLoading(false);
        setCategoriesLoading(false);
      }
    })();
    
    // TESTIMONIALS (independent)
    (async () => {
      try {
        const { data } = await supabase.rpc('get_admin_reviews');
        if (data?.length > 0) {
          const testimonials = data
            .filter(r => r.is_approved && r.rating >= 4 && r.comment)
            .slice(0, 3)
            .map(review => ({
              id: review.id,
              customer_name: review.customer_name || 'Verified Customer',
              customer_location: 'Rwanda',
              customer_avatar_url: null,
              testimonial_text: review.comment,
              rating: review.rating
            }));
          setTestimonials(testimonials);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setTestimonialsLoading(false);
      }
    })();
  }, []);
  
  // Event listeners
  useEffect(() => {
    const handleCategoryFilter = (event: any) => {
      const categoryName = event.detail.categoryName;
      const category = categories.find(cat => cat.name === categoryName);
      if (category) {
        setSelectedCategory(category.id);
        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
      }
    };
    
    const handleHeaderSearch = (event: any) => {
      const query = event.detail.query;
      setSearchQuery(query);
      setSelectedCategory(null);
      document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
    };
    
    window.addEventListener('categoryFilter', handleCategoryFilter);
    window.addEventListener('headerSearch', handleHeaderSearch);
    
    return () => {
      window.removeEventListener('categoryFilter', handleCategoryFilter);
      window.removeEventListener('headerSearch', handleHeaderSearch);
    };
  }, [categories]);
  
  // Auto-advance slides
  useEffect(() => {
    if (!bannerSettingsWithDefaults.auto_play || !bannerSettingsWithDefaults.show_banner || bannerSettingsWithDefaults.slides?.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % bannerSettingsWithDefaults.slides.length);
    }, bannerSettingsWithDefaults.slide_duration);

    return () => clearInterval(interval);
  }, [bannerSettingsWithDefaults.auto_play, bannerSettingsWithDefaults.slide_duration, bannerSettingsWithDefaults.slides?.length, bannerSettingsWithDefaults.show_banner]);
  
  const activeSlide = bannerSettings.slides?.[currentSlide] || bannerSettings.slides?.[0];
  
  const filteredProducts = useMemo(() => {
    let result = [...products];
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.category?.name.toLowerCase().includes(query)
      );
    }
    
    if (selectedCategory) {
      result = result.filter(p => p.category_id === selectedCategory);
    }
    
    result = result.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);
    
    switch (sortBy) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        result.sort((a, b) => b.rating - a.rating);
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      case 'featured':
      default:
        result.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
    }
    
    return result;
  }, [products, searchQuery, selectedCategory, priceRange, sortBy]);
  
  const featuredProducts = products.filter(p => p.is_featured);
  
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };
  
  // RENDER IMMEDIATELY - NO LOADING BLOCKS
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Auth Error Toast */}
      {showAuthError && authError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-full mx-4">
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-5 h-5 bg-red-100 rounded-full flex items-center justify-center">
                  <span className="text-red-600 text-sm font-bold">!</span>
                </div>
              </div>
              <div className="flex-1">
                <p className="text-red-800 text-sm font-medium mb-1">Login Failed</p>
                <p className="text-red-600 text-sm">{authError}</p>
              </div>
              <button
                onClick={() => {
                  setShowAuthError(false);
                  clearError();
                }}
                className="flex-shrink-0 text-red-400 hover:text-red-600"
              >
                <span className="sr-only">Close</span>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Success Toast */}
      {showAuthSuccess && authSuccessMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-full mx-4">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 shadow-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                  <span className="text-green-600 text-sm font-bold">✓</span>
                </div>
              </div>
              <div className="flex-1">
                <p className="text-green-800 text-sm font-medium mb-1">Success!</p>
                <p className="text-green-600 text-sm">{authSuccessMessage}</p>
              </div>
              <button
                onClick={() => {
                  setShowAuthSuccess(false);
                  setAuthSuccessMessage('');
                }}
                className="flex-shrink-0 text-green-400 hover:text-green-600"
              >
                <span className="sr-only">Close</span>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Hero Banner */}
      {bannerSettingsWithDefaults.show_banner && bannerSettingsWithDefaults.slides?.length > 0 && (
        <section className="relative overflow-hidden">
          <div className="relative w-full h-[300px] sm:h-[400px] md:h-[450px] lg:h-[500px]">
            {bannerSettingsWithDefaults.slides.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  index === currentSlide ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {slide.background_image ? (
                  <div 
                    className="hero absolute inset-0 bg-cover bg-center bg-no-repeat"
                    style={{ backgroundImage: `url(${slide.background_image})` }}
                  >
                    <div className="absolute inset-0 bg-black/40"></div>
                  </div>
                ) : (
                  <div className="hero absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-green-600">
                    <div className="absolute inset-0 bg-black/20"></div>
                  </div>
                )}
                <div className="relative h-full flex items-center justify-center z-10 px-4 sm:px-6 lg:px-8">
                  <div className="text-center max-w-sm sm:max-w-lg lg:max-w-3xl mx-auto">
                    <h1 
                      className="hero text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6 leading-tight"
                    >
                      {DisplaySanitizer.text(slide.title) || 'Welcome to Young Devs Market'}
                    </h1>
                    <p 
                      className="text-base sm:text-lg md:text-xl mb-6 sm:mb-8 leading-relaxed px-2"
                      style={{ color: slide.text_color || '#ffffff', opacity: 0.9 }}
                    >
                      {DisplaySanitizer.text(slide.subtitle) || "Rwanda's fastest-growing student marketplace"}
                    </p>
                    <button 
                      onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })}
                      className="shop-now-btn inline-flex items-center gap-2 px-6 sm:px-8 py-3 sm:py-4 rounded-lg sm:rounded-xl font-semibold hover:bg-yellow-300 hover:text-blue-700 transition-all text-base sm:text-lg shadow-lg"
                    >
                      {DisplaySanitizer.text(slide.button_text) || 'Shop Now'}
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {bannerSettingsWithDefaults.slides.length > 1 && (
            <div className="absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-20">
              {bannerSettingsWithDefaults.slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full transition-all duration-300 ${
                    index === currentSlide 
                      ? 'bg-white scale-125' 
                      : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}
      
      {/* Features */}
      <section className="py-12 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-6">
            {[
              { icon: Truck, title: 'Fast Delivery', desc: 'Same-day in Nyanza & Huye' },
              { icon: Shield, title: 'Secure Payment', desc: `${settings.mtn_name} & ${settings.airtel_name}` },
              { icon: Clock, title: '24/7 Support', desc: `WhatsApp: ${settings.support_whatsapp}` },
              { icon: CreditCard, title: 'Best Prices', desc: 'Affordable for students' },
            ].map((feature, i) => (
              <div key={i} className="flex items-start gap-3 md:gap-4">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <feature.icon className="feature-icon w-5 h-5 md:w-6 md:h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-gray-900 text-sm md:text-base">{feature.title}</h3>
                  <p className="text-xs md:text-sm text-gray-500 break-words">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* Categories */}
      <section className="py-6 xs:py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6">
          <div className="flex items-center justify-between mb-4 xs:mb-6 sm:mb-8">
            <h2 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900">Categories</h2>
          </div>
          <div className="flex gap-3 xs:gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 lg:grid-cols-8 sm:gap-4 sm:pb-0">
            {categoriesLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 p-3 xs:p-4 rounded-xl bg-gray-200 animate-pulse min-w-[80px] xs:min-w-[90px] sm:min-w-0">
                  <div className="w-8 h-8 xs:w-10 xs:h-10 sm:w-12 sm:h-12 mx-auto mb-1 xs:mb-2 rounded-full bg-gray-300"></div>
                  <div className="h-3 bg-gray-300 rounded mx-auto w-12"></div>
                </div>
              ))
            ) : (
              categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(selectedCategory === cat.id ? null : cat.id);
                    // Smooth scroll to products section on both mobile and desktop
                    setTimeout(() => {
                      document.getElementById('products')?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                      });
                    }, 100); // Small delay to ensure state update
                  }}
                  className={`flex-shrink-0 p-3 xs:p-4 rounded-xl text-center transition-all min-w-[80px] xs:min-w-[90px] sm:min-w-0 ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600 text-white shadow-lg'
                      : 'bg-white text-gray-700 hover:bg-blue-50 border'
                  }`}
                >
                  <div className={`w-8 h-8 xs:w-10 xs:h-10 sm:w-12 sm:h-12 mx-auto mb-1 xs:mb-2 rounded-full flex items-center justify-center ${
                    selectedCategory === cat.id ? 'bg-white/20' : 'bg-blue-100'
                  }`}>
                    <span className="text-lg xs:text-xl sm:text-2xl">
                      {cat.icon === 'smartphone' && '📱'}
                      {cat.icon === 'shirt' && '👕'}
                      {cat.icon === 'shopping-basket' && '🛒'}
                      {cat.icon === 'home' && '🏠'}
                      {cat.icon === 'book-open' && '📚'}
                      {cat.icon === 'heart' && '💄'}
                      {cat.icon === 'dumbbell' && '🏋️'}
                      {cat.icon === 'wrench' && '🔧'}
                    </span>
                  </div>
                  <p className="text-xs xs:text-sm font-medium truncate">{DisplaySanitizer.text(cat.name)}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </section>
      
      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="py-6 xs:py-8 sm:py-12 bg-gradient-to-r from-orange-50 to-yellow-50">
          <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6">
            <div className="flex items-center justify-between mb-4 xs:mb-6 sm:mb-8">
              <div>
                <span className="text-orange-600 font-semibold text-xs xs:text-sm uppercase tracking-wider">Hot Deals</span>
                <h2 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900 mt-1">Featured</h2>
              </div>
            </div>
            <div className="flex gap-3 xs:gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-6 sm:pb-0">
              {featuredProducts.slice(0, 6).map((product) => (
                <div key={product.id} className="flex-shrink-0 w-[160px] xs:w-[180px] sm:w-auto">
                  <ProductCard 
                    product={product} 
                    onViewDetails={onViewProduct}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      
      {/* All Products */}
      <section id="products" className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col gap-3 xs:gap-4 mb-4 xs:mb-6 sm:mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900">All Products</h2>
                <p className="text-gray-500 text-xs xs:text-sm">{filteredProducts.length} products</p>
              </div>
            </div>
            <div className="flex gap-2 xs:gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-2 xs:left-3 top-1/2 -translate-y-1/2 w-4 h-4 xs:w-5 xs:h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 xs:pl-10 pr-3 xs:pr-4 py-2 xs:py-2.5 border rounded-lg w-full text-sm xs:text-base focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className="px-3 xs:px-4 py-2 xs:py-2.5 border rounded-lg flex items-center gap-1 xs:gap-2 hover:bg-gray-50 text-sm xs:text-base"
              >
                <Filter className="w-4 h-4 xs:w-5 xs:h-5" />
                <span className="hidden xs:inline">Filter</span>
              </button>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 xs:px-4 py-2 xs:py-2.5 border rounded-lg bg-white text-sm xs:text-base focus:ring-2 focus:ring-blue-500"
            >
              <option value="featured">Featured First</option>
              <option value="newest">Newest First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
          <div className="flex gap-8">
            <aside className={`w-64 flex-shrink-0 ${showFilters ? 'block' : 'hidden'} md:block`}>
              <div className="bg-white rounded-xl p-6 border sticky top-24">
                <h3 className="font-semibold text-gray-900 mb-4">Filters</h3>
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Category</h4>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        checked={selectedCategory === null}
                        onChange={() => setSelectedCategory(null)}
                        className="text-blue-600"
                      />
                      <span className="text-sm text-gray-600">All Categories</span>
                    </label>
                    {categories.map((cat) => (
                      <label key={cat.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="category"
                          checked={selectedCategory === cat.id}
                          onChange={() => setSelectedCategory(cat.id)}
                          className="text-blue-600"
                        />
                        <span className="text-sm text-gray-600">{DisplaySanitizer.text(cat.name)}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Price Range</h4>
                  <div className="space-y-2">
                    {[
                      { label: 'All Prices', range: [0, 2000000] as [number, number] },
                      { label: 'Under 10,000 RWF', range: [0, 10000] as [number, number] },
                      { label: '10,000 - 50,000 RWF', range: [10000, 50000] as [number, number] },
                      { label: '50,000 - 200,000 RWF', range: [50000, 200000] as [number, number] },
                      { label: 'Over 200,000 RWF', range: [200000, 2000000] as [number, number] },
                    ].map((option, i) => (
                      <label key={i} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="price"
                          checked={priceRange[0] === option.range[0] && priceRange[1] === option.range[1]}
                          onChange={() => setPriceRange(option.range)}
                          className="text-blue-600"
                        />
                        <span className="text-sm text-gray-600">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <button 
                  onClick={() => {
                    setSelectedCategory(null);
                    setPriceRange([0, 2000000]);
                    setSearchQuery('');
                    setSortBy('featured');
                  }}
                  className="w-full py-2 text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition text-sm font-medium"
                >
                  Clear All Filters
                </button>
              </div>
            </aside>
            <div className="flex-1">
              {productsLoading ? (
                <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 xs:gap-3 sm:gap-4 lg:gap-6">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="bg-white rounded-lg border animate-pulse">
                      <div className="aspect-square bg-gray-200 rounded-t-lg"></div>
                      <div className="p-3">
                        <div className="h-4 bg-gray-200 rounded mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-2/3 mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 xs:gap-3 sm:gap-4 lg:gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard 
                      key={product.id} 
                      product={product} 
                      onViewDetails={onViewProduct}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 xs:py-16">
                  <div className="w-16 h-16 xs:w-20 xs:h-20 sm:w-24 sm:h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 xs:mb-4">
                    <Search className="w-6 h-6 xs:w-8 xs:h-8 sm:w-10 sm:h-10 text-gray-400" />
                  </div>
                  <h3 className="text-lg xs:text-xl font-semibold text-gray-900 mb-2">No products found</h3>
                  <p className="text-gray-500 mb-4 text-sm xs:text-base">Try adjusting your search or filters</p>
                  <button 
                    onClick={() => {
                      setSelectedCategory(null);
                      setPriceRange([0, 2000000]);
                      setSearchQuery('');
                    }}
                    className="px-4 xs:px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm xs:text-base"
                  >
                    Clear Filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
      
      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-blue-600 to-green-600">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Start Selling?
          </h2>
          <p className="text-white/90 text-lg mb-8 max-w-2xl mx-auto">
            Join hundreds of vendors on {settings.platform_name} and reach thousands of customers across Rwanda.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => onNavigate('become-vendor')}
              className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 transition"
            >
              Apply as Vendor
            </button>
            <button 
              onClick={() => onNavigate('become-rider')}
              className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold hover:bg-white hover:text-blue-600 transition"
            >
              Become a Rider
            </button>
          </div>
        </div>
      </section>
      
      {/* Testimonials */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">What Our Customers Say</h2>
            <p className="text-gray-500">Trusted by students and locals across Rwanda</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonialsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-6 shadow-sm border animate-pulse">
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <div key={j} className="w-5 h-5 bg-gray-200 rounded"></div>
                    ))}
                  </div>
                  <div className="space-y-2 mb-4">
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-4 bg-gray-200 rounded w-4/5"></div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-20 mb-1"></div>
                      <div className="h-3 bg-gray-200 rounded w-16"></div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              testimonials.map((review, i) => (
                <div key={review.id || i} className="bg-white rounded-xl p-6 shadow-sm border">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(review.rating || 5)].map((_, j) => (
                      <Star key={j} className="w-5 h-5 text-yellow-400 fill-current" />
                    ))}
                  </div>
                  <p className="text-gray-600 mb-4">"{DisplaySanitizer.text(review.testimonial_text)}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      {review.customer_avatar_url ? (
                        <img src={review.customer_avatar_url} alt={review.customer_name} className="w-full h-full rounded-full object-cover" />
                      ) : (
                        <span className="text-blue-600 font-semibold">{DisplaySanitizer.userName(review.customer_name)[0]}</span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{DisplaySanitizer.userName(review.customer_name)}</p>
                      <p className="text-sm text-gray-500">{DisplaySanitizer.text(review.customer_location)}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
