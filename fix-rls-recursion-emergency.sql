-- EMERGENCY FIX: Infinite recursion in users table RLS policies
-- Run this IMMEDIATELY in your Supabase SQL Editor

-- Step 1: Disable RLS temporarily to break the recursion
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop ALL existing policies that might be causing recursion
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Admins can manage all users" ON users;
DROP POLICY IF EXISTS "Admins can read all users" ON users;
DROP POLICY IF EXISTS "Admins can update users" ON users;
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON users;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON users;
DROP POLICY IF EXISTS "users_select_own" ON users;
DROP POLICY IF EXISTS "users_update_own" ON users;
DROP POLICY IF EXISTS "admin_select_all" ON users;
DROP POLICY IF EXISTS "admin_update_all" ON users;
DROP POLICY IF EXISTS "admin_insert_all" ON users;
DROP POLICY IF EXISTS "Users can read own data" ON users;
DROP POLICY IF EXISTS "Users can update own data" ON users;
DROP POLICY IF EXISTS "Users can insert during signup" ON users;
DROP POLICY IF EXISTS "Allow signup" ON users;
DROP POLICY IF EXISTS "Users read own profile" ON users;
DROP POLICY IF EXISTS "Users update own profile" ON users;
DROP POLICY IF EXISTS "users_own_profile" ON users;
DROP POLICY IF EXISTS "service_role_bypass" ON users;

-- Step 3: Create SAFE, non-recursive policies
-- Use auth.jwt() to check roles instead of querying auth.users table

CREATE POLICY "users_select_policy" ON users
FOR SELECT USING (
  auth.uid() = id OR
  auth.jwt() ->> 'role' = 'admin' OR
  auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
);

CREATE POLICY "users_update_policy" ON users
FOR UPDATE USING (
  auth.uid() = id OR
  auth.jwt() ->> 'role' = 'admin' OR
  auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
);

CREATE POLICY "users_insert_policy" ON users
FOR INSERT WITH CHECK (
  auth.uid() = id OR
  auth.jwt() ->> 'role' = 'admin' OR
  auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
);

-- Step 4: Re-enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Step 5: Verify the fix
SELECT
  'RLS Status Check' as check_type,
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE tablename = 'users' AND schemaname = 'public';

-- Check current policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'users'
ORDER BY policyname;
