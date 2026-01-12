-- DIAGNOSE VENDOR PRODUCT ASSIGNMENT ISSUE
-- This won't break your live app

-- 1. Check the product you just assigned
SELECT 
  p.id,
  p.name,
  p.vendor_id,
  p.status,
  p.is_approved,
  vp.user_id as vendor_user_id,
  u.full_name as vendor_name,
  u.email as vendor_email
FROM products p
LEFT JOIN vendor_profiles vp ON p.vendor_id = vp.id
LEFT JOIN users u ON vp.user_id = u.id
WHERE p.vendor_id IS NOT NULL
ORDER BY p.updated_at DESC
LIMIT 5;

-- 2. Check vendor profile for youngdevsinfo
SELECT 
  vp.id as vendor_profile_id,
  vp.user_id,
  u.full_name,
  u.email,
  u.role
FROM vendor_profiles vp
JOIN users u ON vp.user_id = u.id
WHERE u.email = 'youngdevsinfo@gmail.com';

-- 3. Check what the vendor dashboard query should return
SELECT 
  p.id,
  p.name,
  p.vendor_id,
  p.status,
  p.is_approved
FROM products p
JOIN vendor_profiles vp ON p.vendor_id = vp.id
WHERE vp.user_id = 'ecd65432-77a0-497e-989e-7db36fc28ecc'  -- youngdevsinfo user_id
ORDER BY p.created_at DESC;