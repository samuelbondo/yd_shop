-- Fix the role update trigger to avoid accessing raw_user_meta_data on old record
-- Run this in Supabase SQL Editor

CREATE OR REPLACE FUNCTION update_user_jwt_role()
RETURNS trigger AS $$
BEGIN
  -- Only update JWT if role actually changed
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    -- Update JWT with new role
    UPDATE auth.users 
    SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || 
      jsonb_build_object('role', NEW.role)
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS update_jwt_role_trigger ON users;
CREATE TRIGGER update_jwt_role_trigger
  AFTER UPDATE OF role ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_user_jwt_role();