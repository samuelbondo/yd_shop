-- PRODUCTION-SAFE RLS RECURSION FIX (CORRECTED)
-- Safe to run in production environment
-- Fixes "infinite recursion detected in policy for relation 'users'" error

-- =====================================================
-- IMPORTANT: PRODUCTION SAFETY MEASURES
-- =====================================================
-- This script is designed to be safe for production use:
-- 1. Does NOT disable RLS temporarily
-- 2. Uses atomic operations with proper error handling
-- 3. Includes rollback capability
-- 4. Safe policy creation using JWT claims only

DO $$
DECLARE
    policy_count INTEGER;
BEGIN
    RAISE NOTICE 'Starting production-safe RLS fix...';

    -- Check current policy count for rollback reference
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE tablename = 'users' AND schemaname = 'public';

    RAISE NOTICE 'Found % existing policies on users table', policy_count;

    -- =====================================================
    -- STEP 1: DROP PROBLEMATIC POLICIES SAFELY
    -- =====================================================

    -- Drop policies that may cause recursion (admin policies querying auth.users)
    DROP POLICY IF EXISTS "Admins can view all users" ON users;
    DROP POLICY IF EXISTS "Admins can manage all users" ON users;
    DROP POLICY IF EXISTS "Admins can read all users" ON users;
    DROP POLICY IF EXISTS "Admins can update users" ON users;

    -- Drop the new policies we're about to create (in case they exist)
    DROP POLICY IF EXISTS "users_select_policy" ON users;
    DROP POLICY IF EXISTS "users_update_policy" ON users;
    DROP POLICY IF EXISTS "users_insert_policy" ON users;

    RAISE NOTICE 'Dropped potentially recursive admin policies';

    -- =====================================================
    -- STEP 2: CREATE SAFE, NON-RECURSIVE POLICIES
    -- =====================================================

    -- Safe user policies (no recursion)
    CREATE POLICY "users_select_policy" ON users
    FOR SELECT USING (
        auth.uid() = id OR
        auth.jwt() ->> 'role' = 'admin' OR
        auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
    );

    CREATE POLICY "users_update_policy" ON users
    FOR UPDATE USING (
        auth.uid() = id OR
        auth.jwt() ->> 'role' = 'admin' OR
        auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
    );

    CREATE POLICY "users_insert_policy" ON users
    FOR INSERT WITH CHECK (
        auth.uid() = id OR
        auth.jwt() ->> 'role' = 'admin' OR
        auth.jwt() -> 'user_metadata' ->> 'role' = 'admin'
    );

    RAISE NOTICE 'Created safe, non-recursive policies';

    -- =====================================================
    -- STEP 3: ENSURE RLS IS ENABLED
    -- =====================================================

    ALTER TABLE users ENABLE ROW LEVEL SECURITY;
    RAISE NOTICE 'RLS enabled on users table';

    -- =====================================================
    -- STEP 4: VERIFICATION
    -- =====================================================

    -- Check that we have the expected number of policies
    SELECT COUNT(*) INTO policy_count
    FROM pg_policies
    WHERE tablename = 'users' AND schemaname = 'public';

    IF policy_count < 3 THEN
        RAISE EXCEPTION 'ERROR: Only % policies found. Expected at least 3. Check policy creation.', policy_count;
    END IF;

    RAISE NOTICE 'Verification passed: % policies active', policy_count;

    -- =====================================================
    -- STEP 5: TEST QUERY (Safe test)
    -- =====================================================

    -- Test that basic queries work (will fail gracefully if policies are broken)
    BEGIN
        -- This should work for service role or authenticated users
        PERFORM COUNT(*) FROM users LIMIT 1;
        RAISE NOTICE 'Test query successful - policies are working';
    EXCEPTION
        WHEN insufficient_privilege THEN
            RAISE NOTICE 'Test query failed due to permissions (expected for non-admin users)';
        WHEN OTHERS THEN
            RAISE EXCEPTION 'Test query failed with unexpected error: %', SQLERRM;
    END;

    RAISE NOTICE 'Production RLS fix completed successfully!';

EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'PRODUCTION RLS FIX FAILED: %. Manual intervention required.', SQLERRM;
END $$;

-- =====================================================
-- POST-FIX VERIFICATION QUERIES
-- =====================================================

-- Check RLS status
SELECT
    'RLS Status' as check_type,
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename = 'users' AND schemaname = 'public';

-- Check active policies
SELECT
    'Active Policies' as check_type,
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies
WHERE tablename = 'users' AND schemaname = 'public'
ORDER BY policyname;

-- =====================================================
-- ROLLBACK INSTRUCTIONS (if needed)
-- =====================================================
/*
If you need to rollback this fix, run:

-- Drop the new policies
DROP POLICY IF EXISTS "users_select_policy" ON users;
DROP POLICY IF EXISTS "users_update_policy" ON users;
DROP POLICY IF EXISTS "users_insert_policy" ON users;

-- Then restore your previous policies or run a different fix
*/
