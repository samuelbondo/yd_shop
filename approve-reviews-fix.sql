-- Simple function to update product ratings
CREATE OR REPLACE FUNCTION refresh_product_ratings()
RETURNS void
LANGUAGE plpgsql
AS $$
BEGIN
  -- Update all products with their current review stats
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
    ), 0);
END;
$$;

-- Auto-approve all existing reviews and refresh ratings
UPDATE reviews SET is_approved = true WHERE is_approved = false;
SELECT refresh_product_ratings();