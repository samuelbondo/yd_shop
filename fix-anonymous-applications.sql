-- Allow anonymous applications by making user_id nullable
-- This allows people to apply without creating an account first

-- Update vendor_applications table
ALTER TABLE vendor_applications ALTER COLUMN user_id DROP NOT NULL;

-- Update rider_applications table  
ALTER TABLE rider_applications ALTER COLUMN user_id DROP NOT NULL;

-- Add RLS policies for anonymous applications
CREATE POLICY "Allow anonymous vendor applications" ON vendor_applications
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous rider applications" ON rider_applications
  FOR INSERT WITH CHECK (true);

-- Allow public read access to storage bucket for document uploads
-- This needs to be done in Supabase dashboard or via API