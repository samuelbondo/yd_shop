-- Ensure database consistency for user timestamps
-- Run this in Supabase SQL Editor

-- Update all users table records to have updated_at if null
UPDATE users 
SET updated_at = created_at 
WHERE updated_at IS NULL;

-- Update vendor_profiles to sync with users table
UPDATE vendor_profiles 
SET updated_at = (
  SELECT users.updated_at 
  FROM users 
  WHERE users.id = vendor_profiles.user_id
)
WHERE vendor_profiles.updated_at IS NULL;

-- Update rider_profiles to sync with users table  
UPDATE rider_profiles 
SET updated_at = (
  SELECT users.updated_at 
  FROM users 
  WHERE users.id = rider_profiles.user_id
)
WHERE rider_profiles.updated_at IS NULL;

-- Create trigger to auto-update updated_at on users table changes
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to users table
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to vendor_profiles table
DROP TRIGGER IF EXISTS update_vendor_profiles_updated_at ON vendor_profiles;
CREATE TRIGGER update_vendor_profiles_updated_at
    BEFORE UPDATE ON vendor_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to rider_profiles table
DROP TRIGGER IF EXISTS update_rider_profiles_updated_at ON rider_profiles;
CREATE TRIGGER update_rider_profiles_updated_at
    BEFORE UPDATE ON rider_profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();