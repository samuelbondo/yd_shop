import React from 'react';

export default function MinimalHomePage() {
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
      <section className="bg-gradient-to-r from-blue-600 to-green-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Welcome to Young Devs Market</h1>
          <p className="text-xl mb-8 opacity-90">Rwanda's fastest-growing student marketplace</p>
          <button className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 transition">
            Shop Now →
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                🚚
              </div>
              <h3 className="font-semibold">Fast Delivery</h3>
              <p className="text-sm text-gray-500">Same-day delivery</p>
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
              <p className="text-sm text-gray-500">Always here to help</p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl mx-auto mb-3 flex items-center justify-center">
                💰
              </div>
              <h3 className="font-semibold">Best Prices</h3>
              <p className="text-sm text-gray-500">Student-friendly</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-8">Categories</h2>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
            {['📱 Electronics', '👕 Fashion', '📚 Books', '🏠 Home', '💄 Beauty', '🏋️ Sports', '🔧 Tools', '🎮 Games'].map((cat, i) => (
              <div key={i} className="bg-white p-4 rounded-xl text-center border hover:shadow-md transition cursor-pointer">
                <div className="text-2xl mb-2">{cat.split(' ')[0]}</div>
                <p className="text-xs font-medium">{cat.split(' ')[1]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl font-bold mb-8">Featured Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[1,2,3,4,5,6,7,8].map(i => (
              <div key={i} className="bg-white rounded-lg shadow-sm border overflow-hidden hover:shadow-md transition">
                <div className="aspect-square bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-400">Product {i}</span>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold mb-1">Sample Product {i}</h3>
                  <p className="text-sm text-gray-500 mb-2">Great quality product</p>
                  <p className="font-bold text-blue-600">{(Math.random() * 50000 + 10000).toFixed(0)} RWF</p>
                </div>
              </div>
            ))}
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