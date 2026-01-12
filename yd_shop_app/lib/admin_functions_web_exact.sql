-- EXACT Database Functions from Web Project for Flutter Admin Dashboard
-- These mirror the EXACT functions used in the web AdminDashboard.tsx

-- Function to get all users for admin (EXACT from web UserService.getAllUsers())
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

-- Function to change user role (EXACT from web UserService.changeUserRole())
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

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_all_users_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION admin_change_user_role(UUID, TEXT) TO authenticated;