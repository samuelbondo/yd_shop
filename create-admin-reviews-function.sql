-- Simple direct query for admin reviews
CREATE OR REPLACE FUNCTION get_admin_reviews()
RETURNS TABLE (
  id UUID,
  rating INTEGER,
  title TEXT,
  comment TEXT,
  is_approved BOOLEAN,
  created_at TIMESTAMPTZ,
  customer_name TEXT,
  customer_email TEXT,
  product_name TEXT,
  vendor_name TEXT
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
    r.is_approved,
    r.created_at,
    u.full_name as customer_name,
    u.email as customer_email,
    p.name as product_name,
    vp.business_name as vendor_name
  FROM reviews r
  LEFT JOIN users u ON r.user_id = u.id
  LEFT JOIN products p ON r.product_id = p.id
  LEFT JOIN vendor_profiles vp ON r.vendor_id = vp.id
  ORDER BY r.created_at DESC;
END;
$$;