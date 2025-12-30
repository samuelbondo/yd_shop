-- Quick Review System Diagnostic and Fix
-- Run this in Supabase SQL Editor to diagnose and fix review issues

-- 1. Check if customer has any orders
SELECT 
  u.email,
  u.full_name,
  COUNT(o.id) as total_orders,
  COUNT(CASE WHEN o.status = 'delivered' THEN 1 END) as delivered_orders
FROM users u
LEFT JOIN orders o ON u.id = o.user_id
WHERE u.role = 'customer'
GROUP BY u.id, u.email, u.full_name
ORDER BY u.created_at DESC;

-- 2. Check order items for delivered orders
SELECT 
  o.order_number,
  o.status,
  o.user_id,
  oi.product_name,
  oi.product_id,
  p.name as actual_product_name
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN products p ON oi.product_id = p.id
WHERE o.status = 'delivered'
ORDER BY o.created_at DESC
LIMIT 10;

-- 3. Create some test delivered orders for testing (ONLY FOR DEVELOPMENT)
-- Replace 'your-customer-user-id' with actual customer user ID
/*
DO $$
DECLARE
  customer_id UUID;
  test_order_id UUID;
  test_product_id UUID;
BEGIN
  -- Get a customer user ID
  SELECT id INTO customer_id FROM users WHERE role = 'customer' LIMIT 1;
  
  -- Get a product ID
  SELECT id INTO test_product_id FROM products WHERE status = 'active' LIMIT 1;
  
  IF customer_id IS NOT NULL AND test_product_id IS NOT NULL THEN
    -- Create a test delivered order
    INSERT INTO orders (
      order_number, user_id, subtotal, delivery_fee, total,
      delivery_address, customer_name, customer_phone, customer_email,
      status, created_at
    ) VALUES (
      'TEST-' || EXTRACT(EPOCH FROM NOW())::TEXT,
      customer_id,
      10000,
      1000,
      11000,
      'Test Address, Nyanza',
      (SELECT full_name FROM users WHERE id = customer_id),
      '+250788000000',
      (SELECT email FROM users WHERE id = customer_id),
      'delivered',
      NOW() - INTERVAL '1 day'
    ) RETURNING id INTO test_order_id;
    
    -- Add order item
    INSERT INTO order_items (
      order_id, product_id, product_name, quantity, unit_price, total_price
    ) VALUES (
      test_order_id,
      test_product_id,
      (SELECT name FROM products WHERE id = test_product_id),
      1,
      10000,
      10000
    );
    
    RAISE NOTICE 'Created test order % for customer %', test_order_id, customer_id;
  ELSE
    RAISE NOTICE 'No customer or product found for test order creation';
  END IF;
END $$;
*/

-- 4. Fix the getReviewableProducts function in ReviewService
-- This creates a simpler RPC function that works better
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
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    oi.product_id,
    oi.product_name,
    o.id as order_id,
    o.order_number,
    COALESCE(p.vendor_id, '00000000-0000-0000-0000-000000000000'::UUID) as vendor_id,
    o.created_at,
    COALESCE(p.images, ARRAY[]::TEXT[]) as product_images
  FROM order_items oi
  JOIN orders o ON oi.order_id = o.id
  LEFT JOIN products p ON oi.product_id = p.id
  WHERE o.user_id = customer_user_id
    AND o.status = 'delivered'
    AND NOT EXISTS (
      SELECT 1 FROM reviews r 
      WHERE r.user_id = customer_user_id 
        AND r.product_id = oi.product_id 
        AND r.order_id = o.id
    )
  ORDER BY o.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- 5. Grant permissions
GRANT EXECUTE ON FUNCTION get_reviewable_products TO authenticated;

-- 6. Test the function (replace with actual customer user ID)
-- SELECT * FROM get_reviewable_products('your-customer-user-id');

-- 7. Create a simple function to mark orders as delivered (for testing)
CREATE OR REPLACE FUNCTION mark_order_delivered(order_number_param TEXT)
RETURNS VOID
SECURITY DEFINER
AS $$
BEGIN
  UPDATE orders 
  SET status = 'delivered', updated_at = NOW()
  WHERE order_number = order_number_param;
  
  RAISE NOTICE 'Order % marked as delivered', order_number_param;
END;
$$ LANGUAGE plpgsql;

GRANT EXECUTE ON FUNCTION mark_order_delivered TO authenticated;

-- 8. Show current review system status
SELECT 
  'Orders' as table_name,
  COUNT(*) as total_count,
  COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_count
FROM orders
UNION ALL
SELECT 
  'Reviews' as table_name,
  COUNT(*) as total_count,
  COUNT(CASE WHEN is_approved = true THEN 1 END) as approved_count
FROM reviews
UNION ALL
SELECT 
  'Products' as table_name,
  COUNT(*) as total_count,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_count
FROM products;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Review system diagnostic completed!';
  RAISE NOTICE 'Check the query results above to see:';
  RAISE NOTICE '1. Customer orders and delivery status';
  RAISE NOTICE '2. Available products for review';
  RAISE NOTICE '3. System status summary';
  RAISE NOTICE '';
  RAISE NOTICE 'To test reviews:';
  RAISE NOTICE '1. Ensure customer has delivered orders';
  RAISE NOTICE '2. Use mark_order_delivered(''ORDER-NUMBER'') to mark orders as delivered';
  RAISE NOTICE '3. Check customer dashboard for reviewable products';
END $$;