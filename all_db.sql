-- =====================================================
-- YOUNG DEVS MARKET - COMPLETE DATABASE SCHEMA
-- Version 1.0 - December 2025
-- Multi-vendor e-commerce platform for Rwanda
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- CORE TABLES
-- =====================================================

-- Users table - All user accounts
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'vendor', 'rider', 'admin')),
  is_active BOOLEAN DEFAULT true,
  email_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Users policies
CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (auth.uid()::text = id::text OR role = 'admin');

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid()::text = id::text);

CREATE POLICY "Admins can view all users" ON users
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "Allow insert for authenticated users" ON users
  FOR INSERT WITH CHECK (auth.uid()::text = id::text);

-- =====================================================
-- Locations table (Rwanda districts and sectors)
-- =====================================================
CREATE TABLE IF NOT EXISTS locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  province TEXT NOT NULL,
  district TEXT NOT NULL,
  sector TEXT,
  delivery_fee DECIMAL(10,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

-- Everyone can view locations
CREATE POLICY "Anyone can view locations" ON locations
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage locations" ON locations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- Categories table
-- =====================================================
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  icon TEXT,
  image_url TEXT,
  parent_id UUID REFERENCES categories(id),
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Everyone can view categories
CREATE POLICY "Anyone can view categories" ON categories
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage categories" ON categories
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- Vendor profiles table
-- =====================================================
CREATE TABLE IF NOT EXISTS vendor_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  business_description TEXT,
  logo_url TEXT,
  cover_image_url TEXT,
  location_id UUID REFERENCES locations(id),
  address TEXT,
  momo_number TEXT,
  momo_name TEXT,
  airtel_number TEXT,
  airtel_name TEXT,
  is_verified BOOLEAN DEFAULT false,
  rating DECIMAL(3,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE vendor_profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view vendor profiles" ON vendor_profiles
  FOR SELECT USING (true);

CREATE POLICY "Vendors can update their own profile" ON vendor_profiles
  FOR UPDATE USING (user_id::text = auth.uid()::text);

CREATE POLICY "Vendors can insert their profile" ON vendor_profiles
  FOR INSERT WITH CHECK (user_id::text = auth.uid()::text);

-- =====================================================
-- Rider profiles table
-- =====================================================
CREATE TABLE IF NOT EXISTS rider_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  vehicle_type TEXT CHECK (vehicle_type IN ('bicycle', 'motorcycle', 'car', 'van')),
  vehicle_plate TEXT,
  license_number TEXT,
  id_card_url TEXT,
  license_url TEXT,
  location_id UUID REFERENCES locations(id),
  availability TEXT DEFAULT 'offline' CHECK (availability IN ('available', 'busy', 'offline')),
  is_verified BOOLEAN DEFAULT false,
  rating DECIMAL(3,2) DEFAULT 0,
  total_deliveries INTEGER DEFAULT 0,
  total_earnings DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE rider_profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view rider profiles" ON rider_profiles
  FOR SELECT USING (true);

CREATE POLICY "Riders can update their own profile" ON rider_profiles
  FOR UPDATE USING (user_id::text = auth.uid()::text);

CREATE POLICY "Riders can insert their profile" ON rider_profiles
  FOR INSERT WITH CHECK (user_id::text = auth.uid()::text);

-- =====================================================
-- Products table
-- =====================================================
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  price DECIMAL(12,2) NOT NULL,
  compare_price DECIMAL(12,2),
  cost_price DECIMAL(12,2),
  stock_quantity INTEGER DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 5,
  sku TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'out_of_stock', 'discontinued')),
  is_featured BOOLEAN DEFAULT false,
  weight DECIMAL(10,2),
  dimensions TEXT,
  tags TEXT[],
  location_id UUID REFERENCES locations(id),
  views INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view active products" ON products
  FOR SELECT USING (status = 'active' OR vendor_id IN (
    SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text
  ));

CREATE POLICY "Vendors can manage their products" ON products
  FOR ALL USING (vendor_id IN (
    SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text
  ));

-- =====================================================
-- Product images table
-- =====================================================
CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  is_primary BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view product images" ON product_images
  FOR SELECT USING (true);

CREATE POLICY "Vendors can manage their product images" ON product_images
  FOR ALL USING (product_id IN (
    SELECT p.id FROM products p
    JOIN vendor_profiles vp ON p.vendor_id = vp.id
    WHERE vp.user_id::text = auth.uid()::text
  ));

