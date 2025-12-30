-- Fix infinite recursion in reviews policy
DROP POLICY IF EXISTS "Users can manage their own reviews" ON reviews;
DROP POLICY IF EXISTS "Users can view all reviews" ON reviews;

-- Simple, non-recursive policies
CREATE POLICY "Users can insert their own reviews" ON reviews
  FOR INSERT WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can view reviews" ON reviews
  FOR SELECT USING (true);

CREATE POLICY "Users can update their own reviews" ON reviews
  FOR UPDATE USING (auth.uid() = customer_id);

-- Fix payment status update function
CREATE OR REPLACE FUNCTION update_payment_status(
  order_id_param UUID,
  new_status TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  -- Update order status
  UPDATE orders 
  SET 
    status = CASE 
      WHEN new_status = 'approved' THEN 'delivered'
      WHEN new_status = 'failed' THEN 'cancelled'
      ELSE status
    END,
    payment_status = new_status,
    updated_at = NOW()
  WHERE id = order_id_param;

  -- Return updated order
  SELECT json_build_object(
    'success', true,
    'order_id', order_id_param,
    'status', status,
    'payment_status', payment_status
  ) INTO result
  FROM orders 
  WHERE id = order_id_param;

  RETURN result;
END;
$$;

-- Update existing pending orders to delivered if payment approved
UPDATE orders 
SET status = 'delivered' 
WHERE payment_status = 'approved' AND status = 'pending';