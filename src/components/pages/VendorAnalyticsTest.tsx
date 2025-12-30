import React from 'react';
import { BarChart3, Package, CreditCard, TrendingUp } from 'lucide-react';

export default function VendorAnalyticsTest() {
  return (
    <div className="p-6 space-y-6">
      <div className="bg-green-100 border border-green-200 rounded-lg p-4">
        <h2 className="text-lg font-bold text-green-800 mb-2">✅ Enhanced Vendor Features Active!</h2>
        <p className="text-green-700">The new vendor features are successfully loaded and ready to use.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-green-600 text-sm font-medium">+15.5%</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">2,450,000 RWF</p>
          <p className="text-gray-500 text-sm">Total Revenue</p>
        </div>

        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-green-600 text-sm font-medium">+12%</span>
          </div>
          <p className="text-2xl font-bold text-gray-900">156</p>
          <p className="text-gray-500 text-sm">Total Orders</p>
        </div>

        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-purple-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">12</p>
          <p className="text-gray-500 text-sm">Total Products</p>
        </div>

        <div className="bg-white rounded-xl p-6 border">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
          </div>
          <p className="text-2xl font-bold text-gray-900">15,705 RWF</p>
          <p className="text-gray-500 text-sm">Average Order Value</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <h3 className="text-lg font-semibold mb-4">New Features Available:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-900">📊 Advanced Analytics</h4>
            <p className="text-sm text-blue-700 mt-1">Comprehensive sales insights and performance metrics</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg">
            <h4 className="font-medium text-green-900">🎯 Product Variants</h4>
            <p className="text-sm text-green-700 mt-1">Manage different sizes, colors, and variations</p>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg">
            <h4 className="font-medium text-purple-900">💳 Payment Settings</h4>
            <p className="text-sm text-purple-700 mt-1">Enhanced MoMo configuration and preferences</p>
          </div>
          <div className="p-4 bg-orange-50 rounded-lg">
            <h4 className="font-medium text-orange-900">🔧 Enhanced Management</h4>
            <p className="text-sm text-orange-700 mt-1">Improved product and order management tools</p>
          </div>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <h4 className="font-medium text-yellow-800 mb-2">⚠️ Database Migration Required</h4>
        <p className="text-yellow-700 text-sm">
          To use all features, run the database migration: <code className="bg-yellow-200 px-2 py-1 rounded">enhanced-vendor-features-fixed.sql</code>
        </p>
      </div>
    </div>
  );
}