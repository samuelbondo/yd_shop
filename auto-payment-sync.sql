-- Create trigger to auto-sync payment status
CREATE OR REPLACE FUNCTION sync_payment_status()
RETURNS TRIGGER AS $$
BEGIN
  -- When payment status changes to verified, update order payment_status
  IF NEW.status = 'verified' AND OLD.status != 'verified' THEN
    UPDATE orders 
    SET payment_status = 'approved'
    WHERE id = NEW.order_id;
  END IF;
  
  -- When payment status changes to rejected, update order payment_status
  IF NEW.status = 'rejected' AND OLD.status != 'rejected' THEN
    UPDATE orders 
    SET payment_status = 'rejected'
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