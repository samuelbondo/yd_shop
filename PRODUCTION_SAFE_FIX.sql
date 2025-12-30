-- PRODUCTION SAFE FIX
-- Drop all existing policies first
DROP POLICY IF EXISTS "reviews_select" ON reviews;
DROP POLICY IF EXISTS "reviews_insert" ON reviews;
DROP POLICY IF EXISTS "reviews_update" ON reviews;
DROP POLICY IF EXISTS "Anyone can view approved reviews" ON reviews;
DROP POLICY IF EXISTS "Users can create reviews" ON reviews;
DROP POLICY IF EXISTS "Users can update their reviews" ON reviews;
DROP POLICY IF EXISTS "Users can delete their reviews" ON reviews;

-- Create simple policies without recursion
CREATE POLICY "reviews_public_read" ON reviews 
  FOR SELECT USING (is_approved = true);

CREATE POLICY "reviews_authenticated_insert" ON reviews 
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "reviews_owner_update" ON reviews 
  FOR UPDATE USING (auth.jwt() ->> 'sub' = user_id::text);