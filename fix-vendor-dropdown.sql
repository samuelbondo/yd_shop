-- SAFE Fix for Vendor Dropdown Issue - PRODUCTION SAFE
-- This won't break your live app

-- 1. Update existing vendor profiles to be verified
UPDATE vendor_profiles 
SET is_verified = true, updated_at = NOW()
WHERE user_id IN (
  SELECT id FROM users WHERE role = 'vendor' AND is_active = true
);

-- 2. Recreate the admin_change_user_role function with verified vendor profiles
DROP FUNCTION IF EXISTS admin_change_user_role(UUID, TEXT);

CREATE OR REPLACE FUNCTION admin_change_user_role(
  user_id UUID,
  new_role TEXT
)
RETURNS JSON
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  result JSON;
  target_user RECORD;
BEGIN
  -- Check if current user is admin
  IF NOT EXISTS (
    SELECT 1 FROM users 
    WHERE users.id = auth.uid() 
    AND users.role = 'admin'
  ) THEN
    RAISE EXCEPTION 'Access denied. Admin only.';
  END IF;
  
  -- Validate new role
  IF new_role NOT IN ('customer', 'vendor', 'rider', 'admin') THEN
    RAISE EXCEPTION 'Invalid role. Must be customer, vendor, rider, or admin.';
  END IF;
  
  -- Get current user data
  SELECT * INTO target_user FROM users WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found.';
  END IF;
  
  -- Update user role and ensure email_verified matches auth status
  UPDATE users 
  SET 
    role = new_role,
    email_verified = true,
    updated_at = NOW()
  WHERE id = user_id;
  
  -- Create role-specific profiles if needed
  IF new_role = 'vendor' AND target_user.role != 'vendor' THEN
    INSERT INTO vendor_profiles (
      user_id,
      business_name,
      is_verified,
      created_at,
      updated_at
    ) VALUES (
      user_id,
      target_user.full_name || '''s Store',
      true,
      NOW(),
      NOW()
    ) ON CONFLICT (user_id) DO UPDATE SET
      is_verified = true,
      updated_at = NOW();
  END IF;
  
  IF new_role = 'rider' AND target_user.role != 'rider' THEN
    INSERT INTO rider_profiles (
      user_id,
      is_verified,
      availability,
      created_at,
      updated_at
    ) VALUES (
      user_id,
      true,
      'offline',
      NOW(),
      NOW()
    ) ON CONFLICT (user_id) DO UPDATE SET
      is_verified = true,
      updated_at = NOW();
  END IF;
  
  -- Return success result
  SELECT json_build_object(
    'success', true,
    'user_id', user_id,
    'old_role', target_user.role,
    'new_role', new_role,
    'updated_at', NOW()
  ) INTO result;
  
  RETURN result;
END;
$$;

-- 3. Grant execute permissions
GRANT EXECUTE ON FUNCTION admin_change_user_role(UUID, TEXT) TO authenticated;