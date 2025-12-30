-- Disable all constraints and policies temporarily
ALTER TABLE users DISABLE ROW LEVEL SECURITY;

-- Make full_name nullable temporarily
ALTER TABLE users ALTER COLUMN full_name DROP NOT NULL;

-- Re-enable RLS with minimal policy
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Simple policy that allows everything for now
CREATE POLICY "Allow all operations" ON users
  FOR ALL
  USING (true)
  WITH CHECK (true);