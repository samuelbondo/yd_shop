-- Debug script to test if products are loading correctly
-- Run this in Supabase SQL Editor to verify the fix

-- 1. Check if RLS policies are working
SELECT 'Testing product access...' as status;

-- 2. Test public product access (what the frontend calls)
SELECT 
  id, 
  name, 
  status, 
  is_approved, 
  vendor_id,
  created_at
FROM products 
WHERE status = 'active' 
AND (is_approved = true OR is_approved IS NULL)
ORDER BY created_at DESC;

-- 3. Check categories access
SELECT 'Testing category access...' as status;
SELECT id, name, slug FROM categories ORDER BY name;

-- 4. Check current RLS policies
SELECT 'Current RLS policies:' as status;
SELECT tablename, policyname, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('products', 'categories', 'users')
ORDER BY tablename, policyname;