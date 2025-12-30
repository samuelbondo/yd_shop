-- =====================================================
-- COMPREHENSIVE SYSTEM TEST & VERIFICATION
-- =====================================================

-- Test 1: Verify admin payment settings exist
SELECT 
  key, 
  value->>'business_name' as business_name,
  value->>'momo_number' as momo_number,
  created_at
FROM system_settings 
WHERE key = 'admin_payment_settings';

-- Test 2: Verify product approval workflow
SELECT 
  p.id,
  p.name,
  p.vendor_id,
  p.is_approved,
  p.status,
  p.approved_by,
  p.approved_at,
  vp.business_name as vendor_name
FROM products p
LEFT JOIN vendor_profiles vp ON p.vendor_id = vp.id
ORDER BY p.created_at DESC
LIMIT 10;

-- Test 3: Check RLS policies are working
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'products'
ORDER BY policyname;

-- Test 4: Verify public products function works
SELECT * FROM get_public_products() LIMIT 5;

-- Test 5: Check admin product creation function
SELECT routine_name, routine_type, security_type
FROM information_schema.routines 
WHERE routine_name IN ('admin_create_product', 'get_public_products', 'approve_product');

-- Test 6: Verify product images with enhanced fields
SELECT 
  pi.id,
  pi.product_id,
  pi.image_url,
  pi.alt_text,
  pi.brand,
  pi.color,
  pi.type,
  pi.is_primary,
  p.name as product_name
FROM product_images pi
JOIN products p ON pi.product_id = p.id
WHERE pi.brand IS NOT NULL OR pi.color IS NOT NULL OR pi.type IS NOT NULL
LIMIT 5;

-- Test 7: Check vendor payment info is accessible
SELECT 
  vp.id,
  vp.business_name,
  vp.momo_number,
  vp.momo_name,
  vp.airtel_number,
  vp.airtel_name,
  vp.payment_instructions
FROM vendor_profiles vp
WHERE vp.is_verified = true
LIMIT 3;

-- Test 8: Verify approval workflow notifications
SELECT 
  n.id,
  n.user_id,
  n.type,
  n.title,
  n.message,
  n.data,
  n.created_at
FROM notifications n
WHERE n.type = 'system' 
  AND (n.title LIKE '%Product%' OR n.message LIKE '%product%')
ORDER BY n.created_at DESC
LIMIT 5;

-- Test 9: Check product visibility for different roles
-- This should show only approved products for public view
SELECT 
  COUNT(*) as total_products,
  COUNT(CASE WHEN is_approved = true THEN 1 END) as approved_products,
  COUNT(CASE WHEN is_approved = false THEN 1 END) as pending_products,
  COUNT(CASE WHEN vendor_id IS NULL THEN 1 END) as admin_products
FROM products;

-- Test 10: Verify database functions permissions
SELECT 
  p.proname as function_name,
  p.proacl as permissions,
  p.prosecdef as security_definer
FROM pg_proc p
WHERE p.proname IN ('admin_create_product', 'get_public_products', 'approve_product', 'reject_product');

-- =====================================================
-- EXPECTED RESULTS VERIFICATION
-- =====================================================

/*
Expected Results:

Test 1: Should return admin payment settings with business_name, momo_number
Test 2: Should show products with approval status and vendor info
Test 3: Should show RLS policies for products table
Test 4: Should return only approved, active products with stock > 0
Test 5: Should show all required functions exist
Test 6: Should show product images with brand, color, type fields
Test 7: Should show vendor payment information
Test 8: Should show product approval notifications
Test 9: Should show product counts by approval status
Test 10: Should show function permissions are properly set

If any test fails, the corresponding feature needs to be fixed.
*/