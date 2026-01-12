-- Fix password reset configuration in Supabase
-- Run this in your Supabase SQL Editor

-- Ensure password reset is properly configured
-- This is mainly for documentation - the actual config is in the Supabase dashboard

-- Check current auth settings (run this query to verify)
SELECT
  'Auth Settings Check' as check_type,
  setting as enable_signup,
  value as signup_enabled
FROM pg_settings
WHERE name = 'auth.enable_signup'
UNION ALL
SELECT
  'Password Reset Check' as check_type,
  'Site URL' as setting,
  current_setting('app.site_url', true) as value
UNION ALL
SELECT
  'Password Reset Check' as check_type,
  'JWT Expiry' as setting,
  current_setting('auth.jwt_expiry', true) as value;

-- Note: The actual password reset configuration needs to be done in the Supabase Dashboard:
-- 1. Go to Authentication > Settings
-- 2. Set Site URL to your production domain (e.g., https://yourdomain.com)
-- 3. Ensure password reset redirect URL is set to: https://yourdomain.com/reset-password
-- 4. Make sure the redirect URL matches exactly what you have in your AuthContext
