-- Disable both signup triggers causing 500 errors
-- Run this in your Supabase SQL Editor

-- Drop both triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS insert_user_after_signup ON auth.users;

-- Drop their functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.insert_user_after_signup();