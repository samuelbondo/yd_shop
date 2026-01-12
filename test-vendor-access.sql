-- DIRECT DATABASE TEST - Run this to verify data and policies
-- This won't break your live app

-- 1. Test the exact query the frontend should use
SELECT 
  u.id,
  u.full_name,
  u.email,
  vp.id as vendor_profile_id
FROM users u
INNER JOIN vendor_profiles vp ON vp.user_id = u.id
WHERE u.role = 'vendor' 
  AND u.is_active = true
ORDER BY u.full_name;

-- 2. Test RLS policies by checking if admin can see users table
SELECT 
  id,
  email,
  full_name,
  role,
  is_active
FROM users 
WHERE role = 'vendor'
LIMIT 5;

-- 3. Test vendor_profiles access
SELECT 
  id,
  user_id,
  business_name,
  is_verified
FROM vendor_profiles
LIMIT 5;

-- 4. Check current user context
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role;

-- 5. Check if current user is admin
SELECT 
  u.id,
  u.email,
  u.role
FROM users u
WHERE u.id = auth.uid();

-- 6. FORCE FIX: Create a simple test function that returns vendor data
CREATE OR REPLACE FUNCTION get_vendors_for_admin()
RETURNS TABLE (
  user_id UUID,
  full_name TEXT,
  email TEXT,
  vendor_profile_id UUID
)
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Check if current user is admin
  IF NOT EXISTS (
    SELECT 1 FROM users 
    WHERE users.id = auth.uid() 
    AND users.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access denied. Admin only.';
  END IF;
  
  -- Return vendor data
  RETURN QUERY
  SELECT 
    u.id,
    u.full_name,
    u.email,
    vp.id
  FROM users u
  INNER JOIN vendor_profiles vp ON vp.user_id = u.id
  WHERE u.role = 'vendor' 
    AND u.is_active = true
  ORDER BY u.full_name;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_vendors_for_admin() TO authenticated;

-- 7. Test the new function
SELECT * FROM get_vendors_for_admin();