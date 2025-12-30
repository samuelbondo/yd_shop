-- Disable the signup trigger that's causing 500 errors
-- Run this in your Supabase SQL Editor

-- Check what triggers exist
SELECT trigger_name, event_manipulation, event_object_table 
FROM information_schema.triggers 
WHERE event_object_schema = 'auth';

-- Disable the user signup trigger temporarily
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Alternative: Create a simple working trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  -- Do nothing for now to avoid RLS issues
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;