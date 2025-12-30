-- Fix infinite recursion in users table RLS policies
-- Run this in Supabase SQL Editor

-- Drop ALL existing policies on users table
DROP POLICY IF EXISTS "Users can read own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can insert own profile" ON users;
DROP POLICY IF EXISTS "Admin can read all users" ON users;
DROP POLICY IF EXISTS "Admin can update all users" ON users;
DROP POLICY IF EXISTS "Admin can insert users" ON users;
DROP POLICY IF EXISTS "Admin can delete users" ON users;
DROP POLICY IF EXISTS "Admins can read all users" ON users;
DROP POLICY IF EXISTS "Admins can update all users" ON users;
DROP POLICY IF EXISTS "Admins can insert users" ON users;

-- Create new safe policies using JWT claims
CREATE POLICY "users_select_own" ON users
FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON users
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "admin_select_all" ON users
FOR SELECT
USING (current_setting('request.jwt.claim.role', true) = 'admin');

CREATE POLICY "admin_update_all" ON users
FOR UPDATE
USING (current_setting('request.jwt.claim.role', true) = 'admin')
WITH CHECK (current_setting('request.jwt.claim.role', true) = 'admin');

CREATE POLICY "admin_insert_all" ON users
FOR INSERT
WITH CHECK (current_setting('request.jwt.claim.role', true) = 'admin');