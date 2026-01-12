-- First, disable the problematic trigger temporarily
DROP TRIGGER IF EXISTS invalidate_user_sessions_trigger ON auth.users;
DROP FUNCTION IF EXISTS invalidate_user_sessions_trigger();

-- Check your current role
SELECT id, email, full_name, role, is_active, email_verified 
FROM users 
WHERE email = 'yayeebondo@gmail.com';

-- Update your role to admin
UPDATE users 
SET role = 'admin', updated_at = NOW() 
WHERE email = 'yayeebondo@gmail.com';

-- Update auth metadata to include admin role in JWT
UPDATE auth.users 
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'yayeebondo@gmail.com';

-- Verify the update worked
SELECT u.email, u.role, au.raw_app_meta_data
FROM users u
JOIN auth.users au ON u.id = au.id
WHERE u.email = 'yayeebondo@gmail.com';

-- Check if admin functions exist
SELECT routine_name FROM information_schema.routines 
WHERE routine_name IN ('admin_change_user_role', 'get_all_users_admin')
AND routine_schema = 'public';