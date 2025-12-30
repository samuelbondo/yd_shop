-- RPC function for updating order status
CREATE OR REPLACE FUNCTION update_order_status(
  order_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update order status
  UPDATE orders 
  SET 
    status = new_status,
    updated_at = NOW(),
    cancellation_reason = CASE 
      WHEN new_status = 'cancelled' THEN notes 
      ELSE cancellation_reason 
    END,
    cancelled_at = CASE 
      WHEN new_status = 'cancelled' THEN NOW() 
      ELSE cancelled_at 
    END,
    delivered_at = CASE 
      WHEN new_status = 'delivered' THEN NOW() 
      ELSE delivered_at 
    END
  WHERE id = order_id;
  
  -- If order doesn't exist, raise exception
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
END;
$$;