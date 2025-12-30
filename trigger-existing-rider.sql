-- Trigger profile creation for existing rider user
UPDATE users 
SET role = 'rider' 
WHERE id = '89140527-bdb8-499e-a1c3-735f221693b0' AND role = 'rider';

-- Verify the rider profile was created
SELECT 
  u.full_name,
  u.phone,
  u.role,
  rp.id as rider_profile_id,
  rp.vehicle_type,
  rp.is_active
FROM users u
LEFT JOIN rider_profiles rp ON u.id = rp.user_id
WHERE u.role = 'rider';