import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Plus, Edit, Trash2, X, Save, Package } from 'lucide-react';
import { ProductVariant } from '../../types';

interface ProductVariantsProps {
  productId: string;
  onClose: () => void;
}

export default function ProductVariants({ productId, onClose }: ProductVariantsProps) {
  const { user } = useAuth();
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    price: '',
    stock_quantity: '',
    attributes: {} as Record<string, string>,
    image_url: '',
    is_active: true
  });

  useEffect(() => {
    fetchVariants();
  }, [productId]);

  const fetchVariants = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', productId)
        .order('created_at');

      if (error) {
        console.error('Error fetching variants:', error);
        // If table doesn't exist, show empty state
        setVariants([]);
      } else {
        setVariants(data || []);
      }
    } catch (error) {
      console.error('Error fetching variants:', error);
      setVariants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const variantData = {
        product_id: productId,
        name: formData.name,
        sku: formData.sku || null,
        price: formData.price ? parseFloat(formData.price) : null,
        stock_quantity: parseInt(formData.stock_quantity),
        attributes: formData.attributes,
        image_url: formData.image_url || null,
        is_active: formData.is_active
      };

      if (editingVariant) {
        const { error } = await supabase
          .from('product_variants')
          .update(variantData)
          .eq('id', editingVariant.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('product_variants')
          .insert(variantData);
        
        if (error) throw error;
      }

      resetForm();
      fetchVariants();
    } catch (error) {
      console.error('Error saving variant:', error);
      alert('Error saving variant. Please try again.');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      sku: '',
      price: '',
      stock_quantity: '',
      attributes: {},
      image_url: '',
      is_active: true
    });
    setEditingVariant(null);
    setShowForm(false);
  };

  const handleEdit = (variant: ProductVariant) => {
    setFormData({
      name: variant.name,
      sku: variant.sku || '',
      price: variant.price?.toString() || '',
      stock_quantity: variant.stock_quantity.toString(),
      attributes: variant.attributes || {},
      image_url: variant.image_url || '',
      is_active: variant.is_active
    });
    setEditingVariant(variant);
    setShowForm(true);
  };

  const handleDelete = async (variantId: string) => {
    if (!confirm('Are you sure you want to delete this variant?')) return;

    try {
      const { error } = await supabase
        .from('product_variants')
        .delete()
        .eq('id', variantId);
      
      if (error) throw error;
      fetchVariants();
    } catch (error) {
      console.error('Error deleting variant:', error);
      alert('Error deleting variant. Please try again.');
    }
  };

  const addAttribute = () => {
    const key = prompt('Attribute name (e.g., Color, Size):');
    const value = prompt('Attribute value:');
    
    if (key && value) {
      setFormData(prev => ({
        ...prev,
        attributes: { ...prev.attributes, [key]: value }
      }));
    }
  };

  const removeAttribute = (key: string) => {
    setFormData(prev => ({
      ...prev,
      attributes: Object.fromEntries(
        Object.entries(prev.attributes).filter(([k]) => k !== key)
      )
    }));
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-RW', {
      style: 'currency',
      currency: 'RWF',
      minimumFractionDigits: 0
    }).format(price).replace('RWF', '').trim() + ' RWF';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Package className="w-5 h-5 text-blue-600" />
            Product Variants
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {/* Add Variant Button */}
          <div className="flex justify-between items-center mb-6">
            <p className="text-gray-600">Manage different variations of your product</p>
            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Variant
            </button>
          </div>

          {/* Variants List */}
          {loading ? (
            <div className="text-center py-8">Loading variants...</div>
          ) : variants.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No variants created yet. Add your first variant!
            </div>
          ) : (
            <div className="grid gap-4">
              {variants.map((variant) => (
                <div key={variant.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-4 flex-1">
                      {variant.image_url && (
                        <img 
                          src={variant.image_url} 
                          alt={variant.name} 
                          className="w-16 h-16 object-cover rounded" 
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="font-semibold">{variant.name}</h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            variant.is_active 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-gray-100 text-gray-800'
                          }`}>
                            {variant.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          {variant.sku && (
                            <div>
                              <span className="text-gray-500">SKU:</span>
                              <p className="font-medium">{variant.sku}</p>
                            </div>
                          )}
                          {variant.price && (
                            <div>
                              <span className="text-gray-500">Price:</span>
                              <p className="font-medium text-green-600">{formatPrice(variant.price)}</p>
                            </div>
                          )}
                          <div>
                            <span className="text-gray-500">Stock:</span>
                            <p className={`font-medium ${variant.stock_quantity <= 5 ? 'text-red-600' : 'text-gray-800'}`}>
                              {variant.stock_quantity}
                            </p>
                          </div>
                        </div>

                        {/* Attributes */}
                        {variant.attributes && Object.keys(variant.attributes).length > 0 && (
                          <div className="mt-3">
                            <span className="text-gray-500 text-sm">Attributes:</span>
                            <div className="flex flex-wrap gap-2 mt-1">
                              {Object.entries(variant.attributes).map(([key, value]) => (
                                <span key={key} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                                  {key}: {value}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(variant)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(variant.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Variant Form */}
          {showForm && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-bold">
                    {editingVariant ? 'Edit Variant' : 'Add New Variant'}
                  </h3>
                  <button onClick={resetForm}>
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Variant Name *</label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full border rounded-lg px-3 py-2"
                      placeholder="e.g., iPhone 15 Pro - Space Black - 128GB"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">SKU</label>
                      <input
                        type="text"
                        value={formData.sku}
                        onChange={(e) => setFormData(prev => ({ ...prev, sku: e.target.value }))}
                        className="w-full border rounded-lg px-3 py-2"
                        placeholder="Unique identifier"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Price (RWF)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                        className="w-full border rounded-lg px-3 py-2"
                        placeholder="Override product price"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Stock Quantity *</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData(prev => ({ ...prev, stock_quantity: e.target.value }))}
                      className="w-full border rounded-lg px-3 py-2"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">Variant Image URL</label>
                    <input
                      type="url"
                      value={formData.image_url}
                      onChange={(e) => setFormData(prev => ({ ...prev, image_url: e.target.value }))}
                      className="w-full border rounded-lg px-3 py-2"
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>

                  {/* Attributes */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">Attributes</label>
                      <button
                        type="button"
                        onClick={addAttribute}
                        className="text-blue-600 text-sm hover:underline"
                      >
                        + Add Attribute
                      </button>
                    </div>
                    {Object.entries(formData.attributes).length > 0 && (
                      <div className="space-y-2">
                        {Object.entries(formData.attributes).map(([key, value]) => (
                          <div key={key} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                            <span className="text-sm font-medium">{key}:</span>
                            <span className="text-sm">{value}</span>
                            <button
                              type="button"
                              onClick={() => removeAttribute(key)}
                              className="ml-auto text-red-600 hover:bg-red-50 rounded p-1"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="is_active"
                      checked={formData.is_active}
                      onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                      className="rounded"
                    />
                    <label htmlFor="is_active" className="text-sm">Active variant</label>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      type="submit"
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      {editingVariant ? 'Update Variant' : 'Add Variant'}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}