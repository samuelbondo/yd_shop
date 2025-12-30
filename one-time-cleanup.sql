-- ONE-TIME CLEANUP: Fix existing user data inconsistencies
-- Run this ONCE to clean up existing data, then the triggers handle everything automatically

-- 1. Create missing user profiles for existing auth users
INSERT INTO users (id, email, full_name, phone, role, is_active, email_verified, created_at, updated_at)
SELECT 
  au.id,
  au.email,
  COALESCE(au.raw_user_meta_data->>'full_name', 'User'),
  au.raw_user_meta_data->>'phone',
  'customer', -- Always start as customer
  true,
  au.email_confirmed_at IS NOT NULL,
  COALESCE(au.created_at, NOW()),
  NOW()
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE u.id IS NULL 
  AND au.deleted_at IS NULL
  AND au.email IS NOT NULL
ON CONFLICT (id) DO NOTHING;

-- 2. Fix email verification status for existing users
UPDATE users 
SET 
  email_verified = true, 
  updated_at = NOW()
WHERE id IN (
  SELECT u.id 
  FROM users u
  JOIN auth.users au ON u.id = au.id
  WHERE au.email_confirmed_at IS NOT NULL 
    AND u.email_verified = false
);

-- 3. Clean up test accounts (optional - uncomment if you want to remove them)
-- DELETE FROM auth.users WHERE email LIKE '%@example.com';
-- DELETE FROM users WHERE email LIKE '%@example.com';

-- 4. Verify cleanup results
SELECT 
  'Users synced successfully' as status,
  COUNT(*) as total_users
FROM users
WHERE is_active = true;