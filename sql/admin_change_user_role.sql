-- Admin function for controlled profile creation
-- This ensures profiles are only created through admin approval, not UI or triggers

CREATE OR REPLACE FUNCTION admin_change_user_role(
  p_target_user_id uuid,
  p_new_role text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_admin_role text;
BEGIN
  -- Enforce admin identity from auth context
  SELECT role
  INTO current_admin_role
  FROM users
  WHERE id = auth.uid();

  IF current_admin_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  -- Validate role
  IF p_new_role NOT IN ('customer', 'vendor', 'rider', 'admin') THEN
    RAISE EXCEPTION 'Invalid role specified';
  END IF;

  -- Ensure target user exists
  IF NOT EXISTS (
    SELECT 1 FROM users WHERE id = p_target_user_id
  ) THEN
    RAISE EXCEPTION 'Target user does not exist';
  END IF;

  -- Update role
  UPDATE users
  SET role = p_new_role,
      updated_at = now()
  WHERE id = p_target_user_id;

  -- Create role-specific profile if needed
  IF p_new_role = 'vendor' THEN
    INSERT INTO vendor_profiles (
      user_id,
      business_name,
      business_description,
      created_at,
      updated_at
    )
    VALUES (
      p_target_user_id,
      '',
      '',
      now(),
      now()
    )
    ON CONFLICT (user_id) DO NOTHING;

  ELSIF p_new_role = 'rider' THEN
    INSERT INTO rider_profiles (
      user_id,
      vehicle_type,
      vehicle_plate,
      license_number,
      created_at,
      updated_at
    )
    VALUES (
      p_target_user_id,
      '',
      '',
      '',
      now(),
      now()
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN json_build_object(
    'success', true,
    'user_id', p_target_user_id,
    'new_role', p_new_role
  );
END;
$$;

GRANT EXECUTE ON FUNCTION admin_change_user_role(uuid, text) TO authenticated;