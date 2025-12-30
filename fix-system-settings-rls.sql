-- Fix system_settings RLS for inserts/updates
-- Run this in your Supabase SQL Editor

-- Drop existing policies on system_settings
DO $$ 
DECLARE 
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'system_settings') 
    LOOP
        EXECUTE 'DROP POLICY IF EXISTS "' || r.policyname || '" ON system_settings';
    END LOOP;
END $$;

-- Create permissive policies for system_settings
CREATE POLICY "Anyone can read settings" ON system_settings FOR SELECT USING (true);
CREATE POLICY "Anyone can insert settings" ON system_settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update settings" ON system_settings FOR UPDATE USING (true);
CREATE POLICY "Service role can manage settings" ON system_settings FOR ALL TO service_role USING (true);