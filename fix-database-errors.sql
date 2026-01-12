-- COMPREHENSIVE DATABASE FIX FOR USER SYNC AND RLS ISSUES
-- Run this in your Supabase SQL Editor to fix all the reported errors

-- =====================================================
-- PART 1: FIX RLS POLICY RECURSION
-- =====================================================

-- Drop all existing problematic policies on users table
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can manage all users" ON users;
DROP POLICY IF EXISTS "Public can view active users" ON users;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON users;

-- Create simple, non-recursive policies
CREATE POLICY "Users can view own profile" ON users
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON users
FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can manage all users" ON users
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- Enable RLS (in case it was disabled)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- PART 2: FIX SYSTEM SETTINGS POLICIES
-- =====================================================

DROP POLICY IF EXISTS "Admins can manage settings" ON system_settings;
DROP POLICY IF EXISTS "Anyone can read settings" ON system_settings;

CREATE POLICY "Anyone can read settings" ON system_settings
FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can manage settings" ON system_settings
FOR ALL TO authenticated USING (
  EXISTS (
    SELECT 1 FROM auth.users
    WHERE auth.users.id = auth.uid()
    AND auth.users.raw_user_meta_data->>'role' = 'admin'
  )
);

-- =====================================================
-- PART 3: ENSURE USER SYNC TRIGGERS ARE IN PLACE
-- =====================================================

-- Function to sync user profile on auth changes
CREATE OR REPLACE FUNCTION sync_user_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT (new user signup)
  IF TG_OP = 'INSERT' THEN
    INSERT INTO users (
      id,
      email,
      full_name,
      phone,
      role,
      is_active,
      email_verified,
      created_at,
      updated_at
    ) VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
      NEW.raw_user_meta_data->>'phone',
      COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
      true,
      NEW.email_confirmed_at IS NOT NULL,
      NEW.created_at,
      NEW.updated_at
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, users.full_name),
      phone = COALESCE(EXCLUDED.phone, users.phone),
      email_verified = EXCLUDED.email_verified,
      updated_at = NOW();

    RETURN NEW;
  END IF;

  -- Handle UPDATE (profile changes, email verification, etc.)
  IF TG_OP = 'UPDATE' THEN
    UPDATE users SET
      email = NEW.email,
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', users.full_name),
      phone = COALESCE(NEW.raw_user_meta_data->>'phone', users.phone),
      role = COALESCE(NEW.raw_user_meta_data->>'role', users.role),
      email_verified = NEW.email_confirmed_at IS NOT NULL,
      updated_at = NOW()
    WHERE id = NEW.id;

    RETURN NEW;
  END IF;

  -- Handle DELETE (user deletion)
  IF TG_OP = 'DELETE' THEN
    UPDATE users SET
      is_active = false,
      updated_at = NOW()
    WHERE id = OLD.id;

    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to sync auth metadata when users table changes
CREATE OR REPLACE FUNCTION sync_auth_metadata()
RETURNS TRIGGER AS $$
BEGIN
  -- Update auth.users metadata when users table changes
  UPDATE auth.users SET
    raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) ||
    jsonb_build_object(
      'full_name', NEW.full_name,
      'phone', NEW.phone,
      'role', NEW.role,
      'email_verified', NEW.email_verified,
      'phone_verified', false
    ),
    updated_at = NOW()
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers for automatic sync
DROP TRIGGER IF EXISTS trigger_sync_user_profile ON auth.users;
CREATE TRIGGER trigger_sync_user_profile
  AFTER INSERT OR UPDATE OR DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_user_profile();

DROP TRIGGER IF EXISTS trigger_sync_auth_metadata ON users;
CREATE TRIGGER trigger_sync_auth_metadata
  AFTER UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION sync_auth_metadata();

-- =====================================================
-- PART 4: SYNC EXISTING AUTH.USERS TO PUBLIC.USERS
-- =====================================================

-- Insert any missing users from auth.users into public.users
INSERT INTO users (
  id,
  email,
  full_name,
  phone,
  role,
  is_active,
  email_verified,
  created_at,
  updated_at
)
SELECT
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', 'User'),
  au.raw_user_meta_data->>'phone',
  COALESCE(au.raw_user_meta_data->>'role', 'customer'),
  true,
  au.email_confirmed_at IS NOT NULL,
  au.created_at,
  au.updated_at
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE u.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- =====================================================
-- PART 5: FIX CART RLS POLICIES (IF NEEDED)
-- =====================================================

-- Ensure carts table has proper policies
DROP POLICY IF EXISTS "Users can view own cart" ON carts;
DROP POLICY IF EXISTS "Users can manage own cart" ON carts;

CREATE POLICY "Users can view own cart" ON carts
FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own cart" ON carts
FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- PART 6: VERIFICATION QUERIES
-- =====================================================

-- Check that all auth.users have corresponding users entries
SELECT
  'Users sync check' as check_name,
  COUNT(*) as total_auth_users,
  COUNT(u.id) as synced_users,
  COUNT(*) - COUNT(u.id) as missing_users
FROM auth.users au
LEFT JOIN users u ON au.id = u.id;

-- Check for any RLS policy issues
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE schemaname = 'public'
AND tablename = 'users'
ORDER BY tablename, policyname;
