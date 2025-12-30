-- Fix payment status sync issue
UPDATE orders 
SET payment_status = 'approved'
WHERE id = '315c7897-fcb5-4310-b9d6-85d80a942495';

-- Fix all orders with verified payments but pending status
UPDATE orders 
SET payment_status = 'approved'
WHERE id IN (
  SELECT o.id 
  FROM orders o
  JOIN payments p ON o.id = p.order_id
  WHERE p.status = 'verified' 
    AND o.payment_status = 'pending'
);