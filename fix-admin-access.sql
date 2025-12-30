-- Fix admin access to see all users (Production Ready)

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Users can view their own profile" ON users;
DROP POLICY IF EXISTS "Admins can view all users" ON users;
DROP POLICY IF EXISTS "Users can update their own profile" ON users;
DROP POLICY IF EXISTS "Allow insert for authenticated users" ON users;

-- Create non-recursive policies
CREATE POLICY "Users can view their own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Allow insert for authenticated users" ON users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Admin policy using service role (no recursion)
CREATE POLICY "Admins can manage all users" ON users
  FOR ALL USING (
    auth.jwt() ->> 'role' = 'admin' OR 
    auth.role() = 'service_role'
  );