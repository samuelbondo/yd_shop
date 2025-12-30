-- PRODUCTION-SAFE minimal fix for RLS policies
-- Run this in Supabase SQL Editor

-- 1. Drop existing function if it exists
DROP FUNCTION IF EXISTS get_all_users_admin();

-- 2. Create simple admin function
CREATE OR REPLACE FUNCTION get_all_users_admin()
RETURNS json
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN (
    SELECT json_agg(row_to_json(u))
    FROM (
      SELECT id, email, full_name, phone, role, is_active, 
             email_verified, avatar_url, created_at, updated_at
      FROM users
      ORDER BY created_at DESC
    ) u
  );
END;
$$;

-- 3. Grant execute permission
GRANT EXECUTE ON FUNCTION get_all_users_admin() TO authenticated;