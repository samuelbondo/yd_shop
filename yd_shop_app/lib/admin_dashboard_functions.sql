-- Flutter Admin Dashboard Required Database Functions
-- This file contains all the database functions needed for the Flutter admin dashboard

-- Function to get platform statistics
CREATE OR REPLACE FUNCTION get_platform_stats()
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_users', (SELECT COUNT(*) FROM users),
    'total_vendors', (SELECT COUNT(*) FROM vendor_profiles WHERE is_verified = true),
    'total_riders', (SELECT COUNT(*) FROM rider_profiles WHERE is_verified = true),
    'total_orders', (SELECT COUNT(*) FROM orders),
    'total_revenue', (SELECT COALESCE(SUM(total), 0) FROM orders WHERE status = 'delivered'),
    'pending_payments', (SELECT COUNT(*) FROM payments WHERE status IN ('uploaded', 'pending')),
    'pending_vendor_apps', (SELECT COUNT(*) FROM vendor_applications WHERE status = 'pending'),
    'pending_rider_apps', (SELECT COUNT(*) FROM rider_applications WHERE status = 'pending'),
    'total_products', (SELECT COUNT(*) FROM products WHERE status = 'active'),
    'active_deliveries', (SELECT COUNT(*) FROM orders WHERE status IN ('out_for_delivery', 'ready_for_pickup'))
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to approve vendor application
CREATE OR REPLACE FUNCTION approve_vendor_application(
  application_id UUID,
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  app_record RECORD;
  result JSON;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM vendor_applications
  WHERE id = application_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;
  
  -- Update application status
  UPDATE vendor_applications
  SET 
    status = 'approved',
    admin_notes = COALESCE(admin_notes, admin_notes),
    reviewed_at = NOW(),
    updated_at = NOW()
  WHERE id = application_id;
  
  -- Create vendor profile
  INSERT INTO vendor_profiles (
    user_id,
    business_name,
    business_description,
    business_type,
    location_id,
    is_verified,
    created_at,
    updated_at
  ) VALUES (
    app_record.user_id,
    app_record.business_name,
    app_record.business_description,
    app_record.business_type,
    app_record.location_id,
    true,
    NOW(),
    NOW()
  ) ON CONFLICT (user_id) DO UPDATE SET
    business_name = EXCLUDED.business_name,
    business_description = EXCLUDED.business_description,
    business_type = EXCLUDED.business_type,
    is_verified = true,
    updated_at = NOW();
  
  -- Update user role
  UPDATE users
  SET role = 'vendor', updated_at = NOW()
  WHERE id = app_record.user_id;
  
  RETURN json_build_object(
    'success', true, 
    'email', app_record.email,
    'message', 'Vendor application approved successfully'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to approve rider application
CREATE OR REPLACE FUNCTION approve_rider_application(
  application_id UUID,
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  app_record RECORD;
  result JSON;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM rider_applications
  WHERE id = application_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;
  
  -- Update application status
  UPDATE rider_applications
  SET 
    status = 'approved',
    admin_notes = COALESCE(admin_notes, admin_notes),
    reviewed_at = NOW(),
    updated_at = NOW()
  WHERE id = application_id;
  
  -- Create rider profile
  INSERT INTO rider_profiles (
    user_id,
    vehicle_type,
    vehicle_plate,
    location_id,
    is_verified,
    availability,
    created_at,
    updated_at
  ) VALUES (
    app_record.user_id,
    app_record.vehicle_type,
    app_record.vehicle_plate,
    app_record.location_id,
    true,
    'offline',
    NOW(),
    NOW()
  ) ON CONFLICT (user_id) DO UPDATE SET
    vehicle_type = EXCLUDED.vehicle_type,
    vehicle_plate = EXCLUDED.vehicle_plate,
    is_verified = true,
    updated_at = NOW();
  
  -- Update user role
  UPDATE users
  SET role = 'rider', updated_at = NOW()
  WHERE id = app_record.user_id;
  
  RETURN json_build_object(
    'success', true, 
    'email', app_record.email,
    'message', 'Rider application approved successfully'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reject application
CREATE OR REPLACE FUNCTION reject_application(
  application_id UUID,
  application_type TEXT,
  admin_notes TEXT
)
RETURNS JSON AS $$
DECLARE
  app_record RECORD;
  table_name TEXT;
BEGIN
  -- Determine table name
  table_name := application_type || '_applications';
  
  -- Update application status
  IF application_type = 'vendor' THEN
    UPDATE vendor_applications
    SET 
      status = 'rejected',
      admin_notes = admin_notes,
      reviewed_at = NOW(),
      updated_at = NOW()
    WHERE id = application_id
    RETURNING email INTO app_record;
  ELSE
    UPDATE rider_applications
    SET 
      status = 'rejected',
      admin_notes = admin_notes,
      reviewed_at = NOW(),
      updated_at = NOW()
    WHERE id = application_id
    RETURNING email INTO app_record;
  END IF;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found');
  END IF;
  
  RETURN json_build_object(
    'success', true, 
    'email', app_record.email,
    'message', 'Application rejected successfully'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update order status with history tracking
CREATE OR REPLACE FUNCTION update_order_status(
  order_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Update the order status
  UPDATE orders 
  SET 
    status = new_status,
    updated_at = NOW()
  WHERE id = order_id;
  
  -- Insert into order history if table exists
  INSERT INTO order_history (order_id, status, notes, created_at)
  VALUES (order_id, new_status, notes, NOW())
  ON CONFLICT DO NOTHING;
  
  -- If delivered, update delivered_at timestamp
  IF new_status = 'delivered' THEN
    UPDATE orders 
    SET delivered_at = NOW()
    WHERE id = order_id;
  END IF;
  
  RETURN TRUE;
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get all products for admin with proper joins
CREATE OR REPLACE FUNCTION get_all_products_admin()
RETURNS TABLE (
  id UUID,
  vendor_id UUID,
  category_id UUID,
  name TEXT,
  slug TEXT,
  description TEXT,
  price DECIMAL,
  compare_price DECIMAL,
  cost_price DECIMAL,
  stock_quantity INTEGER,
  low_stock_threshold INTEGER,
  sku TEXT,
  status TEXT,
  is_featured BOOLEAN,
  weight DECIMAL,
  dimensions TEXT,
  tags TEXT[],
  location_id UUID,
  views INTEGER,
  rating DECIMAL,
  total_reviews INTEGER,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  is_approved BOOLEAN,
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  rejection_reason TEXT,
  product_images JSON,
  category JSON
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.*,
    COALESCE(
      json_agg(
        json_build_object(
          'id', pi.id,
          'image_url', pi.image_url,
          'alt_text', pi.alt_text,
          'is_primary', pi.is_primary,
          'sort_order', pi.sort_order
        ) ORDER BY pi.sort_order
      ) FILTER (WHERE pi.id IS NOT NULL),
      '[]'::json
    ) as product_images,
    CASE 
      WHEN c.id IS NOT NULL THEN 
        json_build_object('id', c.id, 'name', c.name)
      ELSE NULL
    END as category
  FROM products p
  LEFT JOIN product_images pi ON p.id = pi.product_id
  LEFT JOIN categories c ON p.category_id = c.id
  GROUP BY p.id, c.id, c.name
  ORDER BY p.created_at DESC;
END;
$$;

-- Create order history table if it doesn't exist
CREATE TABLE IF NOT EXISTS order_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(order_id, status, created_at)
);

-- Enable RLS on order_history
ALTER TABLE order_history ENABLE ROW LEVEL SECURITY;

-- Policy for order_history
CREATE POLICY "Admin can view all order history" ON order_history
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "System can insert order history" ON order_history
  FOR INSERT WITH CHECK (true);

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_platform_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION approve_vendor_application(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION approve_rider_application(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION reject_application(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_status(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_products_admin() TO authenticated;

-- Grant table permissions
GRANT ALL ON order_history TO authenticated;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_order_history_order_id ON order_history(order_id);
CREATE INDEX IF NOT EXISTS idx_order_history_status ON order_history(status);
CREATE INDEX IF NOT EXISTS idx_order_history_created_at ON order_history(created_at);

-- Additional RLS policies for admin access
CREATE POLICY "Admins can manage all users" ON users
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage all products" ON products
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage all reviews" ON reviews
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage all payments" ON payments
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can view all applications" ON vendor_applications
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can view all rider applications" ON rider_applications
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can update applications" ON vendor_applications
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can update rider applications" ON rider_applications
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );