-- SAFE PRODUCTION USER SYNC
-- ONE-WAY ONLY: auth.users → users table
-- NO bi-directional sync, NO trigger loops, NO role conflicts

-- 1. Safe function: auth → users sync only
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Only handle INSERT (new signups)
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
      'customer', -- ALWAYS customer, never from metadata
      true,
      NEW.email_confirmed_at IS NOT NULL,
      NEW.created_at,
      NEW.updated_at
    )
    ON CONFLICT (id) DO NOTHING; -- Prevent duplicates
    
    RETURN NEW;
  END IF;

  -- Handle email verification updates only
  IF TG_OP = 'UPDATE' AND OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
    UPDATE users SET
      email_verified = true,
      updated_at = NOW()
    WHERE id = NEW.id;
    
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Safe trigger: auth → users only
DROP TRIGGER IF EXISTS trigger_handle_new_user ON auth.users;
CREATE TRIGGER trigger_handle_new_user
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- 3. Admin role change function (safe)
CREATE OR REPLACE FUNCTION admin_change_user_role(
  user_id UUID,
  new_role TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  IF new_role NOT IN ('customer', 'vendor', 'rider', 'admin') THEN
    RAISE EXCEPTION 'Invalid role: %', new_role;
  END IF;
  
  -- Update ONLY users table, never auth
  UPDATE users SET 
    role = new_role,
    updated_at = NOW()
  WHERE id = user_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Grant permissions
GRANT EXECUTE ON FUNCTION admin_change_user_role(UUID, TEXT) TO authenticated;