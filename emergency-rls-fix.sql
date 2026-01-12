-- EMERGENCY FIX: RLS Infinite Recursion
-- Run this IMMEDIATELY in Supabase SQL editor

-- Drop ALL conflicting policies on users table
DROP POLICY IF EXISTS "Admin read all users" ON users;
DROP POLICY IF EXISTS "Allow user creation" ON users;
DROP POLICY IF EXISTS "Allow user signup" ON users;
DROP POLICY IF EXISTS "Users can read own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users read own profile" ON users;
DROP POLICY IF EXISTS "Users update own profile" ON users;
DROP POLICY IF EXISTS "users_insert_policy" ON users;
DROP POLICY IF EXISTS "users_select_policy" ON users;
DROP POLICY IF EXISTS "users_update_policy" ON users;

-- Create simple, non-recursive policies
CREATE POLICY "users_select_simple" ON users
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_insert_simple" ON users
FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_simple" ON users
FOR UPDATE USING (auth.uid() = id);

-- Fix products table RLS (if needed)
DROP POLICY IF EXISTS "Anyone can view active products" ON products;
CREATE POLICY "Anyone can view active products" ON products
FOR SELECT USING (status = 'active' AND is_approved = true);