-- =====================================================
-- Product variants table
-- =====================================================
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sku TEXT,
  price DECIMAL(12,2),
  stock_quantity INTEGER DEFAULT 0,
  attributes JSONB,
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view product variants" ON product_variants
  FOR SELECT USING (true);

CREATE POLICY "Vendors can manage their product variants" ON product_variants
  FOR ALL USING (product_id IN (
    SELECT p.id FROM products p
    JOIN vendor_profiles vp ON p.vendor_id = vp.id
    WHERE vp.user_id::text = auth.uid()::text
  ));

-- =====================================================
-- Carts table
-- =====================================================
CREATE TABLE IF NOT EXISTS carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own cart" ON carts
  FOR SELECT USING (user_id::text = auth.uid()::text);

CREATE POLICY "Users can manage their own cart" ON carts
  FOR ALL USING (user_id::text = auth.uid()::text);

-- =====================================================
-- Cart items table
-- =====================================================
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id),
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their cart items" ON cart_items
  FOR SELECT USING (cart_id IN (
    SELECT id FROM carts WHERE user_id::text = auth.uid()::text
  ));

CREATE POLICY "Users can manage their cart items" ON cart_items
  FOR ALL USING (cart_id IN (
    SELECT id FROM carts WHERE user_id::text = auth.uid()::text
  ));

-- =====================================================
-- Orders table
-- =====================================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id),
  vendor_id UUID REFERENCES vendor_profiles(id),
  rider_id UUID REFERENCES rider_profiles(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')),
  subtotal DECIMAL(12,2) NOT NULL,
  delivery_fee DECIMAL(10,2) DEFAULT 0,
  discount DECIMAL(10,2) DEFAULT 0,
  total DECIMAL(12,2) NOT NULL,
  delivery_type TEXT CHECK (delivery_type IN ('delivery', 'pickup')),
  delivery_location_id UUID REFERENCES locations(id),
  delivery_address TEXT,
  delivery_notes TEXT,
  pickup_location TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  estimated_delivery TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  cancellation_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their own orders" ON orders
  FOR SELECT USING (
    user_id::text = auth.uid()::text OR
    vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
    rider_id IN (SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text) OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "Users can create orders" ON orders
  FOR INSERT WITH CHECK (user_id::text = auth.uid()::text);

CREATE POLICY "Authorized users can update orders" ON orders
  FOR UPDATE USING (
    user_id::text = auth.uid()::text OR
    vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
    rider_id IN (SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text) OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- Order items table
-- =====================================================
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id),
  variant_id UUID REFERENCES product_variants(id),
  product_name TEXT NOT NULL,
  variant_name TEXT,
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  total_price DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their order items" ON order_items
  FOR SELECT USING (order_id IN (
    SELECT id FROM orders WHERE 
      user_id::text = auth.uid()::text OR
      vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
      rider_id IN (SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text) OR
      EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  ));

CREATE POLICY "Users can create order items" ON order_items
  FOR INSERT WITH CHECK (order_id IN (
    SELECT id FROM orders WHERE user_id::text = auth.uid()::text
  ));

-- =====================================================
-- Payments table
-- =====================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  amount DECIMAL(12,2) NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('mtn_momo', 'airtel_money', 'cash_on_delivery')),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'uploaded', 'verified', 'rejected', 'refunded')),
  transaction_id TEXT,
  proof_image_url TEXT,
  payer_phone TEXT,
  payer_name TEXT,
  verified_by UUID REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their payments" ON payments
  FOR SELECT USING (order_id IN (
    SELECT id FROM orders WHERE 
      user_id::text = auth.uid()::text OR
      vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
      EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  ));

CREATE POLICY "Users can create payments" ON payments
  FOR INSERT WITH CHECK (order_id IN (
    SELECT id FROM orders WHERE user_id::text = auth.uid()::text
  ));

CREATE POLICY "Users can update their payments" ON payments
  FOR UPDATE USING (order_id IN (
    SELECT id FROM orders WHERE user_id::text = auth.uid()::text
  ) OR EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin'));

-- =====================================================
-- Delivery tracking table
-- =====================================================
CREATE TABLE IF NOT EXISTS delivery_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  rider_id UUID REFERENCES rider_profiles(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed')),
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  pickup_photo_url TEXT,
  delivery_photo_url TEXT,
  signature_url TEXT,
  notes TEXT,
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE delivery_tracking ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view delivery tracking" ON delivery_tracking
  FOR SELECT USING (order_id IN (
    SELECT id FROM orders WHERE 
      user_id::text = auth.uid()::text OR
      vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
      rider_id IN (SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text) OR
      EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  ));

CREATE POLICY "Riders can manage delivery tracking" ON delivery_tracking
  FOR ALL USING (rider_id IN (
    SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text
  ) OR EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin'));

-- =====================================================
-- Reviews table
-- =====================================================
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  vendor_id UUID REFERENCES vendor_profiles(id),
  order_id UUID REFERENCES orders(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title TEXT,
  comment TEXT,
  images TEXT[],
  is_verified_purchase BOOLEAN DEFAULT false,
  is_approved BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view approved reviews" ON reviews
  FOR SELECT USING (is_approved = true);

CREATE POLICY "Users can create reviews" ON reviews
  FOR INSERT WITH CHECK (user_id::text = auth.uid()::text);

CREATE POLICY "Users can update their reviews" ON reviews
  FOR UPDATE USING (user_id::text = auth.uid()::text);

CREATE POLICY "Users can delete their reviews" ON reviews
  FOR DELETE USING (user_id::text = auth.uid()::text);

-- =====================================================
-- Notifications table
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('order', 'payment', 'delivery', 'system', 'promotion')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their notifications" ON notifications
  FOR SELECT USING (user_id::text = auth.uid()::text);

CREATE POLICY "Users can update their notifications" ON notifications
  FOR UPDATE USING (user_id::text = auth.uid()::text);

CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);

-- =====================================================
-- Earnings table
-- =====================================================
CREATE TABLE IF NOT EXISTS earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id),
  type TEXT CHECK (type IN ('sale', 'delivery', 'commission', 'refund', 'bonus')),
  amount DECIMAL(12,2) NOT NULL,
  commission DECIMAL(12,2) DEFAULT 0,
  net_amount DECIMAL(12,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'available', 'withdrawn', 'cancelled')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE earnings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their earnings" ON earnings
  FOR SELECT USING (user_id::text = auth.uid()::text OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin'));

CREATE POLICY "System can create earnings" ON earnings
  FOR INSERT WITH CHECK (true);

-- =====================================================
-- Vendor applications table
-- =====================================================
CREATE TABLE IF NOT EXISTS vendor_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  business_description TEXT,
  business_type TEXT,
  location_id UUID REFERENCES locations(id),
  address TEXT,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  id_card_url TEXT,
  business_license_url TEXT,
  momo_number TEXT,
  momo_name TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE vendor_applications ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their applications" ON vendor_applications
  FOR SELECT USING (user_id::text = auth.uid()::text OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Allow vendor applications" ON vendor_applications
  FOR INSERT WITH CHECK (
    user_id IS NULL OR user_id::text = auth.uid()::text
  );

CREATE POLICY "Admins can update applications" ON vendor_applications
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- Rider applications table
-- =====================================================
CREATE TABLE IF NOT EXISTS rider_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  location_id UUID REFERENCES locations(id),
  address TEXT,
  vehicle_type TEXT CHECK (vehicle_type IN ('bicycle', 'motorcycle', 'car', 'van')),
  vehicle_plate TEXT,
  id_card_url TEXT,
  license_url TEXT,
  vehicle_photo_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE rider_applications ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their applications" ON rider_applications
  FOR SELECT USING (user_id::text = auth.uid()::text OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin'));

CREATE POLICY "Allow rider applications" ON rider_applications
  FOR INSERT WITH CHECK (
    user_id IS NULL OR user_id::text = auth.uid()::text
  );

CREATE POLICY "Admins can update applications" ON rider_applications
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- Wishlists table
-- =====================================================
CREATE TABLE IF NOT EXISTS wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Enable RLS
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view their wishlist" ON wishlists
  FOR SELECT USING (user_id::text = auth.uid()::text);

CREATE POLICY "Users can manage their wishlist" ON wishlists
  FOR ALL USING (user_id::text = auth.uid()::text);

-- =====================================================
-- Account creation tokens table
-- =====================================================
CREATE TABLE IF NOT EXISTS account_creation_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  application_id UUID NOT NULL,
  application_type TEXT NOT NULL CHECK (application_type IN ('vendor', 'rider')),
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE account_creation_tokens ENABLE ROW LEVEL SECURITY;

-- Allow public access for account creation
CREATE POLICY "Allow public token verification" ON account_creation_tokens
  FOR SELECT USING (true);

CREATE POLICY "Allow token usage update" ON account_creation_tokens
  FOR UPDATE USING (true);

CREATE POLICY "Admins can create tokens" ON account_creation_tokens
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- System settings table
-- =====================================================
CREATE TABLE IF NOT EXISTS system_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT UNIQUE NOT NULL,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Anyone can view settings" ON system_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage settings" ON system_settings
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_location_id ON products(location_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_id ON orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_rider_id ON orders(rider_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON cart_items(product_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_earnings_user_id ON earnings(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product_id ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images(product_id);

-- =====================================================
-- DEFAULT DATA
-- =====================================================

-- Insert default locations for Rwanda
INSERT INTO locations (province, district, sector, delivery_fee, is_active) VALUES
('Southern Province', 'Nyanza', 'Busasamana', 500, true),
('Southern Province', 'Nyanza', 'Kigoma', 500, true),
('Southern Province', 'Nyanza', 'Nyanza Town', 300, true),
('Southern Province', 'Huye', 'Ngoma', 500, true),
('Southern Province', 'Huye', 'Tumba', 500, true),
('Southern Province', 'Huye', 'Huye Town', 300, true),
('Southern Province', 'Ruhango', 'Ruhango Town', 700, true),
('Southern Province', 'Muhanga', 'Muhanga Town', 800, true),
('Kigali City', 'Gasabo', 'Kimironko', 1000, true),
('Kigali City', 'Gasabo', 'Remera', 1000, true),
('Kigali City', 'Gasabo', 'Kacyiru', 1000, true),
('Kigali City', 'Kicukiro', 'Niboye', 1000, true),
('Kigali City', 'Kicukiro', 'Gikondo', 1000, true),
('Kigali City', 'Nyarugenge', 'Nyarugenge', 1000, true),
('Kigali City', 'Nyarugenge', 'Nyamirambo', 1000, true);

-- Insert default categories
INSERT INTO categories (name, slug, description, icon, is_active, sort_order) VALUES
('Electronics', 'electronics', 'Phones, laptops, accessories and gadgets', 'smartphone', true, 1),
('Fashion', 'fashion', 'Clothing, shoes, and accessories', 'shirt', true, 2),
('Food & Groceries', 'food-groceries', 'Fresh produce, snacks, and beverages', 'shopping-basket', true, 3),
('Home & Living', 'home-living', 'Furniture, decor, and household items', 'home', true, 4),
('Books & Stationery', 'books-stationery', 'Textbooks, notebooks, and office supplies', 'book-open', true, 5),
('Health & Beauty', 'health-beauty', 'Skincare, cosmetics, and wellness products', 'heart', true, 6),
('Sports & Fitness', 'sports-fitness', 'Sports equipment and fitness gear', 'dumbbell', true, 7),
('Services', 'services', 'Professional services and repairs', 'wrench', true, 8);

-- Insert system settings
INSERT INTO system_settings (key, value, description) VALUES
('platform_commission', '{"percentage": 5}', 'Platform commission percentage on sales'),
('momo_payment_info', '{"mtn_number": "0788000000", "mtn_name": "Young Devs Ltd", "airtel_number": "0738000000", "airtel_name": "Young Devs Ltd"}', 'Mobile money payment information'),
('delivery_settings', '{"min_order_free_delivery": 50000, "express_delivery_fee": 2000}', 'Delivery fee settings'),
('support_contact', '{"phone": "+250788000000", "email": "support@youngdevsmarket.rw", "whatsapp": "+250788000000"}', 'Customer support contact information');

-- =====================================================
-- STORAGE BUCKETS (Create via Supabase Dashboard or API)
-- =====================================================
-- 1. product-images (public) - Storage for product images
-- 2. user-avatars (public) - Storage for user profile avatars
-- 3. vendor-assets (public) - Storage for vendor logos and cover images
-- 4. payment-proofs (private) - Storage for payment proof screenshots
-- 5. delivery-photos (private) - Storage for delivery confirmation photos
-- 6. application-documents (private) - Storage for vendor and rider application documents

-- =====================================================
-- EDGE FUNCTIONS (Deploy via Supabase CLI or Dashboard)
-- =====================================================

-- 1. generate-order-number
-- Generates unique order numbers in format: YDM-{timestamp}-{random}

-- 2. send-notification
-- Sends notifications to users and stores in notifications table

-- 3. calculate-delivery-fee
-- Calculates delivery fee based on location and order total

-- =====================================================
-- END OF SCHEMA
-- =====================================================
