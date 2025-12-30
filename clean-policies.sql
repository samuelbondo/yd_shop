-- Remove duplicate policies
DROP POLICY IF EXISTS "Allow guest cart operations" ON carts;
DROP POLICY IF EXISTS "Allow guest cart items operations" ON cart_items;

-- Keep only the secure policies that should work
-- "Secure cart access" and "Secure cart items access" should remain