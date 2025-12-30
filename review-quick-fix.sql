-- QUICK FIX: Review System Issues
-- Run this immediately in Supabase SQL Editor

-- 1. First, run the diagnostic script
SELECT 'DIAGNOSTIC: Checking system status...' as status;

-- Check if RPC function exists
SELECT 'RPC Function Status:' as check_type, 
       CASE WHEN EXISTS (
         SELECT 1 FROM pg_proc WHERE proname = 'get_reviewable_products'
       ) THEN 'EXISTS' ELSE 'MISSING' END as status;

-- 2. Create the RPC function if missing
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

GRANT EXECUTE ON FUNCTION get_reviewable_products TO authenticated;

-- 3. Create test data if no delivered orders exist
DO $$
DECLARE
  customer_id UUID;
  test_product_id UUID;
  test_order_id UUID;
  order_count INTEGER;
BEGIN
  -- Get first customer
  SELECT id INTO customer_id FROM users WHERE role = 'customer' LIMIT 1;
  
  -- Check if customer has delivered orders
  SELECT COUNT(*) INTO order_count 
  FROM orders 
  WHERE user_id = customer_id AND status = 'delivered';
  
  IF customer_id IS NOT NULL AND order_count = 0 THEN
    -- Get first active product
    SELECT id INTO test_product_id FROM products WHERE status = 'active' LIMIT 1;
    
    IF test_product_id IS NOT NULL THEN
      -- Create test delivered order
      INSERT INTO orders (
        order_number, user_id, subtotal, delivery_fee, total,
        delivery_address, customer_name, customer_phone, customer_email,
        status, created_at
      ) VALUES (
        'TEST-DELIVERED-' || EXTRACT(EPOCH FROM NOW())::TEXT,
        customer_id,
        15000,
        1000,
        16000,
        'Test Delivery Address, Nyanza',
        (SELECT full_name FROM users WHERE id = customer_id),
        '+250788123456',
        (SELECT email FROM users WHERE id = customer_id),
        'delivered',
        NOW() - INTERVAL '2 days'
      ) RETURNING id INTO test_order_id;
      
      -- Add order item
      INSERT INTO order_items (
        order_id, product_id, product_name, quantity, unit_price, total_price
      ) VALUES (
        test_order_id,
        test_product_id,
        (SELECT name FROM products WHERE id = test_product_id),
        1,
        15000,
        15000
      );
      
      RAISE NOTICE 'Created test delivered order for customer % with product %', customer_id, test_product_id;
    ELSE
      RAISE NOTICE 'No active products found to create test order';
    END IF;
  ELSE
    RAISE NOTICE 'Customer % already has % delivered orders', customer_id, order_count;
  END IF;
END $$;

-- 4. Test the function
SELECT 'Testing RPC function...' as status;

-- Show results for first customer
DO $$
DECLARE
  customer_id UUID;
  result_count INTEGER;
BEGIN
  SELECT id INTO customer_id FROM users WHERE role = 'customer' LIMIT 1;
  
  IF customer_id IS NOT NULL THEN
    SELECT COUNT(*) INTO result_count 
    FROM get_reviewable_products(customer_id);
    
    RAISE NOTICE 'Customer % has % reviewable products', customer_id, result_count;
  END IF;
END $$;

-- 5. Show summary
SELECT 
  'SUMMARY' as section,
  (SELECT COUNT(*) FROM users WHERE role = 'customer') as total_customers,
  (SELECT COUNT(*) FROM orders WHERE status = 'delivered') as delivered_orders,
  (SELECT COUNT(*) FROM products WHERE status = 'active') as active_products,
  (SELECT COUNT(*) FROM reviews) as total_reviews;

-- Success message
SELECT 'QUICK FIX COMPLETED - Check CustomerDashboard Debug tab' as final_status;