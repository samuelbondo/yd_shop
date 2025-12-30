-- Quick diagnostic to check if frontend can access data
-- Run this in Supabase SQL Editor to verify data access

-- Check if products are accessible
SELECT 'Products check:' as test;
SELECT COUNT(*) as product_count FROM products;

-- Check if categories are accessible  
SELECT 'Categories check:' as test;
SELECT COUNT(*) as category_count FROM categories;

-- Check RLS policies are working
SELECT 'RLS policies check:' as test;
SELECT tablename, policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('products', 'categories')
AND cmd = 'SELECT'
ORDER BY tablename;

-- Test a simple product query (what frontend calls)
SELECT 'Frontend query test:' as test;
SELECT id, name, status, is_approved 
FROM products 
WHERE status = 'active' 
LIMIT 3;