-- Fix for product images URL issue
-- Add missing webp_url field to product_images table

-- Add webp_url column to product_images table
ALTER TABLE product_images 
ADD COLUMN IF NOT EXISTS webp_url TEXT;

-- Update existing URL-based images to populate webp_url with image_url value
-- This ensures existing URL-based images will display correctly
UPDATE product_images 
SET webp_url = image_url 
WHERE webp_url IS NULL 
AND image_url IS NOT NULL 
AND (image_url LIKE 'http%' OR image_url LIKE 'https%');

-- Skip index creation - URLs too long for PostgreSQL index limit

-- Verify the fix
SELECT 
  id,
  product_id,
  image_url,
  webp_url,
  is_primary
FROM product_images 
WHERE image_url IS NOT NULL
LIMIT 10;