-- Drop and recreate get_featured_testimonials function
DROP FUNCTION IF EXISTS get_featured_testimonials(INTEGER);

CREATE OR REPLACE FUNCTION get_featured_testimonials(limit_count INTEGER DEFAULT 3)
RETURNS TABLE (
  id UUID,
  customer_name TEXT,
  customer_location TEXT,
  customer_avatar_url TEXT,
  testimonial_text TEXT,
  rating INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    COALESCE(u.full_name, 'Anonymous') as customer_name,
    'Rwanda' as customer_location,
    u.avatar_url as customer_avatar_url,
    r.comment as testimonial_text,
    r.rating
  FROM reviews r
  LEFT JOIN users u ON r.user_id = u.id
  WHERE r.is_approved = true 
    AND r.comment IS NOT NULL 
    AND r.comment != ''
    AND r.rating >= 4
  ORDER BY r.created_at DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_featured_testimonials(INTEGER) TO anon, authenticated;