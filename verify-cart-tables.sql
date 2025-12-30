-- Verify cart tables exist and have correct structure
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_name IN ('carts', 'cart_items')
ORDER BY table_name, ordinal_position;

-- Check if RLS is enabled
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('carts', 'cart_items');

-- Test cart creation (replace with actual user ID)
INSERT INTO carts (user_id) VALUES ('test-user-id') 
ON CONFLICT DO NOTHING;

-- Check if cart was created
SELECT * FROM carts WHERE user_id = 'test-user-id';