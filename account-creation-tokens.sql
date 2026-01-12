-- Account Creation Tokens Table for Approved Vendors/Riders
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
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE account_creation_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies for account_creation_tokens
CREATE POLICY "Public can validate tokens"
ON account_creation_tokens
FOR SELECT
USING (true); -- Tokens need to be publicly readable for validation

CREATE POLICY "Only admins can create tokens"
ON account_creation_tokens
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_account_tokens_token ON account_creation_tokens(token);
CREATE INDEX IF NOT EXISTS idx_account_tokens_email ON account_creation_tokens(email);
CREATE INDEX IF NOT EXISTS idx_account_tokens_expires ON account_creation_tokens(expires_at);

-- Function to clean up expired tokens (run periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_tokens()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM account_creation_tokens 
  WHERE expires_at < NOW() - INTERVAL '1 day';
END;
$$;

-- Function for admins to approve vendor applications and send account creation email
CREATE OR REPLACE FUNCTION approve_vendor_application(
  application_id UUID,
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
  token_value TEXT;
  result JSON;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- Get application details
  SELECT * INTO app_record
  FROM vendor_applications 
  WHERE id = application_id AND status = 'pending';

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;

  -- Update application status
  UPDATE vendor_applications 
  SET 
    status = 'approved',
    admin_notes = approve_vendor_application.admin_notes,
    approved_at = NOW(),
    approved_by = auth.uid()
  WHERE id = application_id;

  -- Generate account creation token
  token_value := gen_random_uuid()::text || '-' || extract(epoch from now())::text;

  -- Insert account creation token
  INSERT INTO account_creation_tokens (
    email, 
    role, 
    application_id, 
    token, 
    expires_at
  ) VALUES (
    app_record.email,
    'vendor',
    application_id,
    token_value,
    NOW() + INTERVAL '7 days'
  );

  -- Create notification record (for email sending)
  INSERT INTO notifications (
    user_email,
    type,
    title,
    message,
    data
  ) VALUES (
    app_record.email,
    'vendor_approved',
    'Your vendor application has been approved!',
    'Congratulations! Your vendor application has been approved. You can now create your account and start selling on our platform.',
    json_build_object(
      'token', token_value,
      'role', 'vendor',
      'application_id', application_id,
      'business_name', app_record.business_name
    )
  );

  RETURN json_build_object(
    'success', true, 
    'token', token_value,
    'email', app_record.email,
    'business_name', app_record.business_name
  );
END;
$$;

-- Function for admins to approve rider applications
CREATE OR REPLACE FUNCTION approve_rider_application(
  application_id UUID,
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
  token_value TEXT;
  result JSON;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- Get application details
  SELECT * INTO app_record
  FROM rider_applications 
  WHERE id = application_id AND status = 'pending';

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;

  -- Update application status
  UPDATE rider_applications 
  SET 
    status = 'approved',
    admin_notes = approve_rider_application.admin_notes,
    approved_at = NOW(),
    approved_by = auth.uid()
  WHERE id = application_id;

  -- Generate account creation token
  token_value := gen_random_uuid()::text || '-' || extract(epoch from now())::text;

  -- Insert account creation token
  INSERT INTO account_creation_tokens (
    email, 
    role, 
    application_id, 
    token, 
    expires_at
  ) VALUES (
    app_record.email,
    'rider',
    application_id,
    token_value,
    NOW() + INTERVAL '7 days'
  );

  -- Create notification record (for email sending)
  INSERT INTO notifications (
    user_email,
    type,
    title,
    message,
    data
  ) VALUES (
    app_record.email,
    'rider_approved',
    'Your rider application has been approved!',
    'Congratulations! Your rider application has been approved. You can now create your account and start delivering orders.',
    json_build_object(
      'token', token_value,
      'role', 'rider',
      'application_id', application_id,
      'full_name', app_record.full_name
    )
  );

  RETURN json_build_object(
    'success', true, 
    'token', token_value,
    'email', app_record.email,
    'full_name', app_record.full_name
  );
END;
$$;

-- Function to reject applications
CREATE OR REPLACE FUNCTION reject_application(
  application_id UUID,
  application_type TEXT, -- 'vendor' or 'rider'
  admin_notes TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') THEN
    RETURN json_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- Update application status based on type
  IF application_type = 'vendor' THEN
    UPDATE vendor_applications 
    SET 
      status = 'rejected',
      admin_notes = reject_application.admin_notes,
      reviewed_at = NOW(),
      reviewed_by = auth.uid()
    WHERE id = application_id AND status = 'pending'
    RETURNING email, business_name INTO app_record;
  ELSIF application_type = 'rider' THEN
    UPDATE rider_applications 
    SET 
      status = 'rejected',
      admin_notes = reject_application.admin_notes,
      reviewed_at = NOW(),
      reviewed_by = auth.uid()
    WHERE id = application_id AND status = 'pending'
    RETURNING email, full_name INTO app_record;
  ELSE
    RETURN json_build_object('success', false, 'error', 'Invalid application type');
  END IF;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Application not found or already processed');
  END IF;

  -- Create notification record
  INSERT INTO notifications (
    user_email,
    type,
    title,
    message,
    data
  ) VALUES (
    app_record.email,
    application_type || '_rejected',
    'Application Update',
    'Thank you for your interest. Unfortunately, your ' || application_type || ' application was not approved at this time. ' || 
    CASE WHEN admin_notes IS NOT NULL THEN 'Reason: ' || admin_notes ELSE '' END,
    json_build_object(
      'application_id', application_id,
      'admin_notes', admin_notes
    )
  );

  RETURN json_build_object('success', true, 'email', app_record.email);
END;
$$;

-- Add missing columns to applications tables if they don't exist
DO $$ 
BEGIN
  -- Add columns to vendor_applications
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_applications' AND column_name = 'approved_at') THEN
    ALTER TABLE vendor_applications ADD COLUMN approved_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_applications' AND column_name = 'approved_by') THEN
    ALTER TABLE vendor_applications ADD COLUMN approved_by UUID REFERENCES users(id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_applications' AND column_name = 'reviewed_at') THEN
    ALTER TABLE vendor_applications ADD COLUMN reviewed_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_applications' AND column_name = 'reviewed_by') THEN
    ALTER TABLE vendor_applications ADD COLUMN reviewed_by UUID REFERENCES users(id);
  END IF;

  -- Add columns to rider_applications
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rider_applications' AND column_name = 'approved_at') THEN
    ALTER TABLE rider_applications ADD COLUMN approved_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rider_applications' AND column_name = 'approved_by') THEN
    ALTER TABLE rider_applications ADD COLUMN approved_by UUID REFERENCES users(id);
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rider_applications' AND column_name = 'reviewed_at') THEN
    ALTER TABLE rider_applications ADD COLUMN reviewed_at TIMESTAMPTZ;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'rider_applications' AND column_name = 'reviewed_by') THEN
    ALTER TABLE rider_applications ADD COLUMN reviewed_by UUID REFERENCES users(id);
  END IF;
END $$;

-- Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  user_email TEXT,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- RLS policies for notifications
CREATE POLICY "Users can read own notifications"
ON notifications
FOR SELECT
USING (user_id = auth.uid() OR user_email = (SELECT email FROM users WHERE id = auth.uid()));

CREATE POLICY "Admins can create notifications"
ON notifications
FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin') OR
  user_id = auth.uid()
);