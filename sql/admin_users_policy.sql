-- FINAL, SAFE admin-only read policy for users table
-- Uses Postgres request settings to avoid infinite recursion
-- Does NOT affect customer/vendor privacy - they still only see themselves

CREATE POLICY "Admins can read all users"
ON public.users
FOR SELECT
TO authenticated
USING (
  current_setting('request.jwt.claim.role', true) = 'admin'
);