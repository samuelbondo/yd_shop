-- Minimal Account Creation System
-- Run this in Supabase SQL editor

-- Create account_creation_tokens table
CREATE TABLE IF NOT EXISTS account_creation_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('vendor', 'rider')),
  application_id UUID NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE account_creation_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Public can validate tokens" ON account_creation_tokens;
CREATE POLICY "Public can validate tokens" ON account_creation_tokens FOR SELECT USING (true);

DROP POLICY IF EXISTS "Only admins can create tokens" ON account_creation_tokens;
CREATE POLICY "Only admins can create tokens" ON account_creation_tokens FOR INSERT 
WITH CHECK (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'));

-- Add application tracking columns
ALTER TABLE vendor_applications ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE vendor_applications ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id);
ALTER TABLE rider_applications ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;
ALTER TABLE rider_applications ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id);

-- Function to approve vendor applications
CREATE OR REPLACE FUNCTION approve_vendor_application(application_id UUID, admin_notes TEXT DEFAULT NULL)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  app_record RECORD;
  token_value TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  SELECT * INTO app_record FROM vendor_applications WHERE id = application_id AND status = 'pending';
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found');
  END IF;

  UPDATE vendor_applications SET status = 'approved', approved_at = NOW(), approved_by = auth.uid() WHERE id = application_id;
  
  token_value := gen_random_uuid()::text || '-' || extract(epoch from now())::text;
  
  INSERT INTO account_creation_tokens (email, role, application_id, token, expires_at) 
  VALUES (app_record.email, 'vendor', application_id, token_value, NOW() + INTERVAL '7 days');

  RETURN json_build_object('success', true, 'token', token_value, 'email', app_record.email, 'business_name', app_record.business_name);
END;
$$;

-- Function to approve rider applications
CREATE OR REPLACE FUNCTION approve_rider_application(application_id UUID, admin_notes TEXT DEFAULT NULL)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  app_record RECORD;
  token_value TEXT;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  SELECT * INTO app_record FROM rider_applications WHERE id = application_id AND status = 'pending';
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found');
  END IF;

  UPDATE rider_applications SET status = 'approved', approved_at = NOW(), approved_by = auth.uid() WHERE id = application_id;
  
  token_value := gen_random_uuid()::text || '-' || extract(epoch from now())::text;
  
  INSERT INTO account_creation_tokens (email, role, application_id, token, expires_at) 
  VALUES (app_record.email, 'rider', application_id, token_value, NOW() + INTERVAL '7 days');

  RETURN json_build_object('success', true, 'token', token_value, 'email', app_record.email, 'full_name', app_record.full_name);
END;
$$;

-- Function to reject applications
CREATE OR REPLACE FUNCTION reject_application(application_id UUID, application_type TEXT, admin_notes TEXT DEFAULT NULL)
RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  IF application_type = 'vendor' THEN
    UPDATE vendor_applications SET status = 'rejected' WHERE id = application_id AND status = 'pending';
  ELSIF application_type = 'rider' THEN
    UPDATE rider_applications SET status = 'rejected' WHERE id = application_id AND status = 'pending';
  END IF;

  RETURN json_build_object('success', true);
END;
$$;