-- Final fix: Clean up categories RLS policies causing infinite recursion
-- This will resolve the remaining frontend errors

-- Drop problematic category policies that reference users table
DROP POLICY IF EXISTS "Admins can manage categories" ON categories;
DROP POLICY IF EXISTS "Anyone can view categories" ON categories;

-- Keep only the simple public read policy
-- categories_public_read already exists with qual: "true"

-- Verify clean policies
SELECT 'Categories policies after cleanup:' as status;
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'categories'
ORDER BY policyname;