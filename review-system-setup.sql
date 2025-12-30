-- Review System Setup and Admin Approval Flow
-- Run this in your Supabase SQL Editor

-- 1. Ensure reviews table has proper structure and constraints
ALTER TABLE reviews 
ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS is_verified_purchase BOOLEAN DEFAULT false;

-- 2. Create index for better performance
CREATE INDEX IF NOT EXISTS idx_reviews_product_approved ON reviews(product_id, is_approved);
CREATE INDEX IF NOT EXISTS idx_reviews_user_product ON reviews(user_id, product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_vendor_approved ON reviews(vendor_id, is_approved);

-- 3. Update RLS policies for reviews
DROP POLICY IF EXISTS "Anyone can view approved reviews" ON reviews;
CREATE POLICY "Anyone can view approved reviews" ON reviews
  FOR SELECT USING (is_approved = true);

DROP POLICY IF EXISTS "Users can create reviews" ON reviews;
CREATE POLICY "Users can create reviews" ON reviews
  FOR INSERT WITH CHECK (
    user_id::text = auth.uid()::text AND
    -- Ensure user can only review products from their delivered orders
    EXISTS (
      SELECT 1 FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      WHERE o.user_id::text = auth.uid()::text
      AND o.status = 'delivered'
      AND oi.product_id = product_id
    )
  );

DROP POLICY IF EXISTS "Users can update their reviews" ON reviews;
CREATE POLICY "Users can update their own pending reviews" ON reviews
  FOR UPDATE USING (
    user_id::text = auth.uid()::text AND is_approved = false
  );

DROP POLICY IF EXISTS "Users can delete their reviews" ON reviews;
CREATE POLICY "Users can delete their own reviews" ON reviews
  FOR DELETE USING (user_id::text = auth.uid()::text);

-- Admin policies for review management
CREATE POLICY "Admins can view all reviews" ON reviews
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "Admins can update review status" ON reviews
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

CREATE POLICY "Admins can delete reviews" ON reviews
  FOR DELETE USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- 4. Create function to automatically update product ratings when reviews are approved
CREATE OR REPLACE FUNCTION update_product_rating()
RETURNS TRIGGER AS $$
BEGIN
  -- Only update when review is approved or unapproved
  IF (TG_OP = 'UPDATE' AND OLD.is_approved != NEW.is_approved) OR 
     (TG_OP = 'INSERT' AND NEW.is_approved = true) OR
     (TG_OP = 'DELETE' AND OLD.is_approved = true) THEN
    
    -- Update product rating and review count
    UPDATE products 
    SET 
      rating = COALESCE((
        SELECT AVG(rating)::DECIMAL(3,2) 
        FROM reviews 
        WHERE product_id = COALESCE(NEW.product_id, OLD.product_id) 
        AND is_approved = true
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*) 
        FROM reviews 
        WHERE product_id = COALESCE(NEW.product_id, OLD.product_id) 
        AND is_approved = true
      ), 0),
      updated_at = NOW()
    WHERE id = COALESCE(NEW.product_id, OLD.product_id);
    
    -- Update vendor rating
    UPDATE vendor_profiles 
    SET 
      rating = COALESCE((
        SELECT AVG(r.rating)::DECIMAL(3,2)
        FROM reviews r
        JOIN products p ON r.product_id = p.id
        WHERE p.vendor_id = vendor_profiles.id
        AND r.is_approved = true
      ), 0),
      total_reviews = COALESCE((
        SELECT COUNT(*)
        FROM reviews r
        JOIN products p ON r.product_id = p.id
        WHERE p.vendor_id = vendor_profiles.id
        AND r.is_approved = true
      ), 0),
      updated_at = NOW()
    WHERE id = COALESCE(NEW.vendor_id, OLD.vendor_id);
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 5. Create triggers for automatic rating updates
DROP TRIGGER IF EXISTS trigger_update_product_rating ON reviews;
CREATE TRIGGER trigger_update_product_rating
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_product_rating();

-- 6. Create function for admin to approve/reject reviews with notifications
CREATE OR REPLACE FUNCTION admin_review_action(
  review_id UUID,
  action TEXT, -- 'approve' or 'reject'
  admin_id UUID,
  reason TEXT DEFAULT NULL
)
RETURNS VOID
SECURITY DEFINER
AS $$
DECLARE
  review_record RECORD;
BEGIN
  -- Get review details
  SELECT r.*, u.full_name as user_name, p.name as product_name
  INTO review_record
  FROM reviews r
  JOIN users u ON r.user_id = u.id
  JOIN products p ON r.product_id = p.id
  WHERE r.id = review_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Review not found';
  END IF;
  
  -- Update review status
  IF action = 'approve' THEN
    UPDATE reviews 
    SET is_approved = true, updated_at = NOW()
    WHERE id = review_id;
    
    -- Send approval notification
    PERFORM safe_send_notification(
      review_record.user_id,
      'system',
      'Review Approved',
      'Your review for "' || review_record.product_name || '" has been approved and is now visible to other customers.',
      jsonb_build_object('review_id', review_id, 'product_id', review_record.product_id)
    );
    
  ELSIF action = 'reject' THEN
    UPDATE reviews 
    SET is_approved = false, updated_at = NOW()
    WHERE id = review_id;
    
    -- Send rejection notification
    PERFORM safe_send_notification(
      review_record.user_id,
      'system',
      'Review Not Approved',
      'Your review for "' || review_record.product_name || '" was not approved.' || 
      CASE WHEN reason IS NOT NULL THEN ' Reason: ' || reason ELSE '' END,
      jsonb_build_object('review_id', review_id, 'product_id', review_record.product_id, 'reason', reason)
    );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 7. Grant permissions
GRANT EXECUTE ON FUNCTION admin_review_action TO authenticated;
GRANT EXECUTE ON FUNCTION update_product_rating TO authenticated;

-- 8. Insert some sample data for testing (optional)
-- This will only work if you have existing users, products, and orders
/*
-- Example: Insert a sample review (replace UUIDs with actual ones from your database)
INSERT INTO reviews (
  user_id, product_id, vendor_id, order_id, rating, title, comment, is_verified_purchase, is_approved
) VALUES (
  'your-customer-user-id',
  'your-product-id', 
  'your-vendor-id',
  'your-order-id',
  5,
  'Great product!',
  'Really happy with this purchase. Fast delivery and good quality.',
  true,
  false -- Will need admin approval
);
*/

-- 9. Create view for admin review management
CREATE OR REPLACE VIEW admin_review_queue AS
SELECT 
  r.id,
  r.rating,
  r.title,
  r.comment,
  r.is_approved,
  r.is_verified_purchase,
  r.created_at,
  u.full_name as customer_name,
  u.email as customer_email,
  p.name as product_name,
  vp.business_name as vendor_name,
  o.order_number
FROM reviews r
JOIN users u ON r.user_id = u.id
JOIN products p ON r.product_id = p.id
JOIN vendor_profiles vp ON r.vendor_id = vp.id
LEFT JOIN orders o ON r.order_id = o.id
ORDER BY r.created_at DESC;

-- Grant access to admin view
GRANT SELECT ON admin_review_queue TO authenticated;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Review system setup completed successfully!';
  RAISE NOTICE 'Features enabled:';
  RAISE NOTICE '- Customer review submission (requires delivered orders)';
  RAISE NOTICE '- Admin review approval/rejection with notifications';
  RAISE NOTICE '- Automatic product and vendor rating updates';
  RAISE NOTICE '- Review display on product pages';
  RAISE NOTICE '- Admin review management interface';
END $$;