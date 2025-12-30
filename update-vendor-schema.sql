-- Update vendor_applications table to include full_name column
-- This script ensures the database is properly updated

-- Add full_name column to vendor_applications table
ALTER TABLE vendor_applications ADD COLUMN IF NOT EXISTS full_name TEXT;

-- Update existing records to have a full_name (using business_name as fallback)
UPDATE vendor_applications 
SET full_name = business_name 
WHERE full_name IS NULL OR full_name = '';

-- Add comment to document the column
COMMENT ON COLUMN vendor_applications.full_name IS 'Full name of the vendor applicant';