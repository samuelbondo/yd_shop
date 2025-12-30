-- =====================================================
-- EXTRA DATABASE REQUIREMENTS FOR MISSING FEATURES
-- Run this after your main schema
-- =====================================================

-- Create storage buckets (Run in Supabase Dashboard -> Storage)
-- 1. product-images (public)
-- 2. payment-proofs (private) 
-- 3. delivery-photos (private)
-- 4. user-avatars (public)

-- Add missing columns to existing tables
ALTER TABLE products ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_proof_url TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_notes TEXT;

-- Create order status history table
CREATE TABLE IF NOT EXISTS order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  notes TEXT,
  changed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

-- Policies for order status history
CREATE POLICY "Users can view order status history" ON order_status_history
  FOR SELECT USING (
    order_id IN (
      SELECT id FROM orders WHERE 
        user_id = auth.uid() OR
        vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id = auth.uid()) OR
        rider_id IN (SELECT id FROM rider_profiles WHERE user_id = auth.uid())
    ) OR
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Authorized users can create status history" ON order_status_history
  FOR INSERT WITH CHECK (
    order_id IN (
      SELECT id FROM orders WHERE 
        vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id = auth.uid()) OR
        rider_id IN (SELECT id FROM rider_profiles WHERE user_id = auth.uid())
    ) OR
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

-- Create product upload sessions table
CREATE TABLE IF NOT EXISTS product_upload_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  product_data JSONB NOT NULL,
  images TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'completed', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '1 hour')
);

-- Enable RLS
ALTER TABLE product_upload_sessions ENABLE ROW LEVEL SECURITY;

-- Policies for upload sessions
CREATE POLICY "Vendors can manage their upload sessions" ON product_upload_sessions
  FOR ALL USING (vendor_id IN (
    SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
  ));

-- Create analytics views
CREATE OR REPLACE VIEW vendor_analytics AS
SELECT 
  vp.id as vendor_id,
  vp.user_id,
  COUNT(DISTINCT p.id) as total_products,
  COUNT(DISTINCT o.id) as total_orders,
  COALESCE(SUM(o.total), 0) as total_sales,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered') as completed_orders,
  AVG(r.rating) as average_rating,
  COUNT(r.id) as total_reviews
FROM vendor_profiles vp
LEFT JOIN products p ON vp.id = p.vendor_id AND p.status = 'active'
LEFT JOIN orders o ON vp.id = o.vendor_id
LEFT JOIN reviews r ON vp.id = r.vendor_id
GROUP BY vp.id, vp.user_id;

CREATE OR REPLACE VIEW rider_analytics AS
SELECT 
  rp.id as rider_id,
  rp.user_id,
  COUNT(DISTINCT o.id) as total_deliveries,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'delivered') as completed_deliveries,
  COALESCE(SUM(e.net_amount), 0) as total_earnings,
  AVG(CASE WHEN o.status = 'delivered' THEN 
    EXTRACT(EPOCH FROM (o.delivered_at - o.created_at))/3600 
  END) as avg_delivery_time_hours
FROM rider_profiles rp
LEFT JOIN orders o ON rp.id = o.rider_id
LEFT JOIN earnings e ON rp.user_id = e.user_id AND e.type = 'delivery'
GROUP BY rp.id, rp.user_id;

-- Create admin analytics view
CREATE OR REPLACE VIEW admin_analytics AS
SELECT 
  COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'customer') as total_customers,
  COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'vendor') as total_vendors,
  COUNT(DISTINCT u.id) FILTER (WHERE u.role = 'rider') as total_riders,
  COUNT(DISTINCT p.id) as total_products,
  COUNT(DISTINCT o.id) as total_orders,
  COALESCE(SUM(o.total), 0) as total_revenue,
  COUNT(DISTINCT o.id) FILTER (WHERE o.status = 'pending') as pending_orders,
  COUNT(DISTINCT pay.id) FILTER (WHERE pay.status = 'uploaded') as pending_payments
FROM users u
CROSS JOIN products p
CROSS JOIN orders o
CROSS JOIN payments pay;

-- Grant access to views
GRANT SELECT ON vendor_analytics TO authenticated;
GRANT SELECT ON rider_analytics TO authenticated;
GRANT SELECT ON admin_analytics TO authenticated;

-- Create functions for order management
CREATE OR REPLACE FUNCTION update_order_status(
  order_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  -- Update order status
  UPDATE orders 
  SET status = new_status, updated_at = NOW()
  WHERE id = order_id;
  
  -- Insert status history
  INSERT INTO order_status_history (order_id, status, notes, changed_by)
  VALUES (order_id, new_status, notes, auth.uid());
  
  -- Update delivered_at if status is delivered
  IF new_status = 'delivered' THEN
    UPDATE orders SET delivered_at = NOW() WHERE id = order_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number() RETURNS TEXT AS $$
DECLARE
  new_number TEXT;
BEGIN
  new_number := 'YDM-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
  RETURN new_number;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate order numbers
CREATE OR REPLACE FUNCTION set_order_number() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.order_number IS NULL THEN
    NEW.order_number := generate_order_number();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_set_order_number ON orders;
CREATE TRIGGER trigger_set_order_number
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION set_order_number();

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_products_images ON products USING GIN(images);
CREATE INDEX IF NOT EXISTS idx_orders_payment_proof ON orders(payment_proof_url) WHERE payment_proof_url IS NOT NULL;

-- Insert sample categories if they don't exist
INSERT INTO categories (name, slug, description, icon, is_active, sort_order) 
VALUES 
  ('Electronics', 'electronics', 'Phones, laptops, accessories', 'smartphone', true, 1),
  ('Fashion', 'fashion', 'Clothing, shoes, accessories', 'shirt', true, 2),
  ('Food & Groceries', 'food-groceries', 'Fresh produce, snacks', 'shopping-basket', true, 3),
  ('Home & Living', 'home-living', 'Furniture, decor', 'home', true, 4),
  ('Books & Stationery', 'books-stationery', 'Books, notebooks, supplies', 'book-open', true, 5)
ON CONFLICT (slug) DO NOTHING;

-- Create notification triggers
CREATE OR REPLACE FUNCTION notify_order_update() RETURNS TRIGGER AS $$
BEGIN
  -- Notify customer of status change
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (
    (SELECT user_id FROM orders WHERE id = NEW.order_id),
    'order',
    'Order Status Updated',
    'Your order status has been updated to: ' || NEW.status,
    jsonb_build_object('order_id', NEW.order_id, 'status', NEW.status)
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_order_update ON order_status_history;
CREATE TRIGGER trigger_notify_order_update
  AFTER INSERT ON order_status_history
  FOR EACH ROW
  EXECUTE FUNCTION notify_order_update();

-- =====================================================
-- STORAGE BUCKET POLICIES (Run in Supabase Dashboard)
-- =====================================================

-- For product-images bucket:
-- Policy: "Public read access"
-- SELECT: true (no conditions)

-- Policy: "Vendors can upload product images"  
-- INSERT: auth.uid() IN (SELECT user_id FROM vendor_profiles)

-- For payment-proofs bucket:
-- Policy: "Users can upload payment proofs"
-- INSERT: auth.uid() = (storage.foldername(name))[1]::uuid

-- Policy: "Users and admins can view payment proofs"
-- SELECT: auth.uid() = (storage.foldername(name))[1]::uuid OR 
--         EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')

-- =====================================================
-- END OF EXTRA DATABASE REQUIREMENTS
-- =====================================================