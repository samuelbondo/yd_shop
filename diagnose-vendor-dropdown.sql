-- DIAGNOSTIC QUERIES - Run these to check vendor data
-- This won't break your live app

-- 1. Check users with vendor role
SELECT 
  id,
  email,
  full_name,
  role,
  is_active,
  email_verified
FROM users 
WHERE role = 'vendor'
ORDER BY full_name;

-- 2. Check vendor_profiles table
SELECT 
  vp.id as vendor_profile_id,
  vp.user_id,
  vp.business_name,
  vp.is_verified,
  u.full_name,
  u.email,
  u.role
FROM vendor_profiles vp
JOIN users u ON vp.user_id = u.id
ORDER BY u.full_name;

-- 3. Check the exact query that frontend uses
SELECT 
  u.id,
  u.full_name,
  u.email,
  vp.id as vendor_profile_id
FROM users u
INNER JOIN vendor_profiles vp ON vp.user_id = u.id
WHERE u.role = 'vendor' 
  AND u.is_active = true
ORDER BY u.full_name;

-- 4. If no results above, create missing vendor profile
-- (Only run this if query 3 returns no results)
-- INSERT INTO vendor_profiles (
--   user_id,
--   business_name,
--   is_verified,
--   created_at,
--   updated_at
-- )
-- SELECT 
--   id,
--   full_name || '''s Store',
--   true,
--   NOW(),
--   NOW()
-- FROM users 
-- WHERE role = 'vendor' 
--   AND is_active = true
--   AND id NOT IN (SELECT user_id FROM vendor_profiles WHERE user_id IS NOT NULL);