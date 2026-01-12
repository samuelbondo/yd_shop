-- Check current policies on users table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE tablename = 'users';

-- Drop the problematic policy if it exists
DROP POLICY IF EXISTS "Admins can read all users" ON public.users;

-- Create working admin policy using auth.uid() with proper role check
-- This avoids recursion by using a different approach
CREATE POLICY "admin_read_all_users"
ON public.users
FOR SELECT
TO authenticated
USING (
  auth.uid() IN (
    SELECT id FROM auth.users 
    WHERE raw_user_meta_data->>'role' = 'admin'
  )
  OR id = auth.uid()
);