import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { ProductService } from '../../lib/productService';
import { useAuth } from '../../contexts/AuthContext';
import { OptimizedUploadService } from '../../lib/optimizedUploadService';
import { ImageUtils } from '../../lib/imageUtils';
import { logger } from '../../lib/logger';
import { Plus, Edit, Trash2, X, Search, Eye, EyeOff, RefreshCw, DollarSign, TrendingUp } from 'lucide-react';
import { Product, Category } from '../../types';
interface ProductManagementProps {
  onNavigate: (page: string) => void;
}
export default function ProductManagement({ onNavigate }: ProductManagementProps) {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [commissionData, setCommissionData] = useState<any>({});
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [approvalFilter, setApprovalFilter] = useState<string>('all');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    stock_quantity: '',
    category_id: '',
    vendor_id: '',
    status: 'active' as const,
    images: [] as { url: string; description: string; brand?: string; color?: string; type?: string }[]
  });
  const fetchProducts = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await ProductService.getAllProducts(user.id, user.role);
      if (error) {
        logger.error('Error fetching products:', error);
        setProducts([]);
      } else {
        setProducts(data);
      }
    } catch (error) {
      logger.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [user]);
  const fetchCategories = useCallback(async () => {
    try {
      const { data, error } = await ProductService.getCategories();
      if (error) {
        logger.error('Error fetching categories:', error);
        setCategories([]);
      } else {
        setCategories(data);
      }
    } catch (error) {
      logger.error('Error fetching categories:', error);
      setCategories([]);
    }
  }, []);
  const fetchVendors = useCallback(async () => {
    if (user?.role !== 'admin') return;
    try {
      const { data, error } = await supabase.rpc('get_vendors_for_dropdown');
      
      if (error) {
        logger.error('Error fetching vendors:', error);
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
      logger.error('Error fetching vendors:', error);
      setVendors([]);
    }
  }, [user]);
  const refreshData = async () => {
    setRefreshing(true);
    await Promise.all([fetchProducts(), fetchCategories(), fetchVendors()]);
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
      let result;
      if (editingProduct) {
        result = await ProductService.updateProduct(editingProduct.id, productData, formData.images);
      } else {
        result = await ProductService.createProduct(productData, formData.images);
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
      await fetchProducts();
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      logger.error('Error saving product:', sanitizedError);
      alert('Error saving product. Please try again.');
      // Reset form even on error
      setShowForm(false);
      setEditingProduct(null);
    }
    // Remove the DOM manipulation timeout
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
    // Force re-render to ensure button is clickable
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
      images: (product.product_images || product.images || []).map((img) => ({ 
        url: img.image_url, 
        description: img.alt_text || '',
        brand: img.brand || '',
        color: img.color || '',
        type: img.type || ''
      }))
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
      await fetchProducts();
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      logger.error('Error deleting product:', sanitizedError);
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
      await fetchProducts();
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      logger.error('Error updating product status:', sanitizedError);
      alert('Error updating product status. Please try again.');
    }
  };
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    try {
      const filesArray = Array.from(files);
      const result = await OptimizedUploadService.uploadProductImages(
        filesArray,
        editingProduct?.id || 'temp-' + Date.now(),
        (progress) => {
          logger.log(`Upload progress: ${progress}%`);
        },
        user?.role as 'admin' | 'vendor'
      );
      if (result.success && result.images.length > 0) {
        const newImages = result.images.map(img => ({
          url: img.webp_url || img.original_url,
          description: img.file_name,
          brand: '',
          color: '',
          type: ''
        }));
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, ...newImages]
        }));
      }
      if (result.errors.length > 0) {
        const sanitizedErrors = result.errors.map(err => 
          String(err).replace(/[\r\n\t]/g, ' ').substring(0, 100)
        );
        logger.warn('Upload errors:', sanitizedErrors.join(', '));
        alert('Some images failed to upload: ' + sanitizedErrors.join(', '));
      }
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      logger.error('Upload error:', sanitizedError);
      alert('Error uploading images. Please try again.');
    } finally {
      setUploadingImages(false);
      e.target.value = '';
    }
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
        await fetchProducts();
      } else {
        alert('Error approving product.');
      }
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      logger.error('Error approving product:', sanitizedError);
      alert('Error approving product. Please try again.');
    }
  };
  const rejectProduct = async (productId: string, reason: string) => {
    if (!user?.id || user.role !== 'admin') return;
    try {
      const result = await ProductService.rejectProduct(productId, user.id, reason);
      if (result.success) {
        alert('Product rejected successfully!');
        await fetchProducts();
      } else {
        alert('Error rejecting product.');
      }
    } catch (error) {
      const sanitizedError = error instanceof Error 
        ? `${error.name}: ${error.message}`
        : String(error).replace(/[\r\n\t]/g, ' ').substring(0, 200);
      logger.error('Error rejecting product:', sanitizedError);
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
  console.log('ProductManagement render', { userRole: user?.role, vendorsCount: vendors.length }); // Debug log
  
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
    <div className="p-3 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-6 gap-3">
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Product Management</h1>
        <div className="flex gap-2">
          <button
            onClick={refreshData}
            disabled={refreshing}
            className="px-3 sm:px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 flex items-center gap-2 text-sm sm:text-base"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm sm:text-base"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden xs:inline">Add Product</span>
            <span className="xs:hidden">Add</span>
          </button>
        </div>
      </div>
      {/* Mobile-optimized Filters */}
      <div className="bg-white rounded-lg border p-3 sm:p-4 mb-4 sm:mb-6">
        <div className="space-y-3 sm:space-y-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border rounded-lg w-full focus:ring-2 focus:ring-blue-500 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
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
              className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="all">All Approval Status</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending Approval</option>
            </select>
          )}
        </div>
      </div>
      {/* Mobile-optimized Products Grid */}
      <div className="space-y-3 sm:space-y-4">
        {filteredProducts.map(product => (
          <div key={product.id} className="bg-white rounded-lg border p-3 sm:p-6">
            <div className="flex gap-3 sm:gap-4">
              {/* Product Image */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                {(() => {
                  const images = ImageUtils.sortImages(product.product_images || product.images || []);
                  const primaryImage = ImageUtils.getPrimaryImage(images);
                  const imageUrl = primaryImage ? ImageUtils.getBestImageUrl(primaryImage) : '/placeholder.svg';
                  return ImageUtils.isValidImageUrl(imageUrl) ? (
                    <img 
                      src={ImageUtils.optimizeImageUrl(imageUrl, { width: 80, height: 80, quality: 80 })}
                      alt={primaryImage?.alt_text || product.name}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = '/placeholder.svg';
                        target.style.backgroundColor = '#f3f4f6';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-100">
                      <span className="text-xs">No Image</span>
                    </div>
                  );
                })()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h3 className="text-sm sm:text-lg font-semibold truncate">{product.name}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                    product.status === 'active' ? 'bg-green-100 text-green-700' :
                    product.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {product.status.toUpperCase()}
                  </span>
                  {user?.role === 'admin' && (
                    <>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                        product.is_approved ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {product.is_approved ? 'APPROVED' : 'PENDING'}
                      </span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium flex-shrink-0 ${
                        product.vendor_id ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {product.vendor_id ? 'VENDOR' : 'PLATFORM'}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-gray-600 mb-2 text-sm line-clamp-2">{product.description}</p>
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500">
                  <span className="font-medium text-gray-900">{product.price.toLocaleString()} RWF</span>
                  <span>Stock: {product.stock_quantity}</span>
                  {product.category && <span className="hidden sm:inline">Category: {product.category.name}</span>}
                  {user?.role === 'admin' && product.vendor_id && (
                    <span className="flex items-center gap-1 text-green-600">
                      <DollarSign className="w-3 h-3" />
                      <span className="hidden sm:inline">Commission: 5%</span>
                      <span className="sm:hidden">5%</span>
                    </span>
                  )}
                </div>
              </div>
              {/* Mobile-optimized Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 flex-shrink-0">
                {user?.role === 'admin' && !product.is_approved && (
                  <div className="flex flex-col sm:flex-row gap-1">
                    <button
                      onClick={() => approveProduct(product.id)}
                      className="px-2 sm:px-3 py-1 bg-green-600 text-white rounded text-xs sm:text-sm hover:bg-green-700 whitespace-nowrap"
                    >
                      ✓
                    </button>
                    <button
                      onClick={() => {
                        const reason = prompt('Rejection reason:');
                        if (reason) rejectProduct(product.id, reason);
                      }}
                      className="px-2 sm:px-3 py-1 bg-red-600 text-white rounded text-xs sm:text-sm hover:bg-red-700 whitespace-nowrap"
                    >
                      ✗
                    </button>
                  </div>
                )}
                <button
                  onClick={() => toggleProductStatus(product.id, product.status)}
                  className="p-1.5 sm:p-2 text-gray-600 hover:text-blue-600 rounded"
                  title={product.status === 'active' ? 'Set to Draft' : 'Set to Active'}
                >
                  {product.status === 'active' ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => handleEdit(product)}
                  className="p-1.5 sm:p-2 text-gray-600 hover:text-blue-600 rounded"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(product.id)}
                  className="p-1.5 sm:p-2 text-gray-600 hover:text-red-600 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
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
      {/* Mobile-optimized Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[95vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-4 py-3 flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-bold">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Product Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 h-20 sm:h-24 focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Price (RWF)</label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 text-sm"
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
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 text-sm"
                    required
                    min="0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  value={formData.category_id}
                  onChange={(e) => setFormData(prev => ({ ...prev, category_id: e.target.value }))}
                  className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="">Select Category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              {user?.role === 'admin' && (
                <div>
                  <label className="block text-sm font-medium mb-1">Vendor</label>
                  <select
                    value={formData.vendor_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, vendor_id: e.target.value }))}
                    className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="">Platform (Admin Product)</option>
                    {vendors.map(vendor => {
                      console.log('Rendering vendor option:', vendor); // Debug log
                      return (
                        <option key={vendor.id} value={vendor.vendor_profile_id}>
                          {vendor.full_name} ({vendor.email})
                        </option>
                      );
                    })}
                  </select>
                  {/* Debug info */}
                  <p className="text-xs text-gray-500 mt-1">Vendors found: {vendors.length}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Product Images</label>
                <div className="space-y-3">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploadingImages}
                    className="w-full border rounded-lg px-3 py-2 disabled:opacity-50 text-sm"
                  />
                  {uploadingImages && (
                    <p className="text-sm text-blue-600">Uploading images...</p>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="url"
                      placeholder="Or paste image URL"
                      className="flex-1 border rounded-lg px-3 py-2 text-sm"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const url = (e.target as HTMLInputElement).value.trim();
                          if (url && ImageUtils.isValidImageUrl(url)) {
                            setFormData(prev => ({
                              ...prev,
                              images: [...prev.images, { url, description: '', brand: '', color: '', type: '' }]
                            }));
                            (e.target as HTMLInputElement).value = '';
                          } else if (url) {
                            alert('Please enter a valid image URL (http/https or data URL)');
                          }
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        const input = (e.target as HTMLButtonElement).previousElementSibling as HTMLInputElement;
                        const url = input.value.trim();
                        if (url && ImageUtils.isValidImageUrl(url)) {
                          setFormData(prev => ({
                            ...prev,
                            images: [...prev.images, { url, description: '', brand: '', color: '', type: '' }]
                          }));
                          input.value = '';
                        } else if (url) {
                          alert('Please enter a valid image URL (http/https or data URL)');
                        }
                      }}
                      className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm whitespace-nowrap"
                    >
                      Add URL
                    </button>
                  </div>
                </div>
                {formData.images.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {formData.images.map((img, index) => (
                      <div key={index} className="border rounded-lg p-3">
                        <div className="relative mb-2">
                          <img 
                            src={ImageUtils.optimizeImageUrl(img.url, { width: 200, height: 150, quality: 80 })} 
                            alt="Product" 
                            className="w-full h-24 sm:h-32 object-contain rounded"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = '/placeholder.svg';
                              target.style.backgroundColor = '#f3f4f6';
                            }}
                            onLoad={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.backgroundColor = 'transparent';
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white rounded-full text-xs font-bold flex items-center justify-center hover:bg-red-600"
                          >
                            ×
                          </button>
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
                            className="w-full text-xs border rounded px-2 py-1"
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
              <div className="flex flex-col sm:flex-row gap-2 pt-4 sticky bottom-0 bg-white border-t -mx-4 px-4 py-3">
                <button
                  type="submit"
                  className="px-4 sm:px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                >
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 sm:px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm font-medium"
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