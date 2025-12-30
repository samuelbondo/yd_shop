import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { usePlatform } from '../../contexts/PlatformContext';
import { Search, MessageCircle, Phone, Mail, ChevronRight, ShoppingCart, Store, Truck, User, HelpCircle } from 'lucide-react';

interface HelpCenterProps {
  onNavigate: (page: string) => void;
}

export default function HelpCenter({ onNavigate }: HelpCenterProps) {
  const { user } = useAuth();
  const { settings } = usePlatform();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const helpCategories = [
    { id: 'all', label: 'All Help', icon: HelpCircle },
    { id: 'customer', label: 'Shopping Help', icon: ShoppingCart },
    { id: 'vendor', label: 'Selling Help', icon: Store },
    { id: 'rider', label: 'Delivery Help', icon: Truck },
    { id: 'account', label: 'Account Help', icon: User },
  ];

  const helpItems = [
    // Customer Help
    { category: 'customer', title: 'How to place an order?', content: '1. Browse products\n2. Add to cart\n3. Go to checkout\n4. Enter delivery details\n5. Choose payment method\n6. Confirm order' },
    { category: 'customer', title: 'Payment methods accepted?', content: 'We accept:\n• MTN Mobile Money\n• Airtel Money\n• Cash on Delivery\n\nFor mobile money, upload payment proof after transfer.' },
    { category: 'customer', title: 'How to track my order?', content: 'Track your order:\n1. Go to My Dashboard\n2. Click Orders tab\n3. View order status\n4. See delivery progress\n\nYou\'ll get SMS updates too!' },
    { category: 'customer', title: 'Delivery areas and fees?', content: 'We deliver to:\n• Nyanza - 500 RWF\n• Huye - 500 RWF\n• Kigali - 1000 RWF\n• Muhanga - 800 RWF\n\nFree delivery on orders above 50,000 RWF' },
    { category: 'customer', title: 'How to return/refund?', content: 'Returns within 7 days:\n1. Contact support\n2. Provide order number\n3. State reason\n4. Return item in original condition\n\nRefund processed in 3-5 days' },

    // Vendor Help
    { category: 'vendor', title: 'How to start selling?', content: '1. Apply as vendor\n2. Wait for approval\n3. Set up your store\n4. Add products\n5. Start receiving orders\n\nApproval takes 1-2 business days.' },
    { category: 'vendor', title: 'How to add products?', content: 'Add products:\n1. Go to Vendor Dashboard\n2. Click Products tab\n3. Click Add Product\n4. Fill product details\n5. Upload images\n6. Set price and stock\n7. Publish' },
    { category: 'vendor', title: 'Commission and payments?', content: 'Platform commission: 5%\nPayment schedule: Weekly\nMinimum payout: 10,000 RWF\n\nPayments via Mobile Money every Friday.' },
    { category: 'vendor', title: 'How to manage orders?', content: 'Manage orders:\n1. Check Orders tab daily\n2. Confirm new orders\n3. Update order status\n4. Coordinate with riders\n5. Track deliveries' },
    { category: 'vendor', title: 'Product guidelines?', content: 'Product requirements:\n• Clear, high-quality images\n• Accurate descriptions\n• Competitive pricing\n• Maintain stock levels\n• No prohibited items' },

    // Rider Help
    { category: 'rider', title: 'How to become a rider?', content: '1. Apply as rider\n2. Submit documents\n3. Wait for verification\n4. Attend brief training\n5. Start delivering\n\nRequirements: Valid ID, motorcycle/bicycle' },
    { category: 'rider', title: 'How to get deliveries?', content: 'Get deliveries:\n1. Set status to Available\n2. Wait for assignments\n3. Accept delivery requests\n4. Pick up from vendor\n5. Deliver to customer\n6. Confirm delivery' },
    { category: 'rider', title: 'Earnings and payments?', content: 'Earnings per delivery:\n• Nyanza/Huye: 300 RWF\n• Kigali: 500 RWF\n• Muhanga: 400 RWF\n\nBonus for 20+ deliveries/week\nPayments every Friday' },
    { category: 'rider', title: 'Delivery guidelines?', content: 'Delivery rules:\n• Be professional\n• Handle items carefully\n• Call customer on arrival\n• Take delivery photo\n• Get customer confirmation' },

    // Account Help
    { category: 'account', title: 'How to update profile?', content: 'Update profile:\n1. Go to your Dashboard\n2. Click Profile tab\n3. Edit information\n4. Upload profile photo\n5. Save changes\n\nKeep contact info updated!' },
    { category: 'account', title: 'Forgot password?', content: 'Reset password:\n1. Go to login page\n2. Click "Forgot Password"\n3. Enter your email\n4. Check email for reset link\n5. Create new password' },
    { category: 'account', title: 'Account security tips?', content: 'Stay secure:\n• Use strong passwords\n• Don\'t share login details\n• Log out on shared devices\n• Update contact info\n• Report suspicious activity' },
  ];

  const filteredItems = helpItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.content.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleWhatsAppContact = (topic?: string) => {
    const phoneNumber = settings.support_whatsapp.replace(/[^0-9]/g, '');
    const message = topic 
      ? encodeURIComponent(`Hello! I need help with: ${topic}`)
      : encodeURIComponent('Hello! I need help with YD Shop.');
    window.open(`https://wa.me/${phoneNumber}?text=${message}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Help Center</h1>
          <p className="text-gray-600">Find answers to common questions or contact our support team</p>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search for help..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Categories */}
        <div className="flex flex-wrap gap-2 mb-8">
          {helpCategories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition ${
                selectedCategory === category.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border'
              }`}
            >
              <category.icon className="w-4 h-4" />
              {category.label}
            </button>
          ))}
        </div>

        {/* Quick Contact */}
        <div className="bg-gradient-to-r from-blue-600 to-green-600 rounded-xl p-6 mb-8 text-white">
          <h2 className="text-xl font-bold mb-2">Need Immediate Help?</h2>
          <p className="mb-4 opacity-90">Contact our support team for fast assistance</p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => handleWhatsAppContact()}
              className="flex items-center gap-2 px-4 py-2 bg-green-500 hover:bg-green-600 rounded-lg transition"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Chat
            </button>
            <a
              href={`tel:${settings.support_phone}`}
              className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition"
            >
              <Phone className="w-4 h-4" />
              Call Us
            </a>
            <a
              href={`mailto:${settings.support_email}`}
              className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition"
            >
              <Mail className="w-4 h-4" />
              Email
            </a>
          </div>
        </div>

        {/* Help Items */}
        <div className="space-y-4">
          {filteredItems.map((item, index) => (
            <div key={index} className="bg-white rounded-lg border p-6">
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900">{item.title}</h3>
                <button
                  onClick={() => handleWhatsAppContact(item.title)}
                  className="text-green-600 hover:text-green-700 text-sm flex items-center gap-1"
                >
                  <MessageCircle className="w-4 h-4" />
                  Ask on WhatsApp
                </button>
              </div>
              <div className="text-gray-600 whitespace-pre-line leading-relaxed">
                {item.content}
              </div>
            </div>
          ))}
        </div>

        {filteredItems.length === 0 && (
          <div className="text-center py-12">
            <HelpCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No help articles found</h3>
            <p className="text-gray-500 mb-4">Try adjusting your search or contact support directly</p>
            <button
              onClick={() => handleWhatsAppContact('No help articles found for: ' + searchQuery)}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
            >
              Contact Support
            </button>
          </div>
        )}

        {/* Back Button */}
        <div className="mt-8 text-center">
          <button
            onClick={() => onNavigate('home')}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}