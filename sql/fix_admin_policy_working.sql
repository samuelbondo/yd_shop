-- Drop the broken policy
DROP POLICY IF EXISTS "Admins can read all users" ON public.users;

-- Create working admin policy using public.users table with proper aliasing
CREATE POLICY "admin_read_all_users"
ON public.users
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 
    FROM public.users admin_user 
    WHERE admin_user.id = auth.uid() 
      AND admin_user.role = 'admin'
  )
  OR id = auth.uid()
);