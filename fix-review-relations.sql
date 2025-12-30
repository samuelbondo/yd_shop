-- Fix missing customer and vendor info in reviews
-- Run this in Supabase SQL Editor

-- Check current review data structure
SELECT 
  r.id,
  r.user_id,
  r.vendor_id,
  u.full_name as customer_name,
  u.email as customer_email,
  vp.business_name as vendor_name
FROM reviews r
LEFT JOIN users u ON r.user_id = u.id
LEFT JOIN vendor_profiles vp ON r.vendor_id = vp.id
LIMIT 5;

-- Update reviews to have proper vendor_id if missing
UPDATE reviews 
SET vendor_id = (
  SELECT p.vendor_id 
  FROM products p 
  WHERE p.id = reviews.product_id
)
WHERE vendor_id IS NULL;