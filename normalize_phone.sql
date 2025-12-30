-- 1) Helper function to normalize empty phone to NULL
CREATE OR REPLACE FUNCTION auth.normalize_empty_phone_to_null()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    IF NEW.phone IS NOT NULL AND trim(NEW.phone) = '' THEN
      NEW.phone := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 2) Create trigger for auth.users
DROP TRIGGER IF EXISTS users_normalize_phone_trigger ON auth.users;

CREATE TRIGGER users_normalize_phone_trigger
BEFORE INSERT OR UPDATE ON auth.users
FOR EACH ROW
EXECUTE FUNCTION auth.normalize_empty_phone_to_null();

-- 3) Cleanup existing rows with empty or whitespace-only phones
UPDATE auth.users
SET phone = NULL
WHERE phone IS NOT NULL AND trim(phone) = '';
