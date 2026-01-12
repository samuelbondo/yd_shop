-- Diagnose the sync issue
-- Run this to understand why 1 user isn't syncing

-- 1. Find the missing user details
SELECT 'Missing user details:' as status;
SELECT au.id, au.email, au.created_at, au.email_confirmed_at
FROM auth.users au
LEFT JOIN public.users pu ON au.id = pu.id
WHERE pu.id IS NULL;

-- 2. Check for duplicate emails in public.users
SELECT 'Duplicate emails in public.users:' as status;
SELECT email, COUNT(*) as count
FROM public.users
GROUP BY email
HAVING COUNT(*) > 1;

-- 3. Check if the missing auth user has same email as existing public user
SELECT 'Email conflicts:' as status;
SELECT 
  au.id as auth_id,
  au.email as auth_email,
  pu.id as public_id,
  pu.email as public_email
FROM auth.users au
LEFT JOIN public.users pu ON au.email = pu.email
WHERE NOT EXISTS (SELECT 1 FROM public.users pu2 WHERE pu2.id = au.id);

-- 4. Show all users for comparison
SELECT 'All auth users:' as status;
SELECT id, email FROM auth.users ORDER BY created_at;

SELECT 'All public users:' as status;
SELECT id, email FROM public.users ORDER BY created_at;