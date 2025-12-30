# Product Management System Documentation

## Overview
Complete product management system with admin controls, vendor associations, and database consistency.

## Features

### ✅ Admin Capabilities
- **Full CRUD Operations**: Create, Read, Update, Delete products
- **Vendor Assignment**: Assign products to specific vendors or keep as admin products
- **Multi-Image Support**: Upload files or paste image URLs
- **Real-time Updates**: All changes reflect immediately across platform
- **Bulk Operations**: Status updates, filtering, search

### ✅ Vendor Capabilities  
- **Own Products Only**: Vendors see/manage only their assigned products
- **Complete Product Management**: Full CRUD for their products
- **Image Management**: Upload multiple images per product
- **Status Control**: Active, Draft, Out of Stock, Discontinued

### ✅ Database Structure
```sql
-- Products associated with vendors
products.vendor_id → vendor_profiles.id → users.id

-- Payment flow
orders.vendor_id → earnings.user_id (vendor gets paid)

-- Admin products: vendor_id = NULL (admin gets earnings)
-- Vendor products: vendor_id = vendor.id (vendor gets earnings)
```

## Product-Vendor-Payment Flow

### 1. Product Creation
```typescript
// Admin creates product
const productData = {
  vendor_id: selectedVendorId || null, // NULL = admin product
  name: "Product Name",
  price: 25000,
  category_id: "category-uuid",
  status: "active"
};
```

### 2. Order Processing
```sql
-- Customer orders product
INSERT INTO orders (vendor_id, user_id, total) 
VALUES (product.vendor_id, customer.id, 25000);
```

### 3. Payment Distribution
```sql
-- Earnings created for vendor
INSERT INTO earnings (user_id, amount, type)
VALUES (vendor.user_id, 23750, 'sale'); -- After 5% commission
```

## API Endpoints

### ProductService Methods
- `getAllProducts(userId, userRole)` - Fetch products with role-based access
- `createProduct(productData, images)` - Create new product
- `updateProduct(productId, productData, images)` - Update existing product
- `deleteProduct(productId, userRole)` - Delete product (with admin functions)
- `updateProductStatus(productId, status, userRole)` - Change product status

### Admin RPC Functions
- `admin_get_all_products()` - Enhanced admin product fetching
- `admin_delete_product(product_id)` - Secure admin deletion
- `admin_update_product_status(product_id, new_status)` - Admin status updates
- `admin_bulk_update_product_status(product_ids[], new_status)` - Bulk operations

## User Interface

### Admin Product Form
```typescript
// Admin sees vendor selection dropdown
{user?.role === 'admin' && (
  <select value={formData.vendor_id}>
    <option value="">Admin Product (No Vendor)</option>
    {vendors.map(vendor => (
      <option value={vendor.id}>{vendor.business_name}</option>
    ))}
  </select>
)}
```

### Image Management
- **File Upload**: Multiple file selection
- **URL Input**: Paste image URLs and press Enter
- **Preview Grid**: Visual image management with remove buttons

### Filtering & Search
- **Real-time Search**: Name and description search
- **Category Filter**: Database categories
- **Status Filter**: Active, Draft, Out of Stock, Discontinued
- **Price Ranges**: Predefined price brackets

## Database Tables

### Core Tables
```sql
-- Products
products (id, vendor_id, name, price, status, category_id, images)

-- Vendor Profiles  
vendor_profiles (id, user_id, business_name, is_verified)

-- Categories (Global)
categories (id, name, slug, icon, is_active)

-- Product Images
product_images (id, product_id, image_url, sort_order)
```

### Payment Tables
```sql
-- Orders
orders (id, vendor_id, user_id, total, status)

-- Earnings
earnings (id, user_id, amount, type, status)
```

## Security & Permissions

### Row Level Security (RLS)
```sql
-- Products: Vendors see only their products, admins see all
CREATE POLICY "Vendors can manage their products" ON products
FOR ALL USING (vendor_id IN (
  SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
));

-- Admin access to all products
CREATE POLICY "Admins can manage all products" ON products  
FOR ALL USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);
```

### Access Control
- **Admin**: Full access to all products and vendors
- **Vendor**: Access only to their assigned products
- **Customer**: View only active products

## Configuration

### Support Contact
- **Phone**: +250794047261
- **WhatsApp**: +250794047261
- **Updated in**: PlatformContext, system_settings table

### Categories
Default categories from database:
- Electronics, Fashion, Food & Groceries
- Home & Living, Books & Stationery  
- Health & Beauty, Sports & Fitness, Services

## File Structure
```
src/
├── components/pages/ProductManagement.tsx    # Main product management UI
├── lib/productService.ts                     # Database service layer
├── hooks/useProductManagement.ts             # Product management hook
├── contexts/PlatformContext.tsx              # Platform settings
└── types/index.ts                           # TypeScript definitions
```

## Key Features Summary

### ✅ Database Consistency
- All operations fetch fresh data from database
- No static/cached data - always current
- Real-time updates across all pages

### ✅ Admin Controls
- Create products for any vendor or admin
- Full product lifecycle management
- Bulk operations and advanced filtering

### ✅ Vendor Management
- Products properly associated with vendors
- Payment flow to correct recipients
- Secure role-based access control

### ✅ User Experience
- Intuitive interface with real-time feedback
- Multiple image upload options
- Comprehensive search and filtering
- Mobile-responsive design

## Support
For technical support: +250794047261 (Phone/WhatsApp)