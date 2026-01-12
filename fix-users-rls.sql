-- CRITICAL: Run this FIRST before the account system
-- This fixes the "permission denied for table users" error

-- Enable RLS on users table
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can read own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Allow user creation" ON users;

-- Users can read ONLY their own profile
CREATE POLICY "Users can read own profile"
ON users
FOR SELECT
USING (auth.uid() = id);

-- Users can update ONLY their own profile
CREATE POLICY "Users can update own profile"
ON users
FOR UPDATE
USING (auth.uid() = id);

-- Allow profile creation only for self
CREATE POLICY "Allow user creation"
ON users
FOR INSERT
WITH CHECK (auth.uid() = id);