-- Auto-create rider profiles when users with role 'rider' are created

-- Create function to auto-create rider profile
CREATE OR REPLACE FUNCTION create_rider_profile_on_user_creation()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create rider profile if user role is 'rider'
  IF NEW.role = 'rider' THEN
    INSERT INTO rider_profiles (user_id, vehicle_type, is_active, created_at, updated_at)
    VALUES (NEW.id, 'motorcycle', true, NOW(), NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger on users table
DROP TRIGGER IF EXISTS trigger_create_rider_profile ON users;
CREATE TRIGGER trigger_create_rider_profile
  AFTER INSERT OR UPDATE OF role ON users
  FOR EACH ROW
  EXECUTE FUNCTION create_rider_profile_on_user_creation();

-- Also create vendor profiles automatically
CREATE OR REPLACE FUNCTION create_vendor_profile_on_user_creation()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create vendor profile if user role is 'vendor'
  IF NEW.role = 'vendor' THEN
    INSERT INTO vendor_profiles (user_id, is_active, created_at, updated_at)
    VALUES (NEW.id, true, NOW(), NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for vendor profiles
DROP TRIGGER IF EXISTS trigger_create_vendor_profile ON users;
CREATE TRIGGER trigger_create_vendor_profile
  AFTER INSERT OR UPDATE OF role ON users
  FOR EACH ROW
  EXECUTE FUNCTION create_vendor_profile_on_user_creation();