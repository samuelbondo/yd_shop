import React, { useState, useMemo, useEffect } from 'react';
import { Product } from '../../types';
import { ProductService } from '../../lib/productService';
import { supabase } from '../../lib/supabase';
import { DisplaySanitizer } from '../../lib/displaySanitizer';
import { usePlatform } from '../../contexts/PlatformContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import { useProductCache } from '../../contexts/ProductCacheContext';
import ProductCard from '../ui/ProductCard';
import { Search, Filter, ChevronRight, Truck, Shield, Clock, CreditCard, ArrowRight, Star } from 'lucide-react';

interface HomePageProps {
  onViewProduct: (product: Product) => void;
  onNavigate: (page: string) => void;
}

export default function HomePage({ onViewProduct, onNavigate }: HomePageProps) {
  const { settings } = usePlatform();
  const { bannerSettings } = usePlatformSettings();
  const { products, setProducts, isLoading: cacheLoading, error: cacheError } = useProductCache();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000000]);
  const [sortBy, setSortBy] = useState('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false); // Start with false - no blocking
  const [testimonials, setTestimonials] = useState<any[]>([]);

  // Timeout to prevent infinite loading - aggressive for production
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('Loading timeout reached, showing content anyway');
        setLoading(false);
      }
    }, 1000); // Reduced to 1 second

    return () => clearTimeout(timeout);
  }, [loading]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('Starting data fetch...');
        
        const [productsResult, categoriesResult] = await Promise.all([
          ProductService.getPublicProducts().catch(err => ({ data: [], error: err })),
          ProductService.getCategories().catch(err => ({ data: [], error: err }))
        ]);
        
        console.log('Products result:', productsResult);
        console.log('Categories result:', categoriesResult);
        
        // Handle products - don't double filter
        if (!productsResult.error && productsResult.data) {
          console.log('Products loaded:', productsResult.data.length);
          setProducts(productsResult.data || []);
        } else {
          console.error('Products error:', productsResult.error);
          setProducts([]);
        }
        
        // Handle categories
        if (!categoriesResult.error && categoriesResult.data) {
          console.log('Categories loaded:', categoriesResult.data.length);
          setCategories(categoriesResult.data);
        } else {
          console.error('Categories error:', categoriesResult.error);
          setCategories([]);
        }
        
        // Load testimonials safely in background
        setTimeout(async () => {
          try {
            const { data, error } = await supabase.rpc('get_admin_reviews');
            if (error) throw error;
            
            if (Array.isArray(data) && data.length > 0) {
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
            } else {
              setTestimonials([]);
            }
          } catch {
            setTestimonials([]); // Never break homepage
          }
        }, 100);
      } catch (error) {
        console.error('Error fetching data:', error);
        setProducts([]);
        setCategories([]);
      } finally {
        console.log('Data fetch completed');
        setLoading(false);
      }
    };
    
    fetchData();
    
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
  }, []); // EMPTY DEPENDENCY ARRAY - UNCONDITIONAL FETCH

  // Auto-advance slides
  useEffect(() => {
    if (!bannerSettings.auto_play || !bannerSettings.show_banner || bannerSettings.slides?.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % bannerSettings.slides.length);
    }, bannerSettings.slide_duration);
    
    return () => clearInterval(interval);
  }, [bannerSettings.auto_play, bannerSettings.slide_duration, bannerSettings.slides?.length, bannerSettings.show_banner]);

  const activeSlide = bannerSettings.slides?.[currentSlide] || bannerSettings.slides?.[0];

  const nextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % (bannerSettings.slides?.length || 1));
  };

  const prevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + (bannerSettings.slides?.length || 1)) % (bannerSettings.slides?.length || 1));
  };

  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.category?.name.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (selectedCategory) {
      result = result.filter(p => p.category_id === selectedCategory);
    }

    // Vendor filter
    if (selectedVendor) {
      if (selectedVendor === 'admin') {
        result = result.filter(p => !p.vendor_id);
      } else {
        result = result.filter(p => p.vendor_id === selectedVendor);
      }
    }

    // Price filter
    result = result.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);

    // Sort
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
  }, [products, searchQuery, selectedCategory, selectedVendor, priceRange, sortBy]);

  const featuredProducts = products.filter(p => p.is_featured);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };

  // Show loading only for first 2 seconds max, then show content
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile-Optimized Hero Banner */}
      {bannerSettings.show_banner && 
       Array.isArray(bannerSettings.slides) && 
       bannerSettings.slides.length > 0 && (
        <section className="relative overflow-hidden">
          <div className="relative w-full h-[200px] xs:h-[250px] sm:h-[300px] md:h-[400px]">
            {bannerSettings.slides.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-500 ${
                  index === currentSlide ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div 
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                  style={{
                    backgroundImage: slide.background_image 
                      ? `url(${slide.background_image})` 
                      : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 50%, #059669 100%)',
                  }}
                >
                  <div className="absolute inset-0 bg-black/40"></div>
                </div>
                
                <div className="relative h-full flex items-center justify-center z-10 px-3 xs:px-4 sm:px-6">
                  <div className="text-center max-w-sm xs:max-w-md sm:max-w-2xl mx-auto">
                    <h1 
                      className="text-lg xs:text-xl sm:text-2xl md:text-3xl font-bold mb-2 xs:mb-3 sm:mb-4 leading-tight"
                      style={{ color: slide.text_color || '#ffffff' }}
                    >
                      {DisplaySanitizer.text(slide.title) || 'Welcome to Young Devs Market'}
                    </h1>
                    <p 
                      className="text-xs xs:text-sm sm:text-base mb-3 xs:mb-4 sm:mb-6 leading-relaxed px-2"
                      style={{ color: slide.text_color || '#ffffff', opacity: 0.9 }}
                    >
                      {DisplaySanitizer.text(slide.subtitle) || "Rwanda's fastest-growing student marketplace"}
                    </p>
                    <button 
                      onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })}
                      className="inline-flex items-center gap-1 xs:gap-2 px-3 xs:px-4 sm:px-6 py-2 xs:py-2.5 sm:py-3 bg-white text-blue-600 rounded-lg xs:rounded-xl font-semibold hover:bg-yellow-300 hover:text-blue-700 transition-all text-xs xs:text-sm sm:text-base shadow-lg"
                    >
                      {DisplaySanitizer.text(slide.button_text) || 'Shop Now'}
                      <ArrowRight className="w-3 h-3 xs:w-4 xs:h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* Mobile-friendly navigation dots */}
          {bannerSettings.slides.length > 1 && (
            <div className="absolute bottom-2 xs:bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex gap-1 xs:gap-2 z-20">
              {bannerSettings.slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`w-2 h-2 xs:w-2.5 xs:h-2.5 sm:w-3 sm:h-3 rounded-full transition-all duration-300 ${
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: Truck, title: 'Fast Delivery', desc: 'Same-day in Nyanza & Huye' },
              { icon: Shield, title: 'Secure Payment', desc: `${settings.mtn_name} & ${settings.airtel_name}` },
              { icon: Clock, title: '24/7 Support', desc: `WhatsApp: ${settings.support_whatsapp}` },
              { icon: CreditCard, title: 'Best Prices', desc: 'Affordable for students' },
            ].map((feature, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <feature.icon className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{feature.title}</h3>
                  <p className="text-sm text-gray-500">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mobile-Optimized Categories */}
      <section className="py-6 xs:py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6">
          <div className="flex items-center justify-between mb-4 xs:mb-6 sm:mb-8">
            <h2 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900">Categories</h2>
          </div>
          
          {/* Horizontal scrollable categories on mobile */}
          <div className="flex gap-3 xs:gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 lg:grid-cols-8 sm:gap-4 sm:pb-0">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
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
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products - Mobile Optimized */}
      {featuredProducts.length > 0 && (
        <section className="py-6 xs:py-8 sm:py-12 bg-gradient-to-r from-orange-50 to-yellow-50">
          <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6">
            <div className="flex items-center justify-between mb-4 xs:mb-6 sm:mb-8">
              <div>
                <span className="text-orange-600 font-semibold text-xs xs:text-sm uppercase tracking-wider">Hot Deals</span>
                <h2 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900 mt-1">Featured</h2>
              </div>
            </div>
            
            {/* Horizontal scroll on mobile, grid on larger screens */}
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
          {/* Mobile-first header */}
          <div className="flex flex-col gap-3 xs:gap-4 mb-4 xs:mb-6 sm:mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-900">All Products</h2>
                <p className="text-gray-500 text-xs xs:text-sm">{filteredProducts.length} products</p>
              </div>
            </div>
            
            {/* Mobile search and filters */}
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
            
            {/* Sort dropdown */}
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
            {/* Sidebar filters */}
            <aside className={`w-64 flex-shrink-0 ${showFilters ? 'block' : 'hidden'} md:block`}>
              <div className="bg-white rounded-xl p-6 border sticky top-24">
                <h3 className="font-semibold text-gray-900 mb-4">Filters</h3>
                
                {/* Categories */}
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

                {/* Price range */}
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

                {/* Clear filters */}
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

            {/* Products Grid - Mobile Optimized */}
            <div className="flex-1">
              {filteredProducts.length > 0 ? (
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
            {testimonials.map((review, i) => (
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
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}