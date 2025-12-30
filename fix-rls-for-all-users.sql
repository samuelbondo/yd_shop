-- Fix RLS policies to support all user types without breaking existing functionality

-- Drop conflicting policies
DROP POLICY IF EXISTS "Users can create applications" ON vendor_applications;
DROP POLICY IF EXISTS "Users can create applications" ON rider_applications;
DROP POLICY IF EXISTS "Allow signup user creation" ON users;

-- Vendor applications - allow both authenticated and anonymous
CREATE POLICY "Allow vendor applications" ON vendor_applications 
  FOR INSERT WITH CHECK (
    user_id IS NULL OR user_id::text = auth.uid()::text
  );

-- Rider applications - allow both authenticated and anonymous  
CREATE POLICY "Allow rider applications" ON rider_applications
  FOR INSERT WITH CHECK (
    user_id IS NULL OR user_id::text = auth.uid()::text
  );

-- Users table - allow authenticated user creation and admin management
CREATE POLICY "Allow user creation" ON users
  FOR INSERT WITH CHECK (
    auth.uid()::text = id::text OR 
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- Storage policies for vendor documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('vendor-documents', 'vendor-documents', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow application document uploads" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'vendor-documents');

CREATE POLICY "Allow document access" ON storage.objects  
  FOR SELECT USING (bucket_id = 'vendor-documents');