-- 1. Check your admin user role in database
SELECT id, email, full_name, role, is_active, email_verified, created_at, updated_at 
FROM users 
WHERE email = 'yayeebondo@gmail.com';

-- 2. Check auth.users metadata for your admin
SELECT id, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at
FROM auth.users 
WHERE email = 'yayeebondo@gmail.com';

-- 3. Check if admin functions exist
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_name IN ('admin_change_user_role', 'get_all_users_admin')
AND routine_schema = 'public';

-- 4. Get your actual user ID for testing
SELECT id FROM users WHERE email = 'yayeebondo@gmail.com';

-- 5. Check RLS policies for admin access
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE tablename IN ('users', 'orders', 'products');

-- 6. Force update your admin role (run these together)
UPDATE users 
SET role = 'admin', updated_at = NOW() 
WHERE email = 'yayeebondo@gmail.com';

UPDATE auth.users 
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'yayeebondo@gmail.com';

-- 7. Verify the update worked
SELECT u.email, u.role, au.raw_app_meta_data
FROM users u
JOIN auth.users au ON u.id = au.id
WHERE u.email = 'yayeebondo@gmail.com';