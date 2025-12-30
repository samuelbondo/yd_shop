-- Optional: More specific product visibility policies
-- Choose ONE of these approaches based on your needs

-- OPTION 1: Current (allows everyone including guests)
-- products_public_read with qual: "true"

-- OPTION 2: Only authenticated users can see products
-- DROP POLICY "products_public_read" ON products;
-- CREATE POLICY "products_authenticated_read" ON products
--     FOR SELECT USING (auth.uid() IS NOT NULL);

-- OPTION 3: Only active approved products visible to everyone
-- DROP POLICY "products_public_read" ON products;
-- CREATE POLICY "products_approved_read" ON products
--     FOR SELECT USING (
--         status = 'active' AND 
--         (is_approved = true OR is_approved IS NULL)
--     );

-- OPTION 4: Different visibility for different users
-- DROP POLICY "products_public_read" ON products;
-- CREATE POLICY "products_role_based_read" ON products
--     FOR SELECT USING (
--         CASE 
--             WHEN auth.uid() IS NULL THEN status = 'active' AND is_approved = true  -- Guests see approved only
--             ELSE true  -- Authenticated users see all
--         END
--     );

-- Current setup (OPTION 1) is recommended for e-commerce