-- CRITICAL SECURITY FIX - Replace dangerous emergency RLS policy
-- Run this IMMEDIATELY in Supabase SQL editor

-- Ensure RLS is enabled
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rider_applications ENABLE ROW LEVEL SECURITY;

-- REMOVE the dangerous emergency policy
DROP POLICY IF EXISTS "Safe user access" ON public.users;

-- Users can read ONLY their own profile
CREATE POLICY "Users can read own profile"
ON public.users
FOR SELECT
USING (auth.uid() = id);

-- Users can update ONLY their own profile
CREATE POLICY "Users can update own profile"
ON public.users
FOR UPDATE
USING (auth.uid() = id);

-- Allow profile creation only for self
CREATE POLICY "Allow user creation"
ON public.users
FOR INSERT
WITH CHECK (auth.uid() = id);

-- Secure vendor profiles
DROP POLICY IF EXISTS "Vendor can access own profile" ON vendor_profiles;
CREATE POLICY "Vendor can access own profile"
ON vendor_profiles
FOR ALL
USING (auth.uid() = user_id);

-- Secure rider profiles
DROP POLICY IF EXISTS "Rider can access own profile" ON rider_profiles;
CREATE POLICY "Rider can access own profile"
ON rider_profiles
FOR ALL
USING (auth.uid() = user_id);

-- Vendor applications - users can view their own, admins can view all
DROP POLICY IF EXISTS "Vendor applications access" ON vendor_applications;
CREATE POLICY "Vendor applications access"
ON vendor_applications
FOR SELECT
USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Rider applications - users can view their own, admins can view all
DROP POLICY IF EXISTS "Rider applications access" ON rider_applications;
CREATE POLICY "Rider applications access"
ON rider_applications
FOR SELECT
USING (
  auth.uid() = user_id OR 
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Allow application creation for authenticated users
CREATE POLICY "Allow vendor application creation"
ON vendor_applications
FOR INSERT
WITH CHECK (true); -- Allow anyone to submit applications

CREATE POLICY "Allow rider application creation"
ON rider_applications
FOR INSERT
WITH CHECK (true); -- Allow anyone to submit applications