-- MINIMAL Fix for Supabase RLS infinite recursion error
-- Only removes recursion, preserves all existing logic

-- Drop only the problematic recursive policies
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Public can view categories" ON categories;
DROP POLICY IF EXISTS "Public can view products" ON products;
DROP POLICY IF EXISTS "Vendors can manage own products" ON products;

-- Create minimal non-recursive policies
CREATE POLICY "users_select_own" ON users
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "categories_public_read" ON categories
    FOR SELECT USING (true);

CREATE POLICY "products_public_read" ON products
    FOR SELECT USING (true);

CREATE POLICY "products_vendor_insert" ON products
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "products_vendor_update" ON products
    FOR UPDATE USING (auth.uid() = vendor_id OR vendor_id IS NULL);

CREATE POLICY "products_vendor_delete" ON products
    FOR DELETE USING (auth.uid() = vendor_id OR vendor_id IS NULL);