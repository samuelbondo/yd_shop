-- Create RPC function for product reviews with customer names
CREATE OR REPLACE FUNCTION get_product_reviews(product_id_param UUID)
RETURNS TABLE (
  id UUID,
  rating INTEGER,
  title TEXT,
  comment TEXT,
  is_verified_purchase BOOLEAN,
  created_at TIMESTAMPTZ,
  customer_name TEXT,
  avatar_url TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    r.rating,
    r.title,
    r.comment,
    r.is_verified_purchase,
    r.created_at,
    u.full_name as customer_name,
    u.avatar_url
  FROM reviews r
  LEFT JOIN users u ON r.user_id = u.id
  WHERE r.product_id = product_id_param
    AND r.is_approved = true
  ORDER BY r.created_at DESC;
END;
$$;