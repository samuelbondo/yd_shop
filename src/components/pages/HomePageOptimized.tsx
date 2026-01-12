import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Product } from '../../types';
import { ProductService } from '../../lib/productService';
import { supabase } from '../../lib/supabase';
import { usePlatform } from '../../contexts/PlatformContext';
import { usePlatformSettings } from '../../contexts/PlatformSettingsContext';
import ProductCard from '../ui/ProductCard';
import { Search, Filter, ArrowRight, Star, Truck, Shield, Clock, CreditCard } from 'lucide-react';
interface HomePageOptimizedProps {
  onViewProduct: (product: Product) => void;
  onNavigate: (page: string) => void;
}
export default function HomePageOptimized({ onViewProduct, onNavigate }: HomePageOptimizedProps) {
  const { settings } = usePlatform();
  const { bannerSettings } = usePlatformSettings();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000000]);
  const [sortBy, setSortBy] = useState('featured');
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  // Optimized data fetching with minimal re-renders
  const fetchInitialData = useCallback(async () => {
    try {
      setLoading(true);
      // Use optimized RPC function if available
      try {
        const { data: fastProducts, error: rpcError } = await supabase.rpc('get_public_products_fast');
        if (!rpcError && fastProducts) {
          setProducts(fastProducts);
        } else {
          throw new Error('RPC not available, using fallback');
        }
      } catch {
        // Fallback to regular service
        const productsResult = await ProductService.getPublicProducts();
        if (!productsResult.error) {
          setProducts(productsResult.data.filter(p => p.status === 'active'));
        }
      }
      // Fetch categories
      const categoriesResult = await ProductService.getCategories();
      if (!categoriesResult.error) {
        setCategories(categoriesResult.data);
      }
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setLoading(false);
    }
  }, []);
  // Load testimonials in background
  const loadTestimonials = useCallback(async () => {
    try {
      const { data: reviewsData } = await supabase.rpc('get_admin_reviews');
      if (reviewsData?.length > 0) {
        const testimonials = reviewsData
          .filter(r => r.is_approved && r.rating >= 4 && r.comment)
          .slice(0, 3)
          .map(review => ({
            id: review.id,
            customer_name: review.customer_name || 'Verified Customer',
            customer_location: 'Rwanda',
            testimonial_text: review.comment,
            rating: review.rating
          }));
        setTestimonials(testimonials);
      }
    } catch (error) {
      console.error('Error loading testimonials:', error);
    }
  }, []);
  useEffect(() => {
    fetchInitialData();
    // Load testimonials after 500ms delay
    setTimeout(loadTestimonials, 500);
  }, [fetchInitialData, loadTestimonials]);
  // Memoized filtered products
  const filteredProducts = useMemo(() => {
    let result = [...products];
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(query) ||
        p.description?.toLowerCase().includes(query) ||
        p.category?.name?.toLowerCase().includes(query)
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
        result.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case 'newest':
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
      default:
        result.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0));
    }
    return result;
  }, [products, searchQuery, selectedCategory, priceRange, sortBy]);
  const featuredProducts = useMemo(() => 
    products.filter(p => p.is_featured).slice(0, 6), 
    [products]
  );
  // Auto-advance slides
  useEffect(() => {
    if (!bannerSettings.auto_play || !bannerSettings.show_banner || bannerSettings.slides?.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % bannerSettings.slides.length);
    }, bannerSettings.slide_duration);
    return () => clearInterval(interval);
  }, [bannerSettings]);
  const formatPrice = useCallback((price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  }, []);
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="animate-pulse">
          <div className="h-[200px] xs:h-[250px] sm:h-[300px] md:h-[400px] bg-gradient-to-r from-blue-200 to-green-200"></div>
          <div className="py-12 bg-white">
            <div className="max-w-7xl mx-auto px-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {[1,2,3,4].map(i => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gray-200 rounded-xl"></div>
                    <div className="flex-1">
                      <div className="h-4 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  const activeSlide = bannerSettings.slides?.[currentSlide] || bannerSettings.slides?.[0];
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Banner */}
      {bannerSettings.show_banner && bannerSettings.slides?.length > 0 && (
        <section className="relative overflow-hidden">
          <div className="relative w-full h-[200px] xs:h-[250px] sm:h-[300px] md:h-[400px]">
            <div className="absolute inset-0 bg-cover bg-center bg-no-repeat"
                 style={{
                   backgroundImage: activeSlide?.background_image 
                     ? `url(${activeSlide.background_image})` 
                     : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 50%, #059669 100%)',
                 }}>
              <div className="absolute inset-0 bg-black/40"></div>
            </div>
            <div className="relative h-full flex items-center justify-center z-10 px-4">
              <div className="text-center max-w-2xl mx-auto">
                <h1 className="text-2xl md:text-4xl font-bold mb-4 text-white leading-tight">
                  {String(activeSlide?.title || 'Welcome to Young Devs Market').replace(/[<>&"']/g, '').substring(0, 100)}
                </h1>
                <p className="text-base md:text-lg mb-6 text-white/90">
                  {String(activeSlide?.subtitle || 'Rwanda\'s fastest-growing student marketplace').replace(/[<>&"']/g, '').substring(0, 200)}
                </p>
                <button 
                  onClick={() => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 hover:text-blue-700 transition-all shadow-lg"
                >
                  {String(activeSlide?.button_text || 'Shop Now').replace(/[<>&"']/g, '').substring(0, 50)}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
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
      {/* Categories */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Categories</h2>
          <div className="grid grid-cols-4 lg:grid-cols-8 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                className={`p-4 rounded-xl text-center transition-all ${
                  selectedCategory === cat.id 
                    ? 'bg-blue-600 text-white shadow-lg' 
                    : 'bg-white text-gray-700 hover:bg-blue-50 border'
                }`}
              >
                <div className={`w-12 h-12 mx-auto mb-2 rounded-full flex items-center justify-center ${
                  selectedCategory === cat.id ? 'bg-white/20' : 'bg-blue-100'
                }`}>
                  <span className="text-2xl">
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
                <p className="text-sm font-medium">{cat.name}</p>
              </button>
            ))}
          </div>
        </div>
      </section>
      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="py-12 bg-gradient-to-r from-orange-50 to-yellow-50">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between mb-8">
              <div>
                <span className="text-orange-600 font-semibold text-sm uppercase tracking-wider">Hot Deals</span>
                <h2 className="text-2xl font-bold text-gray-900 mt-1">Featured</h2>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  onViewDetails={onViewProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}
      {/* All Products */}
      <section id="products" className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col gap-4 mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">All Products</h2>
                <p className="text-gray-500">{filteredProducts.length} products</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 pr-4 py-2.5 border rounded-lg w-full focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2.5 border rounded-lg flex items-center gap-2 hover:bg-gray-50"
              >
                <Filter className="w-5 h-5" />
                Filter
              </button>
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-2.5 border rounded-lg bg-white focus:ring-2 focus:ring-blue-500"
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
                        <span className="text-sm text-gray-600">{cat.name}</span>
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
            {/* Products Grid */}
            <div className="flex-1">
              {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard 
                      key={product.id} 
                      product={product} 
                      onViewDetails={onViewProduct}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
                  <p className="text-gray-500 mb-4">Try adjusting your search or filters</p>
                  <button 
                    onClick={() => {
                      setSelectedCategory(null);
                      setPriceRange([0, 2000000]);
                      setSearchQuery('');
                    }}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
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
      {testimonials.length > 0 && (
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
                  <p className="text-gray-600 mb-4">"{review.testimonial_text}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">{review.customer_name[0]}</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{review.customer_name}</p>
                      <p className="text-sm text-gray-500">{review.customer_location}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}