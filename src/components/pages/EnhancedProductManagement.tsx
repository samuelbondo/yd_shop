import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { ProductService } from '../../lib/productService';
import { OptimizedUploadService } from '../../lib/optimizedUploadService';
import { OptimizedImageUpload } from '../ui/OptimizedImageUpload';
import { OptimizedImage } from '../ui/OptimizedImage';
import { useAuth } from '../../contexts/AuthContext';
import { sanitize } from '../../lib/sanitize';
import { Plus, Edit, Trash2, X, Search, Eye, EyeOff, RefreshCw, DollarSign, TrendingUp, Image as ImageIcon, Zap } from 'lucide-react';
import { Product, Category } from '../../types';
interface ProductManagementProps {
  onNavigate: (page: string) => void;
}
export default function EnhancedProductManagement({ onNavigate }: ProductManagementProps) {
  const { user, isLoading: authLoading } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Array<{id: string; full_name: string; email: string}>>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMoreProducts, setHasMoreProducts] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [approvalFilter, setApprovalFilter] = useState<string>('all');
  const [useOptimizedUpload, setUseOptimizedUpload] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock_quantity: '',
    category_id: '',
    vendor_id: '',
    status: 'active' as const,
    images: [] as { 
      url: string; 
      description: string; 
      brand?: string; 
      color?: string; 
      type?: string;
      webp_url?: string;
      thumbnail_url?: string;
    }[]
  });
  // Show loading while auth is loading
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  const fetchProducts = useCallback(async (page = 0, append = false) => {
    if (!user) return;
    setLoading(true);
    try {
      // Use ProductService for all users (proven production path)
      const { data, error } = await ProductService.getAllProducts(user.id, user.role);
      
      if (error) {
        console.error('Error fetching products:', error);
        setProducts([]);
        setHasMoreProducts(false);
      } else {
        setProducts(data || []);
        setHasMoreProducts(false); // ProductService doesn't use pagination
        setCurrentPage(0);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
      setHasMoreProducts(false);
    } finally {
      setLoading(false);
    }
  }, [user]);
  const fetchCategories = useCallback(async () => {
    try {
      const { data, error } = await ProductService.getCategories();
      if (error) {
        console.error('Error fetching categories:', error);
        setCategories([]);
      } else {
        setCategories(data);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategories([]);
    }
  }, []);
  const fetchVendors = useCallback(async () => {
    if (user?.role !== 'admin') return;
    try {
      const { data, error } = await supabase.rpc('get_vendors_for_dropdown');
      
      if (error) {
        console.error('Error fetching vendors:', error);
        setVendors([]);
      } else {
        const transformedVendors = (data || []).map(vendor => ({
          id: vendor.user_id,
          vendor_profile_id: vendor.vendor_profile_id,
          full_name: vendor.full_name,
          email: vendor.email
        }));
        setVendors(transformedVendors);
      }
    } catch (error) {
      console.error('Error fetching vendors:', error);
      setVendors([]);
    }
  }, [user]);
  const refreshData = async () => {
    setRefreshing(true);
    await Promise.all([fetchProducts(0, false), fetchCategories(), fetchVendors()]);
    setRefreshing(false);
  };
  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchVendors();
  }, [fetchProducts, fetchCategories, fetchVendors]);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      let vendorId = formData.vendor_id || null;
      if (user.role !== 'admin') {
        const { data: vendorProfile } = await supabase
          .from('vendor_profiles')
          .select('id')
          .eq('user_id', user.id)
          .single();
        if (!vendorProfile) {
          alert('Vendor profile not found');
          return;
        }
        vendorId = vendorProfile.id;
      } else if (!vendorId && editingProduct) {
        vendorId = editingProduct.vendor_id;
      }
      const productData = {
        vendor_id: vendorId,
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        stock_quantity: parseInt(formData.stock_quantity),
        category_id: formData.category_id || null
      };
      // Convert optimized images to legacy format for compatibility
      const legacyImages = formData.images.map(img => ({
        url: img.webp_url || img.url, // Prefer WebP if available
        description: img.description,
        brand: img.brand,
        color: img.color,
        type: img.type
      }));
      let result;
      if (editingProduct) {
        result = await ProductService.updateProduct(editingProduct.id, productData, legacyImages);
      } else {
        result = await ProductService.createProduct(productData, legacyImages);
      }
      if (result.error) {
        throw result.error;
      }
      if (user.role === 'vendor') {
        if (!editingProduct) {
          alert('Product created successfully! It will be visible to customers once approved by admin.');
        } else {
          alert('Product updated successfully! Changes will be visible once approved by admin.');
        }
      } else {
        alert(editingProduct ? 'Product updated successfully!' : 'Product created successfully!');
      }
      // Force immediate reset
      setShowForm(false);
      setEditingProduct(null);
      setFormData({
        name: '',
        description: '',
        price: '',
        stock_quantity: '',
        category_id: '',
        vendor_id: '',
        status: 'active',
        images: []
      });
      await fetchProducts(0, false);
    } catch (error) {
      console.error('Error saving product:', error);
      // Log the full error for debugging
      if (error?.message) {
        console.error('Error details:', error.message);
      }
      if (error?.code) {
        console.error('Error code:', error.code);
      }
      alert(`Error saving product: ${error?.message || 'Unknown error'}. Please try again.`);
      // Reset form even on error
      setShowForm(false);
      setEditingProduct(null);
    }
  };
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      stock_quantity: '',
      category_id: '',
      vendor_id: '',
      status: 'active',
      images: []
    });
    setEditingProduct(null);
    setShowForm(false);
    // Force re-render
    setTimeout(() => {
      setShowForm(false);
    }, 0);
  };
  const handleEdit = (product: Product) => {
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      stock_quantity: product.stock_quantity.toString(),
      category_id: product.category_id || '',
      vendor_id: product.vendor_id || '',
      status: product.status,
      images: product.product_images?.map((img) => ({ 
        url: img.image_url, 
        description: img.alt_text || '',
        brand: img.brand || '',
        color: img.color || '',
        type: img.type || '',
        webp_url: img.webp_url,
        thumbnail_url: img.thumbnail_url
      })) || []
    });
    setEditingProduct(product);
    setShowForm(true);
  };
  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      return;
    }
    try {
      const { error } = await ProductService.deleteProduct(productId, user?.role);
      if (error) {
        throw error;
      }
      await fetchProducts(0, false);
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error deleting product:', sanitizedError);
      alert('Error deleting product. Please try again.');
    }
  };
  const toggleProductStatus = async (productId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'draft' : 'active';
    try {
      const { error } = await ProductService.updateProductStatus(productId, newStatus, user?.role);
      if (error) {
        throw error;
      }
      await fetchProducts(0, false);
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error updating product status:', sanitizedError);
      alert('Error updating product status. Please try again.');
    }
  };
  // Enhanced image upload handler with optimization
  const handleOptimizedImagesUploaded = (images: Array<{
    original_url: string;
    webp_url: string;
    thumbnail_url: string;
    file_name: string;
  }>) => {
    const newImages = images.map(img => ({
      url: img.original_url,
      webp_url: img.webp_url,
      thumbnail_url: img.thumbnail_url,
      description: String(img.file_name || '').replace(/[<>&"']/g, '').substring(0, 100),
      brand: '',
      color: '',
      type: ''
    }));
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, ...newImages]
    }));
  };
  // Legacy image upload handler (fallback)
  const handleLegacyImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const uploadedImages: typeof formData.images = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      try {
        // Simple direct upload without optimization
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.name}`;
        const { data, error } = await supabase.storage
          .from('product-images')
          .upload(fileName, file);
        if (error) {
          const sanitizedError = error?.message || 'Unknown error';
          console.warn('Storage upload failed, using data URL:', sanitizedError.replace(/[\r\n\t]/g, ' ').substring(0, 200));
          // Fallback to data URL for immediate preview
          const reader = new FileReader();
          reader.onload = (e) => {
            const dataUrl = e.target?.result as string;
            if (dataUrl) {
              setFormData(prev => ({
                ...prev,
                images: [...prev.images, { 
                  url: dataUrl, 
                  description: String(file.name || '').replace(/[<>&"']/g, '').substring(0, 100), 
                  brand: '', 
                  color: '', 
                  type: '' 
                }]
              }));
            }
          };
          reader.readAsDataURL(file);
          continue;
        }
        if (data) {
          const { data: { publicUrl } } = supabase.storage
            .from('product-images')
            .getPublicUrl(fileName);
          uploadedImages.push({ 
            url: publicUrl, 
            description: String(file.name || '').replace(/[<>&"']/g, '').substring(0, 100), 
            brand: '', 
            color: '', 
            type: '' 
          });
        }
      } catch (error) {
        const sanitizedError = error instanceof Error 
          ? `${error.name}: ${error.message}`
          : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
        console.warn('Upload error, using data URL:', sanitizedError);
        // Always fallback to data URL for immediate functionality
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          if (dataUrl) {
            setFormData(prev => ({
              ...prev,
              images: [...prev.images, { 
                url: dataUrl, 
                description: String(file.name || '').replace(/[<>&"']/g, '').substring(0, 100), 
                brand: '', 
                color: '', 
                type: '' 
              }]
            }));
          }
        };
        reader.readAsDataURL(file);
      }
    }
    if (uploadedImages.length > 0) {
      setFormData(prev => ({
        ...prev,
        images: [...prev.images, ...uploadedImages]
      }));
    }
    e.target.value = '';
  };
  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };
  const approveProduct = async (productId: string) => {
    if (!user?.id || user.role !== 'admin') return;
    try {
      const result = await ProductService.approveProduct(productId, user.id);
      if (result.success) {
        alert('Product approved successfully!');
        await fetchProducts(0, false);
      } else {
        alert('Error approving product.');
      }
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error approving product:', sanitizedError);
      alert('Error approving product. Please try again.');
    }
  };
  const rejectProduct = async (productId: string, reason: string) => {
    if (!user?.id || user.role !== 'admin') return;
    try {
      const result = await ProductService.rejectProduct(productId, user.id, reason);
      if (result.success) {
        alert('Product rejected successfully!');
        await fetchProducts(0, false);
      } else {
        alert('Error rejecting product.');
      }
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      console.error('Error rejecting product:', sanitizedError);
      alert('Error rejecting product. Please try again.');
    }
  };
  const filteredProducts = products.filter(product => {
    const matchesSearch = !searchTerm || 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || product.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || product.category_id === categoryFilter;
    const matchesApproval = approvalFilter === 'all' || 
      (approvalFilter === 'approved' && product.is_approved) ||
      (approvalFilter === 'pending' && !product.is_approved);
    return matchesSearch && matchesStatus && matchesCategory && matchesApproval;
  });
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Product Management</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {useOptimizedUpload ? '⚡ Enhanced with automatic WebP optimization' : 'Standard upload mode'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setUseOptimizedUpload(!useOptimizedUpload)}
            className={`px-3 sm:px-4 py-2 rounded-lg flex items-center gap-2 transition text-sm ${
              useOptimizedUpload 
                ? 'bg-green-600 text-white hover:bg-green-700' 
                : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span className="hidden sm:inline">{useOptimizedUpload ? 'Optimized' : 'Standard'}</span>
          </button>
          <button
            onClick={refreshData}
            disabled={refreshing}
            className="px-3 sm:px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 flex items-center gap-2 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Product</span>
          </button>
        </div>
      </div>
      {/* Filters - Mobile Responsive */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border rounded-lg w-full focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 w-full"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 w-full"
          >
            <option value="all">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
          {user?.role === 'admin' && (
            <select
              value={approvalFilter}
              onChange={(e) => setApprovalFilter(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 w-full"
            >
              <option value="all">All Approval Status</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending Approval</option>
            </select>
          )}
        </div>
      </div>
      {/* Products Grid - Mobile Responsive */}
      <div className="space-y-4">
        {filteredProducts.map(product => (
          <div key={product.id} className="bg-white rounded-lg border p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              {/* Enhanced Product Image with WebP support */}
              <div className="w-full sm:w-20 h-48 sm:h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                {Array.isArray(product.product_images) && product.product_images.length > 0 ? (
                  <OptimizedImage
                    src={product.product_images.find(i => i?.is_primary)?.image_url || product.product_images[0]?.image_url || '/placeholder.svg'}
                    webpSrc={product.product_images.find(i => i?.is_primary)?.webp_url || product.product_images[0]?.webp_url}
                    thumbnailSrc={product.product_images.find(i => i?.is_primary)?.thumbnail_url || product.product_images[0]?.thumbnail_url}
                    alt={product.product_images.find(i => i?.is_primary)?.alt_text || product.product_images[0]?.alt_text || product.name}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100">
                    <span className="text-xs">No Image</span>
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold truncate">{product.name}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                    product.status === 'active' ? 'bg-green-100 text-green-700' :
                    product.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {product.status.toUpperCase()}
                  </span>
                  {user?.role === 'admin' && (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      product.is_approved ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {product.is_approved ? 'APPROVED' : 'PENDING'}
                    </span>
                  )}
                  {user?.role === 'admin' && (
                    <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      product.vendor_id ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {product.vendor_id ? 'VENDOR' : 'PLATFORM'}
                    </span>
                  )}
                  {/* WebP indicator */}
                  {product.product_images?.some(img => img.webp_url) && (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 whitespace-nowrap">
                      ⚡ OPTIMIZED
                    </span>
                  )}
                </div>
                <p className="text-gray-600 mb-2 text-sm line-clamp-2">{product.description}</p>
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500">
                  <span className="whitespace-nowrap">Price: {product.price.toLocaleString()} RWF</span>
                  <span className="whitespace-nowrap">Stock: {product.stock_quantity}</span>
                  {product.category && <span className="whitespace-nowrap">Category: {product.category.name}</span>}
                  {user?.role === 'admin' && product.vendor_id && (
                    <span className="flex items-center gap-1 text-green-600 whitespace-nowrap">
                      <DollarSign className="w-3 h-3" />
                      Commission: 5%
                    </span>
                  )}
                </div>
              </div>
              <div className="flex flex-row sm:flex-col items-center gap-2 w-full sm:w-auto">
                {user?.role === 'admin' && !product.is_approved && (
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => approveProduct(product.id)}
                      className="flex-1 sm:flex-none px-3 py-1 bg-green-600 text-white rounded text-sm hover:bg-green-700"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt('Rejection reason:');
                        if (reason) rejectProduct(product.id, reason);
                      }}
                      className="flex-1 sm:flex-none px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </div>
                )}
                <div className="flex gap-2 w-full sm:w-auto justify-center">
                  <button
                    onClick={() => toggleProductStatus(product.id, product.status)}
                    className="p-2 text-gray-600 hover:text-blue-600 border rounded"
                    title={product.status === 'active' ? 'Set to Draft' : 'Set to Active'}
                  >
                    {product.status === 'active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => handleEdit(product)}
                    className="p-2 text-gray-600 hover:text-blue-600 border rounded"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(product.id)}
                    className="p-2 text-gray-600 hover:text-red-600 border rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No products found</p>
        </div>
      )}
      {/* Enhanced Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
                {useOptimizedUpload && <span className="text-green-600 text-sm ml-2">⚡ Optimized Upload</span>}
              </h2>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Product Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Category</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 h-24 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Price (RWF)</label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    required
                    min="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData(prev => ({ ...prev, stock_quantity: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                    required
                    min="0"
                  />
                </div>
              </div>
              {user?.role === 'admin' && (
                <div>
                  <label className="block text-sm font-medium mb-1">Vendor</label>
                  <select
                    value={formData.vendor_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, vendor_id: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Platform (Admin Product)</option>
                    {vendors.map(vendor => (
                      <option key={vendor.id} value={vendor.vendor_profile_id}>
                        {vendor.full_name} ({vendor.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {/* Enhanced Image Upload Section */}
              <div>
                <label className="block text-sm font-medium mb-1">Product Images</label>
                {useOptimizedUpload ? (
                  <div className="space-y-3">
                    {/* Simple file upload instead of complex optimization */}
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleLegacyImageUpload}
                      className="w-full border rounded-lg px-3 py-2"
                    />
                    {/* URL input for optimized mode */}
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="Or paste image URL"
                        className="flex-1 border rounded-lg px-3 py-2"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const url = (e.target as HTMLInputElement).value.trim();
                            if (url) {
                              setFormData(prev => ({
                                ...prev,
                                images: [...prev.images, { url, description: '', brand: '', color: '', type: '' }]
                              }));
                              (e.target as HTMLInputElement).value = '';
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          const input = (e.target as HTMLButtonElement).previousElementSibling as HTMLInputElement;
                          const url = input.value.trim();
                          if (url) {
                            setFormData(prev => ({
                              ...prev,
                              images: [...prev.images, { url, description: '', brand: '', color: '', type: '' }]
                            }));
                            input.value = '';
                          }
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add URL
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={handleLegacyImageUpload}
                      className="w-full border rounded-lg px-3 py-2"
                    />
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="Or paste image URL"
                        className="flex-1 border rounded-lg px-3 py-2"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const url = (e.target as HTMLInputElement).value.trim();
                            if (url) {
                              setFormData(prev => ({
                                ...prev,
                                images: [...prev.images, { url, description: '', brand: '', color: '', type: '' }]
                              }));
                              (e.target as HTMLInputElement).value = '';
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          const input = (e.target as HTMLButtonElement).previousElementSibling as HTMLInputElement;
                          const url = input.value.trim();
                          if (url) {
                            setFormData(prev => ({
                              ...prev,
                              images: [...prev.images, { url, description: '', brand: '', color: '', type: '' }]
                            }));
                            input.value = '';
                          }
                        }}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Add URL
                      </button>
                    </div>
                  </div>
                )}
                {/* Image Preview Grid */}
                {formData.images.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
                    {formData.images.map((img, index) => (
                      <div key={index} className="border rounded-lg p-3">
                        <div className="relative mb-2">
                          <OptimizedImage
                            src={img.url}
                            webpSrc={img.webp_url}
                            thumbnailSrc={img.thumbnail_url}
                            alt="Product preview"
                            className="w-full h-32 object-contain rounded"
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full text-sm font-bold"
                          >
                            ×
                          </button>
                          {img.webp_url && (
                            <span className="absolute top-1 left-1 px-1 py-0.5 bg-green-500 text-white text-xs rounded">
                              WebP
                            </span>
                          )}
                        </div>
                        <div className="space-y-2">
                          <input
                            type="text"
                            placeholder="Description"
                            value={img.description}
                            onChange={(e) => {
                              const newImages = [...formData.images];
                              newImages[index].description = e.target.value;
                              setFormData(prev => ({ ...prev, images: newImages }));
                            }}
                            className="w-full text-sm border rounded px-2 py-1"
                          />
                          <div className="grid grid-cols-3 gap-1">
                            <input
                              type="text"
                              placeholder="Brand"
                              value={img.brand || ''}
                              onChange={(e) => {
                                const newImages = [...formData.images];
                                newImages[index].brand = e.target.value;
                                setFormData(prev => ({ ...prev, images: newImages }));
                              }}
                              className="w-full text-xs border rounded px-1 py-0.5"
                            />
                            <input
                              type="text"
                              placeholder="Color"
                              value={img.color || ''}
                              onChange={(e) => {
                                const newImages = [...formData.images];
                                newImages[index].color = e.target.value;
                                setFormData(prev => ({ ...prev, images: newImages }));
                              }}
                              className="w-full text-xs border rounded px-1 py-0.5"
                            />
                            <input
                              type="text"
                              placeholder="Type"
                              value={img.type || ''}
                              onChange={(e) => {
                                const newImages = [...formData.images];
                                newImages[index].type = e.target.value;
                                setFormData(prev => ({ ...prev, images: newImages }));
                              }}
                              className="w-full text-xs border rounded px-1 py-0.5"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex gap-2 pt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}