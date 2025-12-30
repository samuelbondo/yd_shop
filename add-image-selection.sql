-- Add selected image tracking to cart and orders
-- This is backward compatible - existing records will have NULL values

-- Add selected image to cart items
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS selected_image_id UUID REFERENCES product_images(id);

-- Add selected image to order items  
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS selected_image_id UUID REFERENCES product_images(id);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_cart_items_selected_image ON cart_items(selected_image_id);
CREATE INDEX IF NOT EXISTS idx_order_items_selected_image ON order_items(selected_image_id);