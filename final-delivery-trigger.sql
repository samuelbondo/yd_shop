-- Final delivery fee trigger with correct parameter names
CREATE OR REPLACE FUNCTION calculate_delivery_fee(
  p_location_id UUID,
  p_order_total DECIMAL DEFAULT 0
)
RETURNS DECIMAL AS $$
DECLARE
  base_fee DECIMAL;
  min_free_delivery DECIMAL;
BEGIN
  -- Get base delivery fee for location
  SELECT delivery_fee INTO base_fee
  FROM locations
  WHERE id = p_location_id;
  
  -- Get minimum order for free delivery from settings
  SELECT (value->>'min_order_free_delivery')::DECIMAL INTO min_free_delivery
  FROM system_settings
  WHERE key = 'delivery_settings';
  
  -- Return 0 if order qualifies for free delivery
  IF p_order_total >= COALESCE(min_free_delivery, 50000) THEN
    RETURN 0;
  END IF;
  
  RETURN COALESCE(base_fee, 1000);
END;
$$ LANGUAGE plpgsql;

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