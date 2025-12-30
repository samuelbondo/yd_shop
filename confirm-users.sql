-- Disable email confirmation for testing
-- Go to Supabase Dashboard > Authentication > Settings
-- Or run this to confirm existing users:

UPDATE auth.users 
SET email_confirmed_at = NOW() 
WHERE email_confirmed_at IS NULL;