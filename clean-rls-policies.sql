-- Clean RLS fix - remove conflicting policies and keep only essential ones
-- This will resolve the frontend display issue

-- Drop all conflicting product policies
DROP POLICY IF EXISTS "Admin can manage all products" ON products;
DROP POLICY IF EXISTS "Admins can manage all products" ON products;
DROP POLICY IF EXISTS "Admins can view all products" ON products;
DROP POLICY IF EXISTS "Public can read products" ON products;
DROP POLICY IF EXISTS "Public can view approved active products" ON products;
DROP POLICY IF EXISTS "Public can view approved products" ON products;
DROP POLICY IF EXISTS "Vendors can manage their products" ON products;
DROP POLICY IF EXISTS "Vendors can view their products" ON products;

-- Keep only the simple, non-recursive policies we created
-- products_public_read (allows all public reads)
-- products_vendor_insert (allows authenticated inserts)
-- products_vendor_update (allows vendor updates)
-- products_vendor_delete (allows vendor deletes)

-- Verify only our clean policies remain
SELECT 'Remaining product policies:' as status;
SELECT policyname, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename = 'products'
ORDER BY policyname;