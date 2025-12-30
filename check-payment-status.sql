-- Check payment status for the specific order
SELECT 
  o.id,
  o.order_number,
  o.status as order_status,
  o.payment_status,
  p.status as payment_table_status,
  p.verified_at
FROM orders o
LEFT JOIN payments p ON o.id = p.order_id
WHERE o.order_number = 'YDM-MJK4T01U';

-- Update payment_status in orders table if payment is verified
UPDATE orders 
SET payment_status = 'approved'
WHERE id IN (
  SELECT o.id 
  FROM orders o
  JOIN payments p ON o.id = p.order_id
  WHERE p.status = 'verified' 
    AND (o.payment_status IS NULL OR o.payment_status = 'pending')
);