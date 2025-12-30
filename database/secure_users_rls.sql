-- Keep RLS enabled for security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON users;
DROP POLICY IF EXISTS "Enable select for users based on user_id" ON users;
DROP POLICY IF EXISTS "Enable update for users based on user_id" ON users;

-- Allow signup (insert) for anyone during registration
CREATE POLICY "Allow signup" ON users
  FOR INSERT
  WITH CHECK (true);

-- Allow users to read their own profile
CREATE POLICY "Users read own profile" ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Allow users to update their own profile  
CREATE POLICY "Users update own profile" ON users
  FOR UPDATE
  USING (auth.uid() = id);