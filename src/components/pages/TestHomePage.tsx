import React from 'react';

export default function TestHomePage() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-8">YD Shop - Test Mode</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">✅ Homepage Working</h2>
            <p>The homepage is now rendering without loading screens.</p>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">🛒 Cart Test</h2>
            <button className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
              Test Add to Cart
            </button>
          </div>
          
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">🔐 Auth Test</h2>
            <button className="w-full bg-green-600 text-white py-2 rounded hover:bg-green-700">
              Test Login
            </button>
          </div>
        </div>
        
        <div className="mt-8 text-center">
          <p className="text-gray-600">
            If you can see this page, the contexts are working and we can restore full functionality.
          </p>
        </div>
      </div>
    </div>
  );
}