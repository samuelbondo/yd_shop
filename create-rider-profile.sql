-- Create rider profile for existing rider user
INSERT INTO rider_profiles (user_id, vehicle_type, is_active, created_at, updated_at)
VALUES (
  '89140527-bdb8-499e-a1c3-735f221693b0', 
  'motorcycle', 
  true, 
  NOW(), 
  NOW()
)
ON CONFLICT (user_id) DO UPDATE SET
  is_active = true,
  updated_at = NOW();