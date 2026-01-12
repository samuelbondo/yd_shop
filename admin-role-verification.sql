-- ADMIN ROLE & RLS VERIFICATION QUERIES
-- Run these queries in Supabase SQL Editor to diagnose admin login issues

-- =====================================================
-- 1. CHECK ADMIN USERS IN DATABASE
-- =====================================================
SELECT 
    'Admin Users Check' as check_type,
    id,
    email,
    full_name,
    role,
    is_active,
    email_verified,
    created_at
FROM users 
WHERE role = 'admin'
ORDER BY created_at DESC;

-- =====================================================
-- 2. CHECK ALL USER ROLES DISTRIBUTION
-- =====================================================
SELECT 
    'Role Distribution' as check_type,
    role,
    COUNT(*) as user_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_count
FROM users 
GROUP BY role
ORDER BY user_count DESC;

-- =====================================================
-- 3. CHECK RLS STATUS ON USERS TABLE
-- =====================================================
SELECT
    'RLS Status' as check_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'users' AND schemaname = 'public';

-- =====================================================
-- 4. CHECK ACTIVE RLS POLICIES
-- =====================================================
SELECT
    'Active Policies' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'users' AND schemaname = 'public'
ORDER BY policyname;

-- =====================================================
-- 5. CHECK AUTH.USERS TABLE (if accessible)
-- =====================================================
SELECT 
    'Auth Users Check' as check_type,
    id,
    email,
    email_confirmed_at,
    raw_user_meta_data,
    created_at
FROM auth.users 
WHERE email ILIKE '%admin%' OR raw_user_meta_data->>'role' = 'admin'
ORDER BY created_at DESC
LIMIT 10;

-- =====================================================
-- 6. FIND SPECIFIC USER BY EMAIL (replace with actual admin email)
-- =====================================================
-- Replace 'admin@example.com' with the actual admin email
SELECT 
    'Specific Admin Check' as check_type,
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.is_active,
    u.email_verified,
    au.email_confirmed_at,
    au.raw_user_meta_data
FROM users u
LEFT JOIN auth.users au ON u.id = au.id
WHERE u.email = 'admin@example.com'; -- REPLACE WITH ACTUAL ADMIN EMAIL

-- =====================================================
-- 7. TEST RLS POLICY EFFECTIVENESS
-- =====================================================
-- This will show if RLS is blocking queries
SELECT 
    'RLS Test' as check_type,
    COUNT(*) as total_users_visible
FROM users;

-- =====================================================
-- 8. CHECK FOR MISSING PROFILES
-- =====================================================
-- Find auth users without corresponding profiles
SELECT 
    'Missing Profiles' as check_type,
    au.id,
    au.email,
    au.created_at,
    au.raw_user_meta_data
FROM auth.users au
LEFT JOIN users u ON au.id = u.id
WHERE u.id IS NULL
ORDER BY au.created_at DESC
LIMIT 10;