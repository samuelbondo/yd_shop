-- Quick test to verify signup flow is working
-- Run this to confirm the fixes are active

-- 1. Check triggers are installed
SELECT 'Triggers installed:' as status;
SELECT trigger_name FROM information_schema.triggers 
WHERE trigger_schema = 'auth' AND event_object_table = 'users';

-- 2. Check functions exist
SELECT 'Functions created:' as status;
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' AND routine_name LIKE 'handle_%user%';

-- 3. Check RLS policies
SELECT 'RLS policies:' as status;
SELECT policyname FROM pg_policies WHERE tablename = 'users';

-- 4. Test user sync status
SELECT 'User sync status:' as status;
SELECT 
  COUNT(*) as auth_users,
  (SELECT COUNT(*) FROM public.users) as public_users
FROM auth.users;