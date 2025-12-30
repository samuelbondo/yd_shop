-- Enhanced payment sync with order status updates
CREATE OR REPLACE FUNCTION sync_payment_status()
RETURNS TRIGGER AS $$
BEGIN
  -- When payment status changes to verified, update order payment_status
  IF NEW.status = 'verified' AND OLD.status != 'verified' THEN
    UPDATE orders 
    SET payment_status = 'approved',
        status = CASE 
          WHEN status = 'pending' THEN 'confirmed'
          ELSE status
        END,
        updated_at = NOW()
    WHERE id = NEW.order_id;
  END IF;
  
  -- When payment status changes to rejected, update order payment_status
  IF NEW.status = 'rejected' AND OLD.status != 'rejected' THEN
    UPDATE orders 
    SET payment_status = 'rejected',
        updated_at = NOW()
    WHERE id = NEW.order_id;
  END IF;
  
  -- When payment proof is uploaded, update status
  IF NEW.status = 'uploaded' AND OLD.status = 'pending' THEN
    UPDATE orders 
    SET payment_status = 'pending',
        updated_at = NOW()
    WHERE id = NEW.order_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to payments table
DROP TRIGGER IF EXISTS payment_status_sync ON payments;
CREATE TRIGGER payment_status_sync
  AFTER UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION sync_payment_status();

-- Function to get vendor orders summary
CREATE OR REPLACE FUNCTION get_vendor_orders_summary(vendor_uuid UUID)
RETURNS TABLE (
  total_orders BIGINT,
  pending_orders BIGINT,
  confirmed_orders BIGINT,
  total_revenue DECIMAL,
  pending_revenue DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_orders,
    COUNT(*) FILTER (WHERE o.status = 'pending') as pending_orders,
    COUNT(*) FILTER (WHERE o.status IN ('confirmed', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered')) as confirmed_orders,
    COALESCE(SUM(o.total), 0) as total_revenue,
    COALESCE(SUM(o.total) FILTER (WHERE o.payment_status = 'pending'), 0) as pending_revenue
  FROM orders o
  WHERE o.vendor_id = vendor_uuid OR (vendor_uuid IS NULL AND o.vendor_id IS NULL);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;