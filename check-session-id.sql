-- Check if session_id column exists
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'carts' AND column_name = 'session_id';

-- If it doesn't exist, add it
ALTER TABLE carts ADD COLUMN IF NOT EXISTS session_id TEXT;