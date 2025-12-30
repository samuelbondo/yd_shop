-- EMERGENCY FIX: Remove ALL policies causing infinite recursion
-- This will completely stop the 500 errors

-- Drop ALL users table policies that cause recursion
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Allow auth to insert users" ON users;
DROP POLICY IF EXISTS "Service role can manage all users" ON users;

-- Keep only the essential non-recursive users policies
-- users_select_own and users_update_own are already clean

-- Check if there are any other hidden policies causing issues
SELECT 'All current policies:' as status;
SELECT tablename, policyname, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public' 
AND (qual LIKE '%users%' OR qual LIKE '%EXISTS%')
ORDER BY tablename, policyname;

-- If the above query shows any policies with users references, drop them:
-- DROP POLICY IF EXISTS "policy_name" ON table_name;