-- Fix the specific sync issue
-- This handles the case where auth user can't sync due to email conflict

-- 1. Find the exact missing user
SELECT 'Missing auth user:' as status;
SELECT au.id, au.email, au.created_at
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id);

-- 2. Check if there's a public user with same email but different ID
SELECT 'Email conflict check:' as status;
SELECT 
  'AUTH' as source, au.id, au.email, au.created_at
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id)
UNION ALL
SELECT 
  'PUBLIC' as source, pu.id, pu.email, pu.created_at
FROM public.users pu
WHERE pu.email IN (
  SELECT au.email FROM auth.users au
  WHERE NOT EXISTS (SELECT 1 FROM public.users pu2 WHERE pu2.id = au.id)
);

-- 3. Force sync by updating the existing public user record
UPDATE public.users 
SET id = (
  SELECT au.id FROM auth.users au 
  WHERE au.email = public.users.email 
  AND NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id)
  LIMIT 1
)
WHERE email IN (
  SELECT au.email FROM auth.users au
  WHERE NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id)
);

-- 4. Final verification
SELECT 'Final count after fix:' as status;
SELECT 
  COUNT(*) as auth_users,
  (SELECT COUNT(*) FROM public.users) as public_users
FROM auth.users;