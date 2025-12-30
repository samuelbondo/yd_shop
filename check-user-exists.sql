-- Check if user exists for the review
SELECT 
  r.id as review_id,
  r.user_id,
  u.id as user_exists,
  u.full_name,
  u.email
FROM reviews r
LEFT JOIN users u ON r.user_id = u.id
WHERE r.id = '02bbb82e-2e68-4555-ac67-72f0feffad2b';