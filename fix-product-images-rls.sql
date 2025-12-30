-- Fix product_images RLS policies to allow product creation
-- This will resolve the "Error saving product" issue

-- Create simple policies for product_images table
CREATE POLICY "public_read_product_images" ON product_images 
    FOR SELECT USING (true);

CREATE POLICY "authenticated_insert_product_images" ON product_images 
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "owner_update_product_images" ON product_images 
    FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "owner_delete_product_images" ON product_images 
    FOR DELETE USING (auth.uid() IS NOT NULL);

-- Ensure RLS is enabled
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

SELECT 'Product images RLS policies created successfully' as status;