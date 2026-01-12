-- EXACT Database Functions from Web Project for Flutter Admin Dashboard
-- These are the ONLY functions used in the web project

-- Function to update order status with history tracking (from admin-functions.sql)
CREATE OR REPLACE FUNCTION update_order_status(
  order_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  -- Update the order status
  UPDATE orders 
  SET 
    status = new_status,
    updated_at = NOW()
  WHERE id = order_id;
  
  -- Insert into order history (if table exists)
  INSERT INTO order_history (order_id, status, notes, created_at)
  VALUES (order_id, new_status, notes, NOW())
  ON CONFLICT DO NOTHING;
  
  -- Update delivery tracking if status is delivery-related
  IF new_status IN ('out_for_delivery', 'delivered') THEN
    INSERT INTO delivery_tracking (order_id, status, created_at)
    VALUES (order_id, new_status, NOW())
    ON CONFLICT (order_id) DO UPDATE SET
      status = new_status,
      updated_at = NOW();
  END IF;
  
  -- If delivered, update delivered_at timestamp
  IF new_status = 'delivered' THEN
    UPDATE orders 
    SET delivered_at = NOW()
    WHERE id = order_id;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to approve vendor application (from admin-functions.sql)
CREATE OR REPLACE FUNCTION approve_vendor_application(
  application_id UUID,
  admin_id UUID
)
RETURNS VOID AS $$
DECLARE
  app_record RECORD;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM vendor_applications
  WHERE id = application_id;
  
  -- Update application status
  UPDATE vendor_applications
  SET 
    status = 'approved',
    reviewed_by = admin_id,
    reviewed_at = NOW()
  WHERE id = application_id;
  
  -- Create vendor profile
  INSERT INTO vendor_profiles (
    user_id,
    business_name,
    business_description,
    location_id,
    address,
    momo_number,
    momo_name,
    is_verified
  ) VALUES (
    app_record.user_id,
    app_record.business_name,
    app_record.business_description,
    app_record.location_id,
    app_record.address,
    app_record.momo_number,
    app_record.momo_name,
    true
  );
  
  -- Update user role
  UPDATE users
  SET role = 'vendor'
  WHERE id = app_record.user_id;
  
  -- Create notification
  PERFORM create_notification(
    app_record.user_id,
    'system',
    'Vendor Application Approved',
    'Congratulations! Your vendor application has been approved. You can now start selling on our platform.',
    json_build_object('application_id', application_id)
  );
END;
$$ LANGUAGE plpgsql;

-- Function to approve rider application (from admin-functions.sql)
CREATE OR REPLACE FUNCTION approve_rider_application(
  application_id UUID,
  admin_id UUID
)
RETURNS VOID AS $$
DECLARE
  app_record RECORD;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM rider_applications
  WHERE id = application_id;
  
  -- Update application status
  UPDATE rider_applications
  SET 
    status = 'approved',
    reviewed_by = admin_id,
    reviewed_at = NOW()
  WHERE id = application_id;
  
  -- Create rider profile
  INSERT INTO rider_profiles (
    user_id,
    vehicle_type,
    vehicle_plate,
    license_number,
    location_id,
    is_verified,
    availability
  ) VALUES (
    app_record.user_id,
    app_record.vehicle_type,
    app_record.vehicle_plate,
    app_record.license_url,
    app_record.location_id,
    true,
    'offline'
  );
  
  -- Update user role
  UPDATE users
  SET role = 'rider'
  WHERE id = app_record.user_id;
  
  -- Create notification
  PERFORM create_notification(
    app_record.user_id,
    'system',
    'Rider Application Approved',
    'Congratulations! Your rider application has been approved. You can now start accepting delivery requests.',
    json_build_object('application_id', application_id)
  );
END;
$$ LANGUAGE plpgsql;

-- Function to create notification (from admin-functions.sql)
CREATE OR REPLACE FUNCTION create_notification(
  user_id UUID,
  notification_type TEXT,
  title TEXT,
  message TEXT,
  data JSON DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO notifications (user_id, type, title, message, data, created_at)
  VALUES (user_id, notification_type, title, message, data, NOW())
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get all users for admin (from UserService.ts)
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

-- Function to change user role (from UserService.ts)
CREATE OR REPLACE FUNCTION admin_change_user_role(
  user_id UUID,
  new_role TEXT
)
RETURNS VOID AS $$
BEGIN
  UPDATE users
  SET 
    role = new_role,
    updated_at = NOW()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create order history table if it doesn't exist (from admin-functions.sql)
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
CREATE POLICY "Users can view order history" ON order_history
  FOR SELECT USING (order_id IN (
    SELECT id FROM orders WHERE 
      user_id::text = auth.uid()::text OR
      vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
      rider_id IN (SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text) OR
      EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  ));

CREATE POLICY "System can insert order history" ON order_history
  FOR INSERT WITH CHECK (true);

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION update_order_status(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION approve_vendor_application(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION approve_rider_application(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION create_notification(UUID, TEXT, TEXT, TEXT, JSON) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_change_user_role(UUID, TEXT) TO authenticated;