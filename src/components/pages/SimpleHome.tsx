import React from 'react';

interface SimpleHomeProps {
  onViewProduct: (product: any) => void;
  onNavigate: (page: string) => void;
}

export default function SimpleHome({ onViewProduct, onNavigate }: SimpleHomeProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-green-600 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl md:text-6xl font-bold mb-6">
            Young Devs Market
          </h1>
          <p className="text-xl mb-8 opacity-90">
            Rwanda's #1 Student Marketplace
          </p>
          <button 
            onClick={() => onNavigate('auth')}
            className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 transition"
          >
            Get Started
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-12">Why Choose Us?</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🚚</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Fast Delivery</h3>
              <p className="text-gray-600">Same-day delivery in Nyanza & Huye</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">💰</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Best Prices</h3>
              <p className="text-gray-600">Affordable prices for students</p>
            </div>
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl">🛡️</span>
              </div>
              <h3 className="text-xl font-semibold mb-2">Secure Payment</h3>
              <p className="text-gray-600">MTN MoMo & Airtel Money</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-blue-600 text-white">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start?</h2>
          <p className="text-xl mb-8 opacity-90">Join our marketplace today</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={() => onNavigate('become-vendor')}
              className="px-8 py-4 bg-white text-blue-600 rounded-xl font-semibold hover:bg-yellow-300 transition"
            >
              Become a Vendor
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
    </div>
  );
}