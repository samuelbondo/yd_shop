-- Simple fix: Just create the rider profile manually first
INSERT INTO rider_profiles (user_id, vehicle_type, created_at, updated_at)
VALUES ('89140527-bdb8-499e-a1c3-735f221693b0', 'motorcycle', NOW(), NOW());

-- Verify it was created
SELECT 
  u.full_name,
  u.phone,
  u.role,
  rp.id as rider_profile_id,
  rp.vehicle_type
FROM users u
LEFT JOIN rider_profiles rp ON u.id = rp.user_id
WHERE u.role = 'rider';