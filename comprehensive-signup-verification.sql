-- COMPREHENSIVE SIGNUP FLOW VERIFICATION
-- Run this to verify all components are working correctly

-- 1. Verify database triggers are active
SELECT 'DATABASE TRIGGERS STATUS:' as check_type;
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers 
WHERE trigger_schema = 'auth' 
  AND event_object_table = 'users'
  AND trigger_name IN ('on_auth_user_created', 'on_auth_user_confirmed');

-- 2. Verify trigger functions exist and are correct
SELECT 'TRIGGER FUNCTIONS STATUS:' as check_type;
SELECT 
  routine_name,
  routine_type,
  security_type,
  routine_definition LIKE '%INSERT INTO public.users%' as inserts_users,
  routine_definition LIKE '%email_verified%' as handles_verification
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN ('handle_new_user', 'handle_user_email_confirmed');

-- 3. Verify RLS policies are properly configured
SELECT 'RLS POLICIES STATUS:' as check_type;
SELECT 
  policyname,
  cmd,
  permissive,
  roles
FROM pg_policies 
WHERE schemaname = 'public' 
  AND tablename = 'users'
ORDER BY cmd, policyname;

-- 4. Check users table structure for required fields
SELECT 'USERS TABLE STRUCTURE:' as check_type;
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'users'
  AND column_name IN ('id', 'email', 'full_name', 'phone', 'role', 'email_verified', 'is_active')
ORDER BY ordinal_position;

-- 5. Verify user sync status (should be close to equal)
SELECT 'USER SYNC STATUS:' as check_type;
SELECT 
  'auth.users' as table_name,
  COUNT(*) as user_count,
  COUNT(CASE WHEN email_confirmed_at IS NOT NULL THEN 1 END) as confirmed_count
FROM auth.users
UNION ALL
SELECT 
  'public.users' as table_name,
  COUNT(*) as user_count,
  COUNT(CASE WHEN email_verified = true THEN 1 END) as verified_count
FROM public.users;

-- 6. Check for any orphaned or missing users
SELECT 'ORPHANED USERS CHECK:' as check_type;
SELECT 
  'auth_only' as type,
  COUNT(*) as count
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.users pu WHERE pu.id = au.id)
UNION ALL
SELECT 
  'public_only' as type,
  COUNT(*) as count
FROM public.users pu
WHERE NOT EXISTS (SELECT 1 FROM auth.users au WHERE au.id = pu.id);

-- 7. Verify role distribution
SELECT 'ROLE DISTRIBUTION:' as check_type;
SELECT 
  role,
  COUNT(*) as count
FROM public.users
GROUP BY role
ORDER BY count DESC;

-- 8. Check recent signup activity (last 24 hours)
SELECT 'RECENT SIGNUP ACTIVITY:' as check_type;
SELECT 
  DATE_TRUNC('hour', created_at) as signup_hour,
  COUNT(*) as signups
FROM auth.users
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY DATE_TRUNC('hour', created_at)
ORDER BY signup_hour DESC;

-- 9. Verify email confirmation flow
SELECT 'EMAIL CONFIRMATION STATUS:' as check_type;
SELECT 
  CASE 
    WHEN au.email_confirmed_at IS NOT NULL AND pu.email_verified = true THEN 'synced'
    WHEN au.email_confirmed_at IS NOT NULL AND pu.email_verified = false THEN 'auth_confirmed_public_not'
    WHEN au.email_confirmed_at IS NULL AND pu.email_verified = true THEN 'public_verified_auth_not'
    ELSE 'both_unconfirmed'
  END as status,
  COUNT(*) as count
FROM auth.users au
JOIN public.users pu ON au.id = pu.id
GROUP BY 1
ORDER BY count DESC;

-- 10. Final health check
SELECT 'SIGNUP FLOW HEALTH CHECK:' as check_type;
SELECT 
  CASE 
    WHEN triggers_count = 2 THEN '✅ Triggers Active'
    ELSE '❌ Missing Triggers'
  END as trigger_status,
  CASE 
    WHEN functions_count = 2 THEN '✅ Functions Ready'
    ELSE '❌ Missing Functions'
  END as function_status,
  CASE 
    WHEN policies_count >= 3 THEN '✅ RLS Configured'
    ELSE '❌ RLS Issues'
  END as rls_status,
  CASE 
    WHEN user_sync_ratio > 0.9 THEN '✅ Users Synced'
    ELSE '⚠️ Sync Issues'
  END as sync_status
FROM (
  SELECT 
    (SELECT COUNT(*) FROM information_schema.triggers 
     WHERE trigger_schema = 'auth' AND event_object_table = 'users' 
     AND trigger_name IN ('on_auth_user_created', 'on_auth_user_confirmed')) as triggers_count,
    (SELECT COUNT(*) FROM information_schema.routines 
     WHERE routine_schema = 'public' 
     AND routine_name IN ('handle_new_user', 'handle_user_email_confirmed')) as functions_count,
    (SELECT COUNT(*) FROM pg_policies 
     WHERE schemaname = 'public' AND tablename = 'users') as policies_count,
    (SELECT CASE WHEN auth_count = 0 THEN 1 
                 ELSE CAST(public_count AS FLOAT) / auth_count END
     FROM (SELECT 
             (SELECT COUNT(*) FROM auth.users) as auth_count,
             (SELECT COUNT(*) FROM public.users) as public_count
          ) counts
    ) as user_sync_ratio
) health;