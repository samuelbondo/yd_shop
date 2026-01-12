-- ============================================================
-- PRODUCTION-SAFE LOGIN FIX (IDEMPOTENT)
-- Fixes RLS-related login issues safely
-- Can be run multiple times without failure
-- ============================================================

-- STEP 1: Check current RLS status
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'users'
  AND schemaname = 'public';

-- ============================================================
-- STEP 2: TRANSACTION-WRAPPED RLS RESET
-- ============================================================
BEGIN;

-- Temporarily disable RLS (atomic, safe)
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies on public.users (guaranteed clean slate)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.users', pol.policyname);
  END LOOP;
END $$;

-- Re-enable RLS before commit
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

COMMIT;

-- ============================================================
-- STEP 3: CREATE PRODUCTION-SAFE RLS POLICIES
-- ============================================================

-- Allow user creation during signup (auth trigger compatible)
CREATE POLICY "Allow user signup"
ON public.users
FOR INSERT
WITH CHECK (auth.uid()::text = id::text);

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
ON public.users
FOR SELECT
USING (auth.uid()::text = id::text);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON public.users
FOR UPDATE
USING (auth.uid()::text = id::text)
WITH CHECK (auth.uid()::text = id::text);

-- Admins can read all users
CREATE POLICY "Admins can read all users"
ON public.users
FOR SELECT
USING (
  EXISTS (
    SELECT 1
    FROM public.users admin_check
    WHERE admin_check.id::text = auth.uid()::text
      AND admin_check.role = 'admin'
  )
);

-- Admins can update any user
CREATE POLICY "Admins can update users"
ON public.users
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.users admin_check
    WHERE admin_check.id::text = auth.uid()::text
      AND admin_check.role = 'admin'
  )
);

-- ============================================================
-- STEP 4: AUTH → USERS TRIGGER (SAFE & STANDARD)
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (
    id,
    email,
    full_name,
    role,
    is_active,
    email_verified,
    created_at,
    updated_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      split_part(NEW.email, '@', 1)
    ),
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
    true,
    (NEW.email_confirmed_at IS NOT NULL),
    NOW(),
    NOW()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger safely
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- STEP 5: PERFORMANCE INDEXES (SAFE)
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_users_email
  ON public.users(email);

CREATE INDEX IF NOT EXISTS idx_users_role
  ON public.users(role);

CREATE INDEX IF NOT EXISTS idx_users_is_active
  ON public.users(is_active);

-- ============================================================
-- STEP 6: VERIFICATION
-- ============================================================

-- Confirm RLS enabled and policy count
SELECT
  schemaname,
  tablename,
  rowsecurity,
  (
    SELECT COUNT(*)
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
  ) AS policy_count
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'users';

-- List all active policies
SELECT
  schemaname,
  tablename,
  policyname,
  cmd,
  permissive
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = 'users'
ORDER BY policyname;
