-- Test JWT claim access
SELECT 
  auth.uid() as user_id,
  current_setting('request.jwt.claim.role', true) as jwt_role,
  current_setting('request.jwt.claim.sub', true) as jwt_sub;