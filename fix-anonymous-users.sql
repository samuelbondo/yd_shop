-- Fix for Anonymous Users Issue
-- Run this in Supabase SQL Editor

-- 1. Update users with missing full_name using email prefix
UPDATE users 
SET full_name = COALESCE(
  NULLIF(full_name, ''),
  SPLIT_PART(email, '@', 1)
)
WHERE full_name IS NULL OR full_name = '' OR full_name = 'Anonymous';

-- 2. Ensure the get_all_users_admin function returns all necessary fields
CREATE OR REPLACE FUNCTION get_all_users_admin()
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  phone text,
  role text,
  is_active boolean,
  email_verified boolean,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.email,
    COALESCE(NULLIF(u.full_name, ''), SPLIT_PART(u.email, '@', 1)) as full_name,
    u.phone,
    u.role,
    u.is_active,
    u.email_verified,
    u.created_at,
    u.updated_at
  FROM users u
  ORDER BY u.created_at DESC;
END;
$$;

-- 3. Create trigger to ensure new users get proper full_name
CREATE OR REPLACE FUNCTION ensure_user_full_name()
RETURNS TRIGGER AS $$
BEGIN
  -- If full_name is empty or null, use email prefix
  IF NEW.full_name IS NULL OR NEW.full_name = '' THEN
    NEW.full_name := SPLIT_PART(NEW.email, '@', 1);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_ensure_user_full_name ON users;

-- Create the trigger
CREATE TRIGGER trigger_ensure_user_full_name
  BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION ensure_user_full_name();

-- 4. Verify the fix
SELECT 
  id,
  email,
  full_name,
  role,
  created_at
FROM users 
WHERE full_name IS NULL OR full_name = '' OR full_name = 'Anonymous'
LIMIT 10;