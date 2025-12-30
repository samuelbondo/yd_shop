-- Update product ratings and ensure reviews show customer names
SELECT refresh_product_ratings();

-- Check if reviews are properly linked and approved
SELECT 
  r.id,
  r.is_approved,
  r.rating,
  u.full_name as customer_name,
  p.name as product_name
FROM reviews r
JOIN users u ON r.user_id = u.id
JOIN products p ON r.product_id = p.id
WHERE r.is_approved = true;