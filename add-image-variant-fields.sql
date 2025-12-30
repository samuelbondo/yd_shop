-- Add variant fields to product_images table for better product organization
-- This allows storing brand, color, and type information for each product image

ALTER TABLE product_images 
ADD COLUMN IF NOT EXISTS brand TEXT,
ADD COLUMN IF NOT EXISTS color TEXT,
ADD COLUMN IF NOT EXISTS type TEXT;

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_product_images_brand ON product_images(brand);
CREATE INDEX IF NOT EXISTS idx_product_images_color ON product_images(color);
CREATE INDEX IF NOT EXISTS idx_product_images_type ON product_images(type);

-- Update RLS policies to include new fields (if needed)
-- The existing policies should work fine with the new columns