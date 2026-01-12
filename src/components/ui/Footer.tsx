import React from 'react';
import { MapPin, Phone, Mail, MessageCircle } from 'lucide-react';
interface FooterProps {
  onNavigate: (page: string) => void;
}
export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Company Info */}
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <img 
                src="/logo.jpeg" 
                alt="YD Shop Logo" 
                className="w-10 h-10 rounded-lg object-cover"
              />
              <h3 className="text-xl font-bold">YD Shop</h3>
            </div>
            <p className="text-gray-300 text-sm leading-relaxed">
              Multi-vendor e-commerce platform for Rwanda.
            </p>
            <p className="text-gray-300 text-sm leading-relaxed mt-2">
              Connecting people across Rwanda with affordable products and reliable delivery services. Shop electronics, fashion, groceries, and more from trusted local vendors.
            </p>
          </div>
          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <button 
                  onClick={() => onNavigate('home')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Shop All
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('become-vendor')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Sell on YD Shop
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('become-rider')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Become a Rider
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('home')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Today's Deals
                </button>
              </li>
            </ul>
          </div>
          {/* Customer Service */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Customer Service</h4>
            <ul className="space-y-2">
              <li>
                <button 
                  onClick={() => onNavigate('help')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Help Center
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('orders')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('help')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Returns & Refunds
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('help')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  Payment Methods
                </button>
              </li>
              <li>
                <button 
                  onClick={() => onNavigate('help')}
                  className="text-gray-300 hover:text-white transition text-sm block text-left"
                >
                  FAQs
                </button>
              </li>
            </ul>
          </div>
          {/* Contact Us */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Contact Us</h4>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
                <span className="text-gray-300 text-sm leading-relaxed">
                  Nyanza, Southern Province, Rwanda
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <a 
                  href="tel:+250794047261" 
                  className="text-gray-300 hover:text-white transition text-sm"
                >
                  +250 794 047 261
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <a 
                  href="mailto:info@youngdevsofficial.com" 
                  className="text-gray-300 hover:text-white transition text-sm break-all"
                >
                  info@youngdevsofficial.com
                </a>
              </div>
              <div className="flex items-center gap-3 mt-4">
                <MessageCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                <span className="text-gray-300 text-sm">
                  Available 24/7 on WhatsApp
                </span>
              </div>
            </div>
          </div>
        </div>
        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-8 pt-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-sm text-center sm:text-left">
            © {new Date().getFullYear()} YD Shop. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-4 sm:gap-6 justify-center sm:justify-end">
            <button className="text-gray-400 hover:text-white text-sm transition">
              Privacy Policy
            </button>
            <button className="text-gray-400 hover:text-white text-sm transition">
              Terms of Service
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}