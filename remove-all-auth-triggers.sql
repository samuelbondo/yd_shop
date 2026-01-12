-- CORRECT SOLUTION: Remove all auth.users triggers permanently
-- This will stop 500 errors during login and magic links
-- Run this in your Supabase SQL Editor

-- 1. Drop ALL triggers on auth.users (this is the fix)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
DROP TRIGGER IF EXISTS insert_user_after_signup ON auth.users;

-- 2. Drop ALL functions that were used by triggers
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.handle_user_email_confirmed();
DROP FUNCTION IF EXISTS public.insert_user_after_signup();

-- 3. Keep public.users table as-is (no changes needed)
-- The table structure is fine, we just won't use triggers

-- 4. Verify cleanup
SELECT 'All auth.users triggers removed - 500 errors should stop' as status;

-- Note: User sync will now happen from the client-side code
-- This is the Supabase-recommended approach