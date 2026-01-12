import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { ProductService } from '../../lib/productService';
export default function ProductionHomePage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bannerSettings, setBannerSettings] = useState({
    show_banner: true,
    slides: [{
      title: 'Welcome to Young Devs Market',
      subtitle: "Rwanda's fastest-growing student marketplace",
      button_text: 'Shop Now'
    }]
  });
  // Load real data after render
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load products
        const productsResult = await ProductService.getPublicProducts();
        if (!productsResult.error) {
          setProducts(productsResult.data.filter(p => p.status === 'active'));
        }
        // Load categories
        const categoriesResult = await ProductService.getCategories();
        if (!categoriesResult.error) {
          setCategories(categoriesResult.data);
        }
        // Load banner settings
        const { data: bannerData } = await supabase
          .from('system_settings')
          .select('*')
          .eq('key', 'banner_settings')
          .single();
        if (bannerData?.value) {
          setBannerSettings({ ...bannerSettings, ...bannerData.value });
        }
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    loadData();
  }, []);
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">YD</span>
              </div>
              <span className="text-xl font-bold text-gray-900">YD Shop</span>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <a href="#" className="text-gray-600 hover:text-blue-600">All Products</a>
              <a href="#" className="text-gray-600 hover:text-blue-600">Electronics</a>
              <a href="#" className="text-gray-600 hover:text-blue-600">Fashion</a>
              <a href="#" className="text-gray-600 hover:text-blue-600">Books</a>
            </nav>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg">Sign In</button>
          </div>
        </div>
      </header>
      {/* Hero Banner */}
      {bannerSettings.show_banner && (
        <section className="bg-gradient-to-r from-blue-600 to-green-600 text-white py-16">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              {String(bannerSettings.slides[0]?.title || 'Welcome to Young Devs Market').replace(/[<>&"']/g, '').substring(0, 100)}
            </h1>
            <p className="text-xl mb-8 opacity-90">
              {String(bannerSettings.slides[0]?.subtitle || "Rwanda's fastest-growing student marketplace").replace(/[<>&"']/g, '').substring(0, 200)}
            </p>
            <button className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 transition">
              {String(bannerSettings.slides[0]?.button_text || 'Shop Now').replace(/[<>&"']/g, '').substring(0, 50)} →
            </button>
          </div>
        </section>
      )}
      {/* Features */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                🚚
              </div>
              <h3 className="font-semibold">Fast Delivery</h3>
              <p className="text-sm text-gray-500">Same-day in Nyanza & Huye</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                🔒
              </div>
              <h3 className="font-semibold">Secure Payment</h3>
              <p className="text-sm text-gray-500">MTN & Airtel Money</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                ⏰
              </div>
              <h3 className="font-semibold">24/7 Support</h3>
              <p className="text-sm text-gray-500">WhatsApp: +250794047261</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                💰
              </div>
              <h3 className="font-semibold">Best Prices</h3>
              <p className="text-sm text-gray-500">Affordable for students</p>
            </div>
          </div>
        </div>
      </section>
      {/* Categories */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-8">Categories</h2>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
            {categories.length > 0 ? (
              categories.map((cat) => (
                <div key={cat.id} className="bg-white p-4 rounded-xl text-center border hover:shadow-md transition cursor-pointer">
                  <div className="text-2xl mb-2">
                    {cat.icon === 'smartphone' && '📱'}
                    {cat.icon === 'shirt' && '👕'}
                    {cat.icon === 'shopping-basket' && '🛒'}
                    {cat.icon === 'home' && '🏠'}
                    {cat.icon === 'book-open' && '📚'}
                    {cat.icon === 'heart' && '💄'}
                    {cat.icon === 'dumbbell' && '🏋️'}
                    {cat.icon === 'wrench' && '🔧'}
                  </div>
                  <p className="text-xs font-medium">{String(cat.name || '').replace(/[<>&"']/g, '').substring(0, 50)}</p>
                </div>
              ))
            ) : (
              // Loading skeleton
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-gray-200 p-4 rounded-xl animate-pulse">
                  <div className="w-8 h-8 bg-gray-300 rounded-full mx-auto mb-2"></div>
                  <div className="h-3 bg-gray-300 rounded mx-auto w-12"></div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
      {/* Products */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-8">Featured Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {products.length > 0 ? (
              products.slice(0, 8).map((product) => (
                <div key={product.id} className="bg-white rounded-lg shadow-sm border overflow-hidden hover:shadow-md transition cursor-pointer">
                  <div className="aspect-square bg-gray-200 flex items-center justify-center">
                    {product.product_images?.[0]?.image_url ? (
                      <img 
                        src={product.product_images[0].image_url} 
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-gray-400">No Image</span>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold mb-1 truncate">{String(product.name || '').replace(/[<>&"']/g, '').substring(0, 100)}</h3>
                    <p className="text-sm text-gray-500 mb-2 line-clamp-2">{String(product.description || '').replace(/[<>&"']/g, '').substring(0, 200)}</p>
                    <p className="font-bold text-blue-600">{formatPrice(product.price)}</p>
                    {product.stock_quantity <= 5 && (
                      <p className="text-xs text-orange-500 mt-1">Only {product.stock_quantity} left!</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              // Loading skeleton
              Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="bg-white rounded-lg shadow-sm border overflow-hidden animate-pulse">
                  <div className="aspect-square bg-gray-200"></div>
                  <div className="p-4">
                    <div className="h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded mb-2 w-2/3"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
      {/* CTA Section */}
      <section className="py-16 bg-gradient-to-r from-blue-600 to-green-600 text-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Selling?</h2>
          <p className="text-xl mb-8 opacity-90">
            Join hundreds of vendors on YD Shop and reach thousands of customers across Rwanda.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 transition">
              Apply as Vendor
            </button>
            <button className="px-8 py-4 bg-transparent border-2 border-white text-white rounded-xl font-semibold hover:bg-white hover:text-blue-600 transition">
              Become a Rider
            </button>
          </div>
        </div>
      </section>
      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="mb-8">
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">YD</span>
              </div>
              <span className="text-xl font-bold">YD Shop</span>
            </div>
            <p className="text-gray-400">Rwanda's premier student marketplace</p>
          </div>
          <div className="border-t border-gray-800 pt-8">
            <p className="text-gray-400">&copy; 2024 YD Shop. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}