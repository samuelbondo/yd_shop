-- ===============================
-- 1️⃣ Enable Row Level Security
-- ===============================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- ===============================
-- 2️⃣ Drop existing policies
-- ===============================
DROP POLICY IF EXISTS "Users can insert during signup" ON users;
DROP POLICY IF EXISTS "Users can read own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Admins can read all users" ON users;
DROP POLICY IF EXISTS "Allow all operations" ON users;

-- ===============================
-- 3️⃣ RLS Policies
-- ===============================

-- Users can read their own profile
CREATE POLICY "Users can read own data" ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own data" ON users
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Admins can read all users
CREATE POLICY "Admins can read all users" ON users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin'
    )
  );

-- ===============================
-- 4️⃣ Trigger Function
-- ===============================
-- Automatically insert a user into the users table after signup in auth
-- Supports optional full_name and dynamic role from user_metadata
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role text := COALESCE(NEW.raw_user_meta_data->>'role', 'customer');
  user_name text := COALESCE(NEW.raw_user_meta_data->>'full_name', '');
  user_phone text := COALESCE(NEW.raw_user_meta_data->>'phone', NULL);
BEGIN
  INSERT INTO public.users (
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
  VALUES (
    NEW.id,         -- match auth.uid()
    NEW.email,
    user_name,      -- optional full name
    user_phone,     -- optional phone
    user_role,      -- dynamic role from metadata, defaults to customer
    true,           -- active by default
    COALESCE(NEW.email_confirmed_at IS NOT NULL, false), -- reflects email verification
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING; -- prevent duplicates

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===============================
-- 5️⃣ Trigger Attachment
-- ===============================
DROP TRIGGER IF EXISTS insert_user_after_signup ON auth.users;
CREATE TRIGGER insert_user_after_signup
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_auth_user();