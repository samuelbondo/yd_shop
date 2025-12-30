-- Check review visibility issues
-- Run this in Supabase SQL Editor

-- 1. Check if reviews exist and their approval status
SELECT 
  r.id,
  r.rating,
  r.comment,
  r.is_approved,
  r.created_at,
  p.name as product_name,
  u.full_name as customer_name
FROM reviews r
JOIN products p ON r.product_id = p.id
JOIN users u ON r.user_id = u.id
ORDER BY r.created_at DESC;

-- 2. Auto-approve all existing reviews (temporary fix)
UPDATE reviews 
SET is_approved = true 
WHERE is_approved = false;

-- 3. Check if products have images array properly formatted
SELECT 
  id,
  name,
  images,
  rating,
  total_reviews
FROM products 
WHERE id IN (
  SELECT DISTINCT product_id FROM reviews
);

-- 4. Update product ratings and review counts
UPDATE products 
SET 
  rating = COALESCE((
    SELECT AVG(rating)::DECIMAL(3,2) 
    FROM reviews 
    WHERE product_id = products.id AND is_approved = true
  ), 0),
  total_reviews = COALESCE((
    SELECT COUNT(*) 
    FROM reviews 
    WHERE product_id = products.id AND is_approved = true
  ), 0)
WHERE id IN (
  SELECT DISTINCT product_id FROM reviews
);