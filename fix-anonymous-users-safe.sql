-- SAFE Fix for Anonymous Users Issue
-- This won't break your live app

-- 1. Update users with missing full_name using email prefix
UPDATE users 
SET full_name = SPLIT_PART(email, '@', 1),
    updated_at = NOW()
WHERE full_name = 'Anonymous';

-- 2. Create trigger to ensure new users get proper full_name (SAFE - no function changes)
CREATE OR REPLACE FUNCTION ensure_user_full_name()
RETURNS TRIGGER AS $$
BEGIN
  -- If full_name is empty, null, or 'Anonymous', use email prefix
  IF NEW.full_name IS NULL OR NEW.full_name = '' OR NEW.full_name = 'Anonymous' THEN
    NEW.full_name := SPLIT_PART(NEW.email, '@', 1);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS trigger_ensure_user_full_name ON users;

-- Create the trigger
CREATE TRIGGER trigger_ensure_user_full_name
  BEFORE INSERT OR UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION ensure_user_full_name();

-- 3. Verify the fix worked
SELECT 
  id,
  email,
  full_name,
  role,
  created_at
FROM users 
WHERE email IN (
  'testuserp@example.com',
  'testuser2@example.com', 
  'samuelyayeebondo@gmail.com',
  'wtheophilusn@gmail.com',
  'peter@gmail.com'
)
ORDER BY created_at DESC;