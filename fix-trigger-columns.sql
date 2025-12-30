-- Fixed auto-create rider profiles trigger

-- Create function to auto-create rider profile (fixed columns)
CREATE OR REPLACE FUNCTION create_rider_profile_on_user_creation()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create rider profile if user role is 'rider'
  IF NEW.role = 'rider' THEN
    INSERT INTO rider_profiles (user_id, vehicle_type, created_at, updated_at)
    VALUES (NEW.id, 'motorcycle', NOW(), NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to auto-create vendor profile (fixed columns)
CREATE OR REPLACE FUNCTION create_vendor_profile_on_user_creation()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create vendor profile if user role is 'vendor'
  IF NEW.role = 'vendor' THEN
    INSERT INTO vendor_profiles (user_id, created_at, updated_at)
    VALUES (NEW.id, NOW(), NOW())
    ON CONFLICT (user_id) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Now trigger profile creation for existing rider
UPDATE users 
SET role = 'rider' 
WHERE id = '89140527-bdb8-499e-a1c3-735f221693b0' AND role = 'rider';