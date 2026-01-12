-- FIX CONFLICTING RLS POLICIES FOR ADMIN ACCESS
-- The issue: "Users can read own profile" policy conflicts with admin access

-- Remove the conflicting policy
DROP POLICY IF EXISTS "Users can read own profile" ON users;

-- Keep only the comprehensive policy that handles both user and admin access
-- (users_select_policy already exists and handles both cases)

-- Verify the fix
SELECT 
    'Fixed Policies' as status,
    policyname, 
    cmd, 
    qual 
FROM pg_policies 
WHERE tablename = 'users' AND cmd = 'SELECT'
ORDER BY policyname;