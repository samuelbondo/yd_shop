-- SAFE Fix for Role Change Login Issue
-- This won't break your live app

-- 1. Create the missing admin_change_user_role function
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
  
  -- Update user role
  UPDATE users 
  SET 
    role = new_role,
    updated_at = NOW()
  WHERE id = user_id;
  
  -- Create role-specific profiles if needed
  IF new_role = 'vendor' AND target_user.role != 'vendor' THEN
    -- Create vendor profile if doesn't exist
    INSERT INTO vendor_profiles (
      user_id,
      business_name,
      is_verified,
      created_at,
      updated_at
    ) VALUES (
      user_id,
      target_user.full_name || '''s Store',
      false,
      NOW(),
      NOW()
    ) ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  IF new_role = 'rider' AND target_user.role != 'rider' THEN
    -- Create rider profile if doesn't exist
    INSERT INTO rider_profiles (
      user_id,
      is_verified,
      availability,
      created_at,
      updated_at
    ) VALUES (
      user_id,
      false,
      'offline',
      NOW(),
      NOW()
    ) ON CONFLICT (user_id) DO NOTHING;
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

-- 2. Create function to refresh user session after role change
CREATE OR REPLACE FUNCTION refresh_user_session_after_role_change(
  user_id UUID
)
RETURNS JSON
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
DECLARE
  user_data RECORD;
  result JSON;
BEGIN
  -- Get updated user data
  SELECT 
    id,
    email,
    full_name,
    phone,
    avatar_url,
    role,
    email_verified,
    is_active,
    created_at,
    updated_at
  INTO user_data
  FROM users 
  WHERE id = user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found.';
  END IF;
  
  -- Return updated user data for frontend
  SELECT json_build_object(
    'id', user_data.id,
    'email', user_data.email,
    'full_name', user_data.full_name,
    'phone', user_data.phone,
    'avatar_url', user_data.avatar_url,
    'role', user_data.role,
    'email_verified', user_data.email_verified,
    'is_active', user_data.is_active,
    'created_at', user_data.created_at,
    'updated_at', user_data.updated_at
  ) INTO result;
  
  RETURN result;
END;
$$;

-- 3. Grant execute permissions
GRANT EXECUTE ON FUNCTION admin_change_user_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION refresh_user_session_after_role_change(UUID) TO authenticated;

-- 4. Test the function (optional - remove if not needed)
-- SELECT admin_change_user_role('test-user-id', 'vendor');