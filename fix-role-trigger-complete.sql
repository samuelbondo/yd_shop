-- Complete fix for role change trigger error
-- Run this in Supabase SQL Editor

-- Drop the problematic trigger completely
DROP TRIGGER IF EXISTS update_jwt_role_trigger ON users;
DROP FUNCTION IF EXISTS update_user_jwt_role();

-- Create a new, safer function that doesn't reference OLD record fields
CREATE OR REPLACE FUNCTION update_user_jwt_role()
RETURNS trigger AS $$
BEGIN
  -- Update JWT with new role (only use NEW record)
  UPDATE auth.users 
  SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || 
    jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger again
CREATE TRIGGER update_jwt_role_trigger
  AFTER UPDATE OF role ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_user_jwt_role();