-- Performance Optimization Script for YD Shop
-- Run this in your Supabase SQL Editor to improve performance

-- 1. Add missing indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_email_verified ON users(email_verified);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_vendor_id ON orders(vendor_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);

CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);

CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_vendor_id ON products(vendor_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_is_approved ON products(is_approved);

CREATE INDEX IF NOT EXISTS idx_vendor_applications_status ON vendor_applications(status);
CREATE INDEX IF NOT EXISTS idx_rider_applications_status ON rider_applications(status);

-- 2. Create optimized admin analytics function
CREATE OR REPLACE FUNCTION get_admin_analytics()
RETURNS JSON
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (
    SELECT 1 FROM users 
    WHERE users.id::text = auth.uid()::text 
    AND users.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access denied. Admin role required.';
  END IF;
  
  -- Get all analytics in one optimized query
  SELECT json_build_object(
    'totalUsers', (SELECT COUNT(*) FROM users),
    'totalVendors', (SELECT COUNT(*) FROM users WHERE role = 'vendor'),
    'totalRiders', (SELECT COUNT(*) FROM users WHERE role = 'rider'),
    'totalCustomers', (SELECT COUNT(*) FROM users WHERE role = 'customer'),
    'totalOrders', (SELECT COUNT(*) FROM orders),
    'totalRevenue', (SELECT COALESCE(SUM(total), 0) FROM orders),
    'pendingPayments', (SELECT COUNT(*) FROM payments WHERE status IN ('uploaded', 'pending')),
    'pendingVendorApps', (SELECT COUNT(*) FROM vendor_applications WHERE status = 'pending'),
    'pendingRiderApps', (SELECT COUNT(*) FROM rider_applications WHERE status = 'pending'),
    'totalProducts', (SELECT COUNT(*) FROM products),
    'activeDeliveries', (SELECT COUNT(*) FROM orders WHERE status IN ('out_for_delivery', 'ready_for_pickup')),
    'recentUsers', (
      SELECT json_agg(
        json_build_object(
          'id', id,
          'full_name', full_name,
          'email', email,
          'role', role,
          'created_at', created_at
        )
      )
      FROM (
        SELECT id, full_name, email, role, created_at
        FROM users 
        ORDER BY created_at DESC 
        LIMIT 10
      ) recent
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- 3. Create function to get user counts by role efficiently
CREATE OR REPLACE FUNCTION get_user_counts_by_role()
RETURNS TABLE (
  role TEXT,
  count BIGINT,
  active_count BIGINT
)
SECURITY DEFINER
AS $$
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (
    SELECT 1 FROM users 
    WHERE users.id::text = auth.uid()::text 
    AND users.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access denied. Admin role required.';
  END IF;
  
  RETURN QUERY
  SELECT 
    u.role,
    COUNT(*) as count,
    COUNT(*) FILTER (WHERE u.is_active = true) as active_count
  FROM users u
  GROUP BY u.role
  ORDER BY u.role;
END;
$$ LANGUAGE plpgsql;

-- 4. Optimize RLS policies for better performance
-- Update users policies to be more efficient
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;

CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (
    auth.uid()::text = id::text 
    OR EXISTS (
      SELECT 1 FROM users admin_check 
      WHERE admin_check.id::text = auth.uid()::text 
      AND admin_check.role = 'admin'
    )
  );

-- 5. Grant permissions
GRANT EXECUTE ON FUNCTION get_admin_analytics() TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_counts_by_role() TO authenticated;

-- 6. Analyze tables for better query planning
ANALYZE users;
ANALYZE orders;
ANALYZE products;
ANALYZE payments;
ANALYZE vendor_applications;
ANALYZE rider_applications;