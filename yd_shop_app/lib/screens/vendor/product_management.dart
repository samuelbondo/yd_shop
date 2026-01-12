import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';
import '../../services/auth_service.dart';
import '../../services/supabase_service.dart';
import '../../models/product_model.dart';

class ProductManagement extends StatefulWidget {
  final Function(String) onNavigate;
  const ProductManagement({Key? key, required this.onNavigate}) : super(key: key);
  @override
  State<ProductManagement> createState() => _ProductManagementState();
}

class _ProductManagementState extends State<ProductManagement> {
  final AuthService _authService = AuthService();
  final SupabaseService _supabaseService = SupabaseService();
  final ImagePicker _imagePicker = ImagePicker();

  List<Product> _products = [];
  List<Map<String, dynamic>> _categories = [];
  List<Map<String, dynamic>> _vendors = [];
  bool _loading = true;
  bool _showForm = false;
  bool _uploadingImages = false;
  Product? _editingProduct;

  String _searchTerm = '';
  String _statusFilter = 'all';
  String _approvalFilter = 'all';

  final _formKey = GlobalKey<FormState>();
  final _nameController = TextEditingController();
  final _descriptionController = TextEditingController();
  final _priceController = TextEditingController();
  final _stockController = TextEditingController();
  String _selectedCategoryId = '';
  String _selectedVendorId = '';
  List<Map<String, dynamic>> _formImages = [];

  @override
  void initState() {
    super.initState();
    _initializeData();
  }

  Future<void> _initializeData() async {
    await Future.wait([
      _fetchProducts(),
      _fetchCategories(),
      _fetchVendors(),
    ]);
    setState(() => _loading = false);
  }

  Future<void> _fetchProducts() async {
    final user = _authService.currentUser;
    if (user == null) return;
    try {
      final products = await _supabaseService.getAllProducts(user.id, user.userMetadata?['role']);
      setState(() => _products = products);
    } catch (e) {
      print('Error fetching products: $e');
    }
  }

  Future<void> _fetchCategories() async {
    try {
      final categories = await _supabaseService.getCategories();
      setState(() => _categories = categories);
    } catch (e) {
      print('Error fetching categories: $e');
    }
  }

  Future<void> _fetchVendors() async {
    final user = _authService.currentUser;
    if (user?.userMetadata?['role'] != 'admin') return;
    try {
      final vendors = await _supabaseService.getActiveVendors();
      setState(() => _vendors = vendors);
    } catch (e) {
      print('Error fetching vendors: $e');
    }
  }

  List<Product> get _filteredProducts {
    return _products.where((product) {
      final matchesSearch = _searchTerm.isEmpty ||
          product.name.toLowerCase().contains(_searchTerm.toLowerCase()) ||
          (product.description?.toLowerCase().contains(_searchTerm.toLowerCase()) ?? false);
      final matchesStatus = _statusFilter == 'all' || product.status == _statusFilter;
      final matchesApproval = _approvalFilter == 'all' ||
          (_approvalFilter == 'approved' && product.isApproved) ||
          (_approvalFilter == 'pending' && !product.isApproved);
      return matchesSearch && matchesStatus && matchesApproval;
    }).toList();
  }

  void _resetForm() {
    _nameController.clear();
    _descriptionController.clear();
    _priceController.clear();
    _stockController.clear();
    _selectedCategoryId = '';
    _selectedVendorId = '';
    _formImages.clear();
    _editingProduct = null;
    setState(() => _showForm = false);
  }

  void _editProduct(Product product) {
    _nameController.text = product.name;
    _descriptionController.text = product.description ?? '';
    _priceController.text = product.price.toString();
    _stockController.text = product.stockQuantity.toString();
    _selectedCategoryId = product.categoryId ?? '';
    _selectedVendorId = product.vendorId ?? '';
    _formImages = product.images.map((img) => {
      'url': img['image_url'],
      'description': img['alt_text'] ?? '',
      'brand': img['brand'] ?? '',
      'color': img['color'] ?? '',
      'type': img['type'] ?? '',
    }).toList();
    _editingProduct = product;
    setState(() => _showForm = true);
  }

  Future<void> _handleImageUpload() async {
    final images = await _imagePicker.pickMultiImage();
    if (images.isEmpty) return;
    setState(() => _uploadingImages = true);
    try {
      for (final image in images) {
        final file = File(image.path);
        final fileName = image.name;
        final imageUrl = await _supabaseService.uploadProductImage(file, fileName);
        _formImages.add({
          'url': imageUrl,
          'description': fileName,
          'brand': '',
          'color': '',
          'type': '',
        });
      }
      setState(() {});
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error uploading images: $e')),
      );
    } finally {
      setState(() => _uploadingImages = false);
    }
  }

  Future<void> _submitForm() async {
    if (!_formKey.currentState!.validate()) return;
    final user = _authService.currentUser;
    if (user == null) return;
    try {
      String? vendorId = _selectedVendorId.isEmpty ? null : _selectedVendorId;
      if (user.userMetadata?['role'] != 'admin') {
        final vendorProfile = await _supabaseService.getVendorProfile(user.id);
        if (vendorProfile == null) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Vendor profile not found')),
          );
          return;
        }
        vendorId = vendorProfile['id'];
      } else if (!_selectedVendorId.isEmpty) {
        vendorId = _selectedVendorId;
      }

      final productData = {
        'vendor_id': vendorId,
        'name': _nameController.text,
        'description': _descriptionController.text,
        'price': double.parse(_priceController.text),
        'stock_quantity': int.parse(_stockController.text),
        'category_id': _selectedCategoryId.isEmpty ? null : _selectedCategoryId,
      };

      if (_editingProduct != null) {
        await _supabaseService.updateProduct(_editingProduct!.id, productData, _formImages);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Product updated successfully!')),
        );
      } else {
        await _supabaseService.createProduct(productData, _formImages);
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(user.userMetadata?['role'] == 'vendor'
                ? 'Product created successfully! It will be visible once approved by admin.'
                : 'Product created successfully!'),
          ),
        );
      }
      _resetForm();
      await _fetchProducts();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error saving product: $e')),
      );
    }
  }

  Future<void> _deleteProduct(String productId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Delete Product'),
        content: const Text('Are you sure you want to delete this product? This action cannot be undone.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Delete', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await _supabaseService.deleteProduct(productId);
      await _fetchProducts();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Product deleted successfully')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error deleting product: $e')),
      );
    }
  }

  Future<void> _toggleProductStatus(String productId, String currentStatus) async {
    final newStatus = currentStatus == 'active' ? 'draft' : 'active';
    try {
      await _supabaseService.updateProductStatus(productId, newStatus);
      await _fetchProducts();
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error updating product status: $e')),
      );
    }
  }

  Future<void> _approveProduct(String productId) async {
    final user = _authService.currentUser;
    if (user?.userMetadata?['role'] != 'admin') return;
    try {
      await _supabaseService.approveProduct(productId, user!.id);
      await _fetchProducts();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Product approved successfully!')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error approving product: $e')),
      );
    }
  }

  Future<void> _rejectProduct(String productId) async {
    final user = _authService.currentUser;
    if (user?.userMetadata?['role'] != 'admin') return;
    final reason = await showDialog<String>(
      context: context,
      builder: (context) {
        final controller = TextEditingController();
        return AlertDialog(
          title: const Text('Reject Product'),
          content: TextField(
            controller: controller,
            decoration: const InputDecoration(
              labelText: 'Rejection reason',
              border: OutlineInputBorder(),
            ),
            maxLines: 3,
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cancel'),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context, controller.text),
              child: const Text('Reject', style: TextStyle(color: Colors.red)),
            ),
          ],
        );
      },
    );
    if (reason == null || reason.isEmpty) return;
    try {
      await _supabaseService.rejectProduct(productId, user!.id, reason);
      await _fetchProducts();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Product rejected successfully!')),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Error rejecting product: $e')),
      );
    }
  }

  String _formatPrice(double price) {
    return '${price.toStringAsFixed(0).replaceAllMapped(
      RegExp(r'(\d{1,3})(?=(\d{3})+(?!\d))'),
      (Match m) => '${m[1]},',
    )} RWF';
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(),
            SizedBox(height: 16),
            Text('Loading products...'),
          ],
        ),
      );
    }

    final user = _authService.currentUser;

    return Stack(
      children: [
        Scaffold(
          backgroundColor: const Color(0xFFF9FAFB),
          body: Column(
            children: [
              Container(
                color: Colors.white,
                padding: const EdgeInsets.all(16),
                child: Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        const Text(
                          'Product Management',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        ElevatedButton.icon(
                          onPressed: () => setState(() => _showForm = true),
                          icon: const Icon(Icons.add),
                          label: const Text('Add Product'),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.blue[600],
                            foregroundColor: Colors.white,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: TextField(
                            decoration: const InputDecoration(
                              hintText: 'Search products...',
                              prefixIcon: Icon(Icons.search),
                              border: OutlineInputBorder(),
                              contentPadding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                            ),
                            onChanged: (value) => setState(() => _searchTerm = value),
                          ),
                        ),
                        const SizedBox(width: 8),
                        DropdownButton<String>(
                          value: _statusFilter,
                          items: const [
                            DropdownMenuItem(value: 'all', child: Text('All Status')),
                            DropdownMenuItem(value: 'active', child: Text('Active')),
                            DropdownMenuItem(value: 'draft', child: Text('Draft')),
                            DropdownMenuItem(value: 'out_of_stock', child: Text('Out of Stock')),
                          ],
                          onChanged: (value) => setState(() => _statusFilter = value!),
                        ),
                        if (user?.userMetadata?['role'] == 'admin') ...[
                          const SizedBox(width: 8),
                          DropdownButton<String>(
                            value: _approvalFilter,
                            items: const [
                              DropdownMenuItem(value: 'all', child: Text('All Approval')),
                              DropdownMenuItem(value: 'approved', child: Text('Approved')),
                              DropdownMenuItem(value: 'pending', child: Text('Pending')),
                            ],
                            onChanged: (value) => setState(() => _approvalFilter = value!),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
              Expanded(
                child: ListView.builder(
                  padding: const EdgeInsets.all(16),
                  itemCount: _filteredProducts.length,
                  itemBuilder: (context, index) {
                    final product = _filteredProducts[index];
                    return _buildProductCard(product);
                  },
                ),
              ),
            ],
          ),
        ),
        if (_showForm) _buildProductForm(),
      ],
    );
  }

  Widget _buildProductCard(Product product) {
    final user = _authService.currentUser;
    final isAdmin = user?.userMetadata?['role'] == 'admin';

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: Colors.grey[100],
                borderRadius: BorderRadius.circular(8),
              ),
              child: product.images.isNotEmpty
                  ? ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Image.network(
                        product.images.first['image_url'],
                        fit: BoxFit.cover,
                        errorBuilder: (context, error, stackTrace) =>
                            const Icon(Icons.image_not_supported),
                      ),
                    )
                  : const Icon(Icons.image_not_supported),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          product.name,
                          style: const TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 16,
                          ),
                        ),
                      ),
                      _buildStatusChip(product.status),
                      if (isAdmin) ...[
                        const SizedBox(width: 4),
                        _buildApprovalChip(product.isApproved),
                        const SizedBox(width: 4),
                        _buildVendorChip(product.vendorId != null),
                      ],
                    ],
                  ),
                  if (product.description != null) ...[
                    const SizedBox(height: 4),
                    Text(
                      product.description!,
                      style: const TextStyle(color: Colors.grey),
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Text(
                        _formatPrice(product.price),
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          color: Colors.green,
                        ),
                      ),
                      const SizedBox(width: 16),
                      Text('Stock: ${product.stockQuantity}'),
                      if (isAdmin && product.vendorId != null) ...[
                        const SizedBox(width: 16),
                        Row(
                          children: [
                            const Icon(Icons.attach_money, size: 12, color: Colors.green),
                            const Text('5%', style: TextStyle(fontSize: 12, color: Colors.green)),
                          ],
                        ),
                      ],
                    ],
                  ),
                ],
              ),
            ),
            Column(
              children: [
                if (isAdmin && !product.isApproved) ...[
                  Row(
                    children: [
                      IconButton(
                        onPressed: () => _approveProduct(product.id),
                        icon: const Icon(Icons.check, color: Colors.green),
                        tooltip: 'Approve',
                      ),
                      IconButton(
                        onPressed: () => _rejectProduct(product.id),
                        icon: const Icon(Icons.close, color: Colors.red),
                        tooltip: 'Reject',
                      ),
                    ],
                  ),
                ],
                Row(
                  children: [
                    IconButton(
                      onPressed: () => _toggleProductStatus(product.id, product.status),
                      icon: Icon(
                        product.status == 'active' ? Icons.visibility_off : Icons.visibility,
                      ),
                      tooltip: product.status == 'active' ? 'Set to Draft' : 'Set to Active',
                    ),
                    IconButton(
                      onPressed: () => _editProduct(product),
                      icon: const Icon(Icons.edit),
                      tooltip: 'Edit',
                    ),
                    IconButton(
                      onPressed: () => _deleteProduct(product.id),
                      icon: const Icon(Icons.delete, color: Colors.red),
                      tooltip: 'Delete',
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStatusChip(String status) {
    Color color;
    switch (status) {
      case 'active':
        color = Colors.green;
        break;
      case 'draft':
        color = Colors.orange;
        break;
      default:
        color = Colors.red;
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        status.toUpperCase(),
        style: TextStyle(
          color: color,
          fontSize: 10,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }

  Widget _buildApprovalChip(bool isApproved) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: isApproved ? Colors.blue.withOpacity(0.1) : Colors.orange.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        isApproved ? 'APPROVED' : 'PENDING',
        style: TextStyle(
          color: isApproved ? Colors.blue : Colors.orange,
          fontSize: 10,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }

  Widget _buildVendorChip(bool hasVendor) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: hasVendor ? Colors.purple.withOpacity(0.1) : Colors.grey.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Text(
        hasVendor ? 'VENDOR' : 'PLATFORM',
        style: TextStyle(
          color: hasVendor ? Colors.purple : Colors.grey,
          fontSize: 10,
          fontWeight: FontWeight.bold,
        ),
      ),
    );
  }

  Widget _buildProductForm() {
    final user = _authService.currentUser;
    return Dialog(
      child: Container(
        width: MediaQuery.of(context).size.width * 0.9,
        height: MediaQuery.of(context).size.height * 0.8,
        child: Column(
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                border: Border(bottom: BorderSide(color: Colors.grey[300]!)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    _editingProduct != null ? 'Edit Product' : 'Add New Product',
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  IconButton(
                    onPressed: _resetForm,
                    icon: const Icon(Icons.close),
                  ),
                ],
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16),
                child: Form(
                  key: _formKey,
                  child: Column(
                    children: [
                      TextFormField(
                        controller: _nameController,
                        decoration: const InputDecoration(
                          labelText: 'Product Name *',
                          border: OutlineInputBorder(),
                        ),
                        validator: (value) {
                          if (value == null || value.isEmpty) {
                            return 'Please enter product name';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 16),
                      TextFormField(
                        controller: _descriptionController,
                        decoration: const InputDecoration(
                          labelText: 'Description',
                          border: OutlineInputBorder(),
                        ),
                        maxLines: 3,
                      ),
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: TextFormField(
                              controller: _priceController,
                              decoration: const InputDecoration(
                                labelText: 'Price (RWF) *',
                                border: OutlineInputBorder(),
                              ),
                              keyboardType: TextInputType.number,
                              validator: (value) {
                                if (value == null || value.isEmpty) {
                                  return 'Please enter price';
                                }
                                if (double.tryParse(value) == null) {
                                  return 'Please enter valid price';
                                }
                                return null;
                              },
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: TextFormField(
                              controller: _stockController,
                              decoration: const InputDecoration(
                                labelText: 'Stock Quantity *',
                                border: OutlineInputBorder(),
                              ),
                              keyboardType: TextInputType.number,
                              validator: (value) {
                                if (value == null || value.isEmpty) {
                                  return 'Please enter stock';
                                }
                                if (int.tryParse(value) == null) {
                                  return 'Please enter valid stock';
                                }
                                return null;
                              },
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      DropdownButtonFormField<String>(
                        value: _selectedCategoryId.isEmpty ? null : _selectedCategoryId,
                        decoration: const InputDecoration(
                          labelText: 'Category',
                          border: OutlineInputBorder(),
                        ),
                        items: _categories.map((category) {
                          return DropdownMenuItem<String>(
                            value: category['id'],
                            child: Text(category['name']),
                          );
                        }).toList(),
                        onChanged: (value) {
                          setState(() => _selectedCategoryId = value ?? '');
                        },
                      ),
                      const SizedBox(height: 16),
                      if (user?.userMetadata?['role'] == 'admin')
                        DropdownButtonFormField<String>(
                          value: _selectedVendorId.isEmpty ? null : _selectedVendorId,
                          decoration: const InputDecoration(
                            labelText: 'Vendor',
                            border: OutlineInputBorder(),
                          ),
                          items: [
                            const DropdownMenuItem<String>(
                              value: '',
                              child: Text('Platform (Admin Product)'),
                            ),
                            ..._vendors.map((vendor) {
                              return DropdownMenuItem<String>(
                                value: vendor['id'],
                                child: Text('${vendor['full_name']} (${vendor['email']})'),
                              );
                            }).toList(),
                          ],
                          onChanged: (value) {
                            setState(() => _selectedVendorId = value ?? '');
                          },
                        ),
                      const SizedBox(height: 16),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              const Text(
                                'Product Images',
                                style: TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w500,
                                ),
                              ),
                              ElevatedButton.icon(
                                onPressed: _uploadingImages ? null : _handleImageUpload,
                                icon: _uploadingImages
                                    ? const SizedBox(
                                        width: 16,
                                        height: 16,
                                        child: CircularProgressIndicator(strokeWidth: 2),
                                      )
                                    : const Icon(Icons.add_photo_alternate),
                                label: Text(_uploadingImages ? 'Uploading...' : 'Add Images'),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          if (_formImages.isNotEmpty)
                            GridView.builder(
                              shrinkWrap: true,
                              physics: const NeverScrollableScrollPhysics(),
                              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                                crossAxisCount: 2,
                                crossAxisSpacing: 8,
                                mainAxisSpacing: 8,
                                childAspectRatio: 1,
                              ),
                              itemCount: _formImages.length,
                              itemBuilder: (context, index) {
                                final image = _formImages[index];
                                return Stack(
                                  children: [
                                    Container(
                                      decoration: BoxDecoration(
                                        border: Border.all(color: Colors.grey[300]!),
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: ClipRRect(
                                        borderRadius: BorderRadius.circular(8),
                                        child: Image.network(
                                          image['url'],
                                          fit: BoxFit.cover,
                                          width: double.infinity,
                                          height: double.infinity,
                                          errorBuilder: (context, error, stackTrace) =>
                                              const Icon(Icons.error),
                                        ),
                                      ),
                                    ),
                                    Positioned(
                                      top: 4,
                                      right: 4,
                                      child: GestureDetector(
                                        onTap: () {
                                          setState(() => _formImages.removeAt(index));
                                        },
                                        child: Container(
                                          padding: const EdgeInsets.all(4),
                                          decoration: const BoxDecoration(
                                            color: Colors.red,
                                            shape: BoxShape.circle,
                                          ),
                                          child: const Icon(
                                            Icons.close,
                                            color: Colors.white,
                                            size: 16,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ],
                                );
                              },
                            ),
                        ],
                      ),
                      const SizedBox(height: 24),
                      Row(
                        children: [
                          Expanded(
                            child: ElevatedButton(
                              onPressed: _submitForm,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: Colors.blue[600],
                                foregroundColor: Colors.white,
                                padding: const EdgeInsets.symmetric(vertical: 12),
                              ),
                              child: Text(_editingProduct != null ? 'Update Product' : 'Create Product'),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: OutlinedButton(
                              onPressed: _resetForm,
                              style: OutlinedButton.styleFrom(
                                padding: const EdgeInsets.symmetric(vertical: 12),
                              ),
                              child: const Text('Cancel'),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}