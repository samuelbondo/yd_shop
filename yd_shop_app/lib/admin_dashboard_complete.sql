-- Admin Dashboard Functions for Flutter App
-- These functions mirror the web implementation exactly

-- Function to approve vendor application
CREATE OR REPLACE FUNCTION approve_vendor_application(
  application_id UUID,
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
  new_user_id UUID;
  new_vendor_id UUID;
  result JSON;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM vendor_applications
  WHERE id = application_id AND status = 'pending';

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;

  -- Create user account
  INSERT INTO users (email, full_name, phone, role, is_active, email_verified)
  VALUES (app_record.email, app_record.full_name, app_record.phone, 'vendor', true, true)
  RETURNING id INTO new_user_id;

  -- Create vendor profile
  INSERT INTO vendor_profiles (
    user_id, business_name, business_description, location_id, address,
    momo_number, momo_name, is_verified
  )
  VALUES (
    new_user_id, app_record.business_name, app_record.business_description,
    app_record.location_id, app_record.address, app_record.momo_number,
    app_record.momo_name, true
  )
  RETURNING id INTO new_vendor_id;

  -- Update application status
  UPDATE vendor_applications
  SET status = 'approved',
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      notes = admin_notes
  WHERE id = application_id;

  -- Create notification for new vendor
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (
    new_user_id,
    'system',
    'Vendor Application Approved',
    'Your vendor application has been approved. You can now start selling on our platform.',
    json_build_object('application_id', application_id, 'vendor_id', new_vendor_id)
  );

  result := json_build_object(
    'success', true,
    'email', app_record.email,
    'user_id', new_user_id,
    'vendor_id', new_vendor_id
  );

  RETURN result;
END;
$$;

-- Function to approve rider application
CREATE OR REPLACE FUNCTION approve_rider_application(
  application_id UUID,
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
  new_user_id UUID;
  new_rider_id UUID;
  result JSON;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM rider_applications
  WHERE id = application_id AND status = 'pending';

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;

  -- Create user account
  INSERT INTO users (email, full_name, phone, role, is_active, email_verified)
  VALUES (app_record.email, app_record.full_name, app_record.phone, 'rider', true, true)
  RETURNING id INTO new_user_id;

  -- Create rider profile
  INSERT INTO rider_profiles (
    user_id, vehicle_type, vehicle_plate, license_number,
    location_id, availability, is_verified
  )
  VALUES (
    new_user_id, app_record.vehicle_type, app_record.vehicle_plate,
    app_record.license_number, app_record.location_id, 'available', true
  )
  RETURNING id INTO new_rider_id;

  -- Update application status
  UPDATE rider_applications
  SET status = 'approved',
      reviewed_by = auth.uid(),
      reviewed_at = NOW(),
      notes = admin_notes
  WHERE id = application_id;

  -- Create notification for new rider
  INSERT INTO notifications (user_id, type, title, message, data)
  VALUES (
    new_user_id,
    'system',
    'Rider Application Approved',
    'Your rider application has been approved. You can now start accepting delivery requests.',
    json_build_object('application_id', application_id, 'rider_id', new_rider_id)
  );

  result := json_build_object(
    'success', true,
    'email', app_record.email,
    'user_id', new_user_id,
    'rider_id', new_rider_id
  );

  RETURN result;
END;
$$;

-- Function to reject application (vendor or rider)
CREATE OR REPLACE FUNCTION reject_application(
  application_id UUID,
  application_type TEXT,
  admin_notes TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_email TEXT;
  result JSON;
BEGIN
  IF application_type = 'vendor' THEN
    -- Update vendor application
    UPDATE vendor_applications
    SET status = 'rejected',
        reviewed_by = auth.uid(),
        reviewed_at = NOW(),
        rejection_reason = admin_notes,
        notes = admin_notes
    WHERE id = application_id AND status = 'pending'
    RETURNING email INTO app_email;
    
  ELSIF application_type = 'rider' THEN
    -- Update rider application
    UPDATE rider_applications
    SET status = 'rejected',
        reviewed_by = auth.uid(),
        reviewed_at = NOW(),
        rejection_reason = admin_notes,
        notes = admin_notes
    WHERE id = application_id AND status = 'pending'
    RETURNING email INTO app_email;
  ELSE
    RETURN json_build_object('success', false, 'error', 'Invalid application type');
  END IF;

  IF app_email IS NULL THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;

  result := json_build_object(
    'success', true,
    'email', app_email
  );

  RETURN result;
END;
$$;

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
  product_images JSON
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
    ) as product_images
  FROM products p
  LEFT JOIN product_images pi ON p.id = pi.product_id
  GROUP BY p.id
  ORDER BY p.created_at DESC;
END;
$$;

-- Function to get all users for admin
CREATE OR REPLACE FUNCTION get_all_users_admin()
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  role TEXT,
  is_active BOOLEAN,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.is_active,
    u.created_at
  FROM users u
  ORDER BY u.created_at DESC;
END;
$$;

-- Function to send system notification to all users
CREATE OR REPLACE FUNCTION send_system_notification(
  notification_title TEXT,
  notification_message TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_record RECORD;
  notification_count INTEGER := 0;
BEGIN
  -- Send notification to all active users
  FOR user_record IN
    SELECT id FROM users WHERE is_active = true
  LOOP
    INSERT INTO notifications (user_id, type, title, message, data)
    VALUES (
      user_record.id,
      'system',
      notification_title,
      notification_message,
      json_build_object('sent_by', 'admin', 'sent_at', NOW())
    );
    
    notification_count := notification_count + 1;
  END LOOP;

  RETURN notification_count;
END;
$$;

-- Function to get platform analytics
CREATE OR REPLACE FUNCTION get_platform_analytics()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
  total_users INTEGER;
  total_vendors INTEGER;
  total_riders INTEGER;
  total_orders INTEGER;
  total_revenue DECIMAL;
  pending_payments INTEGER;
  pending_vendor_apps INTEGER;
  pending_rider_apps INTEGER;
  total_products INTEGER;
  active_deliveries INTEGER;
BEGIN
  -- Get user counts
  SELECT COUNT(*) INTO total_users FROM users;
  SELECT COUNT(*) INTO total_vendors FROM users WHERE role = 'vendor';
  SELECT COUNT(*) INTO total_riders FROM users WHERE role = 'rider';
  
  -- Get order stats
  SELECT COUNT(*), COALESCE(SUM(total), 0) INTO total_orders, total_revenue FROM orders;
  
  -- Get pending items
  SELECT COUNT(*) INTO pending_payments FROM payments WHERE status IN ('uploaded', 'pending');
  SELECT COUNT(*) INTO pending_vendor_apps FROM vendor_applications WHERE status = 'pending';
  SELECT COUNT(*) INTO pending_rider_apps FROM rider_applications WHERE status = 'pending';
  
  -- Get product count
  SELECT COUNT(*) INTO total_products FROM products;
  
  -- Get active deliveries
  SELECT COUNT(*) INTO active_deliveries FROM orders WHERE status IN ('out_for_delivery', 'ready_for_pickup');
  
  result := json_build_object(
    'totalUsers', total_users,
    'totalVendors', total_vendors,
    'totalRiders', total_riders,
    'totalOrders', total_orders,
    'totalRevenue', total_revenue,
    'pendingPayments', pending_payments,
    'pendingVendorApps', pending_vendor_apps,
    'pendingRiderApps', pending_rider_apps,
    'totalProducts', total_products,
    'activeDeliveries', active_deliveries
  );
  
  RETURN result;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION approve_vendor_application TO authenticated;
GRANT EXECUTE ON FUNCTION approve_rider_application TO authenticated;
GRANT EXECUTE ON FUNCTION reject_application TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_products_admin TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users_admin TO authenticated;
GRANT EXECUTE ON FUNCTION send_system_notification TO authenticated;
GRANT EXECUTE ON FUNCTION get_platform_analytics TO authenticated;

-- Add missing columns to products table if they don't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'is_approved') THEN
    ALTER TABLE products ADD COLUMN is_approved BOOLEAN DEFAULT false;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'approved_by') THEN
    ALTER TABLE products ADD COLUMN approved_by UUID REFERENCES users(id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'approved_at') THEN
    ALTER TABLE products ADD COLUMN approved_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'rejection_reason') THEN
    ALTER TABLE products ADD COLUMN rejection_reason TEXT;
  END IF;
END
$$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_vendor_applications_status ON vendor_applications(status);
CREATE INDEX IF NOT EXISTS idx_rider_applications_status ON rider_applications(status);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_products_is_approved ON products(is_approved);
CREATE INDEX IF NOT EXISTS idx_reviews_is_approved ON reviews(is_approved);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_created_at ON notifications(user_id, created_at DESC);

-- Update RLS policies to allow admin access
CREATE POLICY "Admins can manage all vendor applications" ON vendor_applications
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage all rider applications" ON rider_applications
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

CREATE POLICY "Admins can manage all orders" ON orders
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can manage all notifications" ON notifications
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );