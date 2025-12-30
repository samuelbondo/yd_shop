-- PRODUCTION USER SYNC SYSTEM
-- Automatic triggers to keep users table and auth.users in perfect sync
-- Run ONCE and forget - handles all future user operations automatically

-- 1. Function to sync user profile on auth changes
CREATE OR REPLACE FUNCTION sync_user_profile()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT (new user signup)
  IF TG_OP = 'INSERT' THEN
    INSERT INTO users (
      id, 
      email, 
      full_name, 
      phone, 
      role, 
      is_active, 
      email_verified, 
      created_at, 
      updated_at
    ) VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
      NEW.raw_user_meta_data->>'phone',
      COALESCE(NEW.raw_user_meta_data->>'role', 'customer'),
      true,
      NEW.email_confirmed_at IS NOT NULL,
      NEW.created_at,
      NEW.updated_at
    )
    ON CONFLICT (id) DO UPDATE SET
      email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, users.full_name),
      phone = COALESCE(EXCLUDED.phone, users.phone),
      email_verified = EXCLUDED.email_verified,
      updated_at = NOW();
    
    RETURN NEW;
  END IF;

  -- Handle UPDATE (profile changes, email verification, etc.)
  IF TG_OP = 'UPDATE' THEN
    UPDATE users SET
      email = NEW.email,
      full_name = COALESCE(NEW.raw_user_meta_data->>'full_name', users.full_name),
      phone = COALESCE(NEW.raw_user_meta_data->>'phone', users.phone),
      role = COALESCE(NEW.raw_user_meta_data->>'role', users.role),
      email_verified = NEW.email_confirmed_at IS NOT NULL,
      updated_at = NOW()
    WHERE id = NEW.id;
    
    RETURN NEW;
  END IF;

  -- Handle DELETE (user deletion)
  IF TG_OP = 'DELETE' THEN
    UPDATE users SET 
      is_active = false,
      updated_at = NOW()
    WHERE id = OLD.id;
    
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Function to sync auth metadata when users table changes
CREATE OR REPLACE FUNCTION sync_auth_metadata()
RETURNS TRIGGER AS $$
BEGIN
  -- Update auth.users metadata when users table changes
  UPDATE auth.users SET
    raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || 
    jsonb_build_object(
      'full_name', NEW.full_name,
      'phone', NEW.phone,
      'role', NEW.role,
      'email_verified', NEW.email_verified,
      'phone_verified', false
    ),
    updated_at = NOW()
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Create triggers for automatic sync
DROP TRIGGER IF EXISTS trigger_sync_user_profile ON auth.users;
CREATE TRIGGER trigger_sync_user_profile
  AFTER INSERT OR UPDATE OR DELETE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION sync_user_profile();

DROP TRIGGER IF EXISTS trigger_sync_auth_metadata ON users;
CREATE TRIGGER trigger_sync_auth_metadata
  AFTER UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION sync_auth_metadata();

-- 4. Function for admin role changes (call from your app)
CREATE OR REPLACE FUNCTION admin_change_user_role(
  user_id UUID,
  new_role TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  -- Validate role
  IF new_role NOT IN ('customer', 'vendor', 'rider', 'admin') THEN
    RAISE EXCEPTION 'Invalid role: %', new_role;
  END IF;
  
  -- Update users table (trigger will sync to auth automatically)
  UPDATE users SET 
    role = new_role,
    updated_at = NOW()
  WHERE id = user_id;
  
  -- Check if update was successful
  IF FOUND THEN
    RETURN TRUE;
  ELSE
    RETURN FALSE;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Grant necessary permissions
GRANT EXECUTE ON FUNCTION admin_change_user_role(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION sync_user_profile() TO postgres;
GRANT EXECUTE ON FUNCTION sync_auth_metadata() TO postgres;