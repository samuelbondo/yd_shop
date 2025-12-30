-- Add password tracking column
ALTER TABLE users
ADD COLUMN IF NOT EXISTS password_set_at TIMESTAMPTZ;

-- Create RPC function to mark password as set
CREATE OR REPLACE FUNCTION mark_password_set(user_id uuid)
RETURNS void
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE users
  SET password_set_at = now()
  WHERE id = user_id;
END;
$$;