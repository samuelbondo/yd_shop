-- Add full_name column to vendor_applications table
ALTER TABLE vendor_applications ADD COLUMN IF NOT EXISTS full_name TEXT;