-- CRITICAL PRODUCTION FIX - CORRECTED
-- Run this in Supabase SQL Editor immediately

-- 1. Fix infinite recursion in reviews policies
DROP POLICY IF EXISTS "Users can manage their own reviews" ON reviews;
DROP POLICY IF EXISTS "Users can view all reviews" ON reviews;
DROP POLICY IF EXISTS "Enable read access for all users" ON reviews;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON reviews;
DROP POLICY IF EXISTS "Anyone can view approved reviews" ON reviews;
DROP POLICY IF EXISTS "Users can create reviews" ON reviews;
DROP POLICY IF EXISTS "Users can update their reviews" ON reviews;
DROP POLICY IF EXISTS "Users can delete their reviews" ON reviews;

-- Simple policies without recursion
CREATE POLICY "reviews_select" ON reviews FOR SELECT USING (true);
CREATE POLICY "reviews_insert" ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reviews_update" ON reviews FOR UPDATE USING (auth.uid() = user_id);

-- 2. Add payment_status column if missing
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';

-- 3. Fix payment status not updating orders
UPDATE orders 
SET status = 'delivered', updated_at = NOW()
WHERE payment_status = 'approved' AND status = 'pending';

-- 4. Ensure RPC function exists
CREATE OR REPLACE FUNCTION get_reviewable_products(customer_user_id UUID)
RETURNS TABLE (
  product_id UUID,
  product_name TEXT,
  order_id UUID,
  order_number TEXT,
  vendor_id UUID,
  created_at TIMESTAMPTZ,
  product_images TEXT[]
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    p.id as product_id,
    p.name as product_name,
    o.id as order_id,
    o.order_number,
    p.vendor_id,
    o.created_at,
    ARRAY[]::TEXT[] as product_images
  FROM orders o
  JOIN order_items oi ON o.id = oi.order_id
  JOIN products p ON oi.product_id = p.id
  WHERE o.user_id = customer_user_id
    AND o.status = 'delivered'
    AND NOT EXISTS (
      SELECT 1 FROM reviews r 
      WHERE r.user_id = customer_user_id 
        AND r.product_id = p.id 
        AND r.order_id = o.id
    );
END;
$$;