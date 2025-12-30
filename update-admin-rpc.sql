-- Drop and recreate RPC function with correct return type
DROP FUNCTION IF EXISTS get_all_users_admin();

-- Create RPC function to get all users for admin (bypasses RLS)
CREATE OR REPLACE FUNCTION get_all_users_admin()
RETURNS TABLE (
  id UUID,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  role TEXT,
  email_verified BOOLEAN,
  is_active BOOLEAN,
  password_set_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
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
  
  -- Return all users (bypasses RLS)
  RETURN QUERY
  SELECT 
    u.id,
    u.email,
    u.full_name,
    u.phone,
    u.avatar_url,
    u.role,
    u.email_verified,
    u.is_active,
    u.password_set_at,
    u.created_at,
    u.updated_at
  FROM users u
  ORDER BY u.created_at DESC;
END;
$$;