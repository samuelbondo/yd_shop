-- Emergency fix for login timeout
-- Run this in Supabase SQL editor to check auth configuration

-- Check if user exists and is properly configured
SELECT 
  id, 
  email, 
  email_confirmed_at,
  created_at,
  raw_user_meta_data
FROM auth.users 
WHERE email = 'yayeebondo@gmail.com';

-- Check if user profile exists in users table
SELECT 
  id,
  email,
  role,
  is_active,
  email_verified
FROM users 
WHERE email = 'yayeebondo@gmail.com';