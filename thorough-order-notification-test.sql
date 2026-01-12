-- =====================================================
-- Thorough Testing Script for Order Notification Function and Trigger
-- Run this in your Supabase SQL Editor to perform comprehensive testing
-- =====================================================

-- =====================================================
-- PHASE 1: VERIFICATION OF IMPLEMENTATION
-- =====================================================
-- Check if the function exists and get details
SELECT
  proname as function_name,
  pg_get_function_identity_arguments(oid) as arguments,
  obj_description(oid, 'pg_proc') as description,
  prosrc as function_source
FROM pg_proc
WHERE proname = 'notify_order_insert';

-- Check if the trigger exists and get details
SELECT
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgfoid::regproc as function_name,
  CASE WHEN tgtype & 2 = 2 THEN 'BEFORE' ELSE 'AFTER' END as timing,
  CASE WHEN tgtype & 4 = 4 THEN 'INSERT' WHEN tgtype & 8 = 8 THEN 'DELETE' WHEN tgtype & 16 = 16 THEN 'UPDATE' END as operation,
  tgenabled as enabled
FROM pg_trigger
WHERE tgname = 'orders_notify_trigger';

-- Check if http extension is available and installed
SELECT
  name,
  default_version,
  installed_version,
  CASE WHEN installed_version IS NOT NULL THEN 'INSTALLED' ELSE 'NOT INSTALLED' END as status
FROM pg_available_extensions
WHERE name = 'http';

-- =====================================================
-- PHASE 2: FUNCTIONAL TESTING
-- =====================================================
-- Create a test user for order insertion (if not exists)
INSERT INTO users (id, email, full_name, phone, role, is_active, email_verified)
VALUES (
  '550e8400-e29b-41d4-a716-446655440000'::uuid,
  'test@example.com',
  'Test User',
  '+1234567890',
  'customer',
  true,
  true
) ON CONFLICT (id) DO NOTHING;

-- Create a test product for order insertion (with slug)
INSERT INTO products (
  id, name, description, price, category_id, vendor_id, status, stock_quantity, slug
)
VALUES (
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'Test Product',
  'Test product for order notification testing',
  10.00,
  (SELECT id FROM categories LIMIT 1),
  (SELECT id FROM users WHERE role = 'vendor' LIMIT 1),
  'active',
  100,
  'test-product' -- slug added
)
ON CONFLICT (id) DO NOTHING;

-- Test 1: Insert a test order to trigger the notification
INSERT INTO orders (
  order_number, user_id, subtotal, delivery_fee, total,
  delivery_address, customer_name, customer_phone, customer_email,
  status, created_at
)
VALUES (
  'TEST-ORDER-' || extract(epoch from now())::text,
  '550e8400-e29b-41d4-a716-446655440000'::uuid,
  10.00,
  2.00,
  12.00,
  '123 Test Street, Test City',
  'Test User',
  '+1234567890',
  'test@example.com',
  'pending',
  NOW()
);

-- Insert corresponding order item
INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price)
SELECT
  o.id,
  '550e8400-e29b-41d4-a716-446655440001'::uuid,
  'Test Product',
  1,
  10.00,
  10.00
FROM orders o
WHERE o.order_number LIKE 'TEST-ORDER-%'
ORDER BY o.created_at DESC
LIMIT 1;

-- Insert corresponding payment (valid payment_method)
INSERT INTO payments (
  order_id, amount, payment_method, status,
  proof_image_url, payer_phone, payer_name, created_at
)
SELECT
  o.id,
  12.00,
  'cash_on_delivery', -- fixed to satisfy constraint
  'uploaded',
  'https://example.com/proof.jpg',
  '+1234567890',
  'Test User',
  NOW()
FROM orders o
WHERE o.order_number LIKE 'TEST-ORDER-%'
ORDER BY o.created_at DESC
LIMIT 1;

-- =====================================================
-- PHASE 3: VERIFICATION OF TRIGGER EXECUTION
-- =====================================================
-- Check if the test order was created
SELECT
  id,
  order_number,
  status,
  created_at
FROM orders
WHERE order_number LIKE 'TEST-ORDER-%'
ORDER BY created_at DESC
LIMIT 5;

-- =====================================================
-- PHASE 4: ERROR HANDLING TESTING
-- =====================================================
-- Test HTTP function directly
DO $$
DECLARE
  test_result JSON;
BEGIN
  BEGIN
    SELECT http_post(
      'https://httpbin.org/post',  -- test endpoint
      json_build_object('test', 'true')::TEXT,
      'application/json'
    ) INTO test_result;
    RAISE NOTICE 'HTTP call successful: %', test_result;
  EXCEPTION
    WHEN OTHERS THEN
      RAISE NOTICE 'HTTP call failed (expected for testing): %', SQLERRM;
  END;
END $$;

-- =====================================================
-- PHASE 5: CLEANUP (optional)
-- =====================================================
-- Uncomment to remove test data
-- DELETE FROM payments WHERE order_id IN (
--   SELECT id FROM orders WHERE order_number LIKE 'TEST-ORDER-%'
-- );
-- DELETE FROM order_items WHERE order_id IN (
--   SELECT id FROM orders WHERE order_number LIKE 'TEST-ORDER-%'
-- );
-- DELETE FROM orders WHERE order_number LIKE 'TEST-ORDER-%';
-- DELETE FROM products WHERE id = '550e8400-e29b-41d4-a716-446655440001'::uuid;
-- DELETE FROM users WHERE id = '550e8400-e29b-41d4-a716-446655440000'::uuid;

-- =====================================================
-- PHASE 6: FINAL VERIFICATION
-- =====================================================
SELECT
  'Function exists: ' || COUNT(*)::text as function_check
FROM pg_proc
WHERE proname = 'notify_order_insert'
UNION ALL
SELECT
  'Trigger exists: ' || COUNT(*)::text as trigger_check
FROM pg_trigger
WHERE tgname = 'orders_notify_trigger'
UNION ALL
SELECT
  'HTTP extension: ' || CASE WHEN installed_version IS NOT NULL THEN 'AVAILABLE' ELSE 'NOT AVAILABLE' END as http_check
FROM pg_available_extensions
WHERE name = 'http';
