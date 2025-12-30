-- Fix duplicate foreign key constraints causing PGRST201 error
-- Remove the duplicate foreign key constraint

ALTER TABLE product_images 
DROP CONSTRAINT IF EXISTS product_images_product_fk;

-- Keep only the standard named constraint: product_images_product_id_fkey
-- This should resolve the "more than one relationship was found" error