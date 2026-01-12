-- Admin RPC Functions (matching web project)
CREATE OR REPLACE FUNCTION admin_change_user_role(user_id UUID, new_role TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  -- Check if current user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;
  
  -- Update user role
  UPDATE users SET role = new_role, updated_at = NOW() WHERE id = user_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_all_users_admin()
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  -- Check if current user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RAISE EXCEPTION 'Access denied: Admin role required';
  END IF;
  
  -- Get all users
  SELECT json_agg(
    json_build_object(
      'id', id,
      'email', email,
      'full_name', full_name,
      'role', role,
      'phone', phone,
      'avatar_url', avatar_url,
      'created_at', created_at,
      'updated_at', updated_at
    )
  ) INTO result
  FROM users
  ORDER BY created_at DESC;
  
  RETURN COALESCE(result, '[]'::json);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant admin function permissions
GRANT EXECUTE ON FUNCTION admin_change_user_role TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users_admin TO authenticated;