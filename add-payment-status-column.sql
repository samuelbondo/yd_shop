-- Add payment_status column to orders table (production safe)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending' 
CHECK (payment_status IN ('pending', 'approved', 'rejected'));

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);

-- Update existing orders to have proper payment status
UPDATE orders 
SET payment_status = CASE 
  WHEN EXISTS (
    SELECT 1 FROM payments p 
    WHERE p.order_id = orders.id 
    AND p.status = 'verified'
  ) THEN 'approved'
  WHEN EXISTS (
    SELECT 1 FROM payments p 
    WHERE p.order_id = orders.id 
    AND p.status = 'rejected'
  ) THEN 'rejected'
  ELSE 'pending'
END
WHERE payment_status IS NULL;