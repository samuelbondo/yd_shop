-- Check what data structure is returned for product reviews
SELECT 
  r.*,
  u.full_name,
  u.avatar_url
FROM reviews r
LEFT JOIN users u ON r.user_id = u.id
WHERE r.product_id = (SELECT id FROM products WHERE name = 'Phone' LIMIT 1)
  AND r.is_approved = true;