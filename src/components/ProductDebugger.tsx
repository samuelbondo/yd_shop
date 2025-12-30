import React, { useState } from 'react';
import { ProductService } from '../lib/productService';
import { useAuth } from '../contexts/AuthContext';

export default function ProductDebugger() {
  const { user } = useAuth();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testProductService = async () => {
    if (!user) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log('Testing ProductService.getAllProducts with:', { userId: user.id, userRole: user.role });
      
      const { data, error } = await ProductService.getAllProducts(user.id, user.role);
      
      console.log('ProductService result:', { data, error });
      
      if (error) {
        setError(error.message || 'Unknown error');
      } else {
        setProducts(data || []);
      }
    } catch (err) {
      console.error('Error testing ProductService:', err);
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const testDirectQuery = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { supabase } = await import('../lib/supabase');
      
      console.log('Testing direct query...');
      
      const { data, error } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          product_images(id, image_url, alt_text, brand, color, type, is_primary, sort_order, webp_url, thumbnail_url)
        `)
        .order('created_at', { ascending: false });
      
      console.log('Direct query result:', { data, error });
      
      if (error) {
        setError(error.message);
      } else {
        setProducts(data || []);
      }
    } catch (err) {
      console.error('Error with direct query:', err);
      setError(err.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.role !== 'admin') {
    return <div>Admin access required</div>;
  }

  return (
    <div className="p-6 bg-white rounded-lg border">
      <h2 className="text-xl font-bold mb-4">Product Service Debugger</h2>
      
      <div className="flex gap-4 mb-6">
        <button
          onClick={testProductService}
          disabled={loading}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
        >
          Test ProductService
        </button>
        
        <button
          onClick={testDirectQuery}
          disabled={loading}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
        >
          Test Direct Query
        </button>
      </div>
      
      {loading && <div>Loading...</div>}
      
      {error && (
        <div className="p-4 bg-red-100 border border-red-400 text-red-700 rounded mb-4">
          Error: {error}
        </div>
      )}
      
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Results ({products.length} products):</h3>
        
        {products.map((product, index) => (
          <div key={product.id || index} className="p-4 border rounded">
            <div className="flex gap-4">
              <div className="w-16 h-16 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                {product.product_images && product.product_images.length > 0 ? (
                  <img
                    src={product.product_images[0].image_url}
                    alt={product.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = '/placeholder.svg';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">
                    No Image
                  </div>
                )}
              </div>
              
              <div className="flex-1">
                <h4 className="font-semibold">{product.name}</h4>
                <p className="text-sm text-gray-600">{product.description}</p>
                <div className="text-sm text-gray-500 mt-2">
                  <div>Price: {product.price} RWF</div>
                  <div>Stock: {product.stock_quantity}</div>
                  <div>Status: {product.status}</div>
                  <div>Images: {product.product_images?.length || 0}</div>
                  <div>Vendor: {product.vendor_id ? 'Yes' : 'Platform'}</div>
                  <div>Approved: {product.is_approved ? 'Yes' : 'No'}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
        
        {products.length === 0 && !loading && (
          <div className="text-gray-500 text-center py-8">
            No products found. Click a test button above to fetch products.
          </div>
        )}
      </div>
    </div>
  );
}