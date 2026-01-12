-- Trigger to automatically calculate delivery fee when orders are created
CREATE OR REPLACE FUNCTION calculate_order_delivery_fee()
RETURNS TRIGGER AS $$
BEGIN
  -- Only calculate if delivery_location_id is provided and delivery_fee is not set
  IF NEW.delivery_location_id IS NOT NULL AND (NEW.delivery_fee IS NULL OR NEW.delivery_fee = 0) THEN
    NEW.delivery_fee := calculate_delivery_fee(NEW.delivery_location_id, NEW.subtotal);
    NEW.total := NEW.subtotal + NEW.delivery_fee;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_calculate_delivery_fee ON orders;
CREATE TRIGGER trigger_calculate_delivery_fee
  BEFORE INSERT OR UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION calculate_order_delivery_fee();