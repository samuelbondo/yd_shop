-- Clean up user data inconsistencies
-- Run this in Supabase SQL Editor

-- 1. Create missing user profiles for auth users
INSERT INTO users (id, email, full_name, phone, role, is_active, email_verified, created_at, updated_at)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', 'User'),
  au.raw_user_meta_data->>'phone',
  COALESCE(au.raw_user_meta_data->>'role', 'customer'),
  true,
  au.email_confirmed_at IS NOT NULL,
  au.created_at,
  au.updated_at
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE u.id IS NULL 
  AND au.deleted_at IS NULL
  AND au.email IS NOT NULL;

-- 2. Update email verification status
UPDATE users 
SET email_verified = true, updated_at = NOW()
WHERE id IN (
  SELECT u.id 
  FROM users u
  JOIN auth.users au ON u.id = au.id
  WHERE au.email_confirmed_at IS NOT NULL 
    AND u.email_verified = false
);

-- 3. Clean up test accounts (optional - remove if you want to keep them)
-- DELETE FROM auth.users WHERE email LIKE '%@example.com';
-- DELETE FROM users WHERE email LIKE '%@example.com';

-- 4. Update user roles from auth metadata
UPDATE users 
SET role = au.raw_user_meta_data->>'role', updated_at = NOW()
FROM auth.users au
WHERE users.id = au.id 
  AND au.raw_user_meta_data->>'role' IS NOT NULL
  AND users.role != au.raw_user_meta_data->>'role';

-- 5. Verify data consistency
SELECT 
  'Missing in users table' as issue,
  COUNT(*) as count
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE u.id IS NULL AND au.deleted_at IS NULL

UNION ALL

SELECT 
  'Email verification mismatch' as issue,
  COUNT(*) as count
FROM users u
JOIN auth.users au ON u.id = au.id
WHERE (au.email_confirmed_at IS NOT NULL) != u.email_verified;