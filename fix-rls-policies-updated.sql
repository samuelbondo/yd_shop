-- Fix RLS policy recursion issue - Updated
-- Run this in your Supabase SQL Editor

-- Drop ALL existing policies on users table
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'users') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON users';
    END LOOP;
END $$;

-- Create simple, non-recursive policies
CREATE POLICY "Users can view own profile" ON users
FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Service role can manage all users" ON users
FOR ALL TO service_role USING (true);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Fix system_settings table policies
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'system_settings') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON system_settings';
    END LOOP;
END $$;

CREATE POLICY "Anyone can read settings" ON system_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Service role can manage settings" ON system_settings FOR ALL TO service_role USING (true);