-- Check admin user role in database
SELECT id, email, full_name, role, is_active, email_verified, created_at, updated_at 
FROM users 
WHERE role = 'admin' OR email = 'your-admin-email@example.com';

-- Check auth.users metadata for admin
SELECT id, email, raw_user_meta_data, raw_app_meta_data, email_confirmed_at
FROM auth.users 
WHERE email = 'your-admin-email@example.com';

-- Check if admin functions exist
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_name IN ('admin_change_user_role', 'get_all_users_admin')
AND routine_schema = 'public';

-- Test admin function access
SELECT admin_change_user_role('test-user-id', 'customer');

-- Check RLS policies for admin access
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies 
WHERE tablename IN ('users', 'orders', 'products')
AND policyname ILIKE '%admin%';

-- Update your admin role if needed (replace with your actual admin email)
UPDATE users 
SET role = 'admin', updated_at = NOW() 
WHERE email = 'your-admin-email@example.com';

-- Update auth metadata to match
UPDATE auth.users 
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'your-admin-email@example.com';