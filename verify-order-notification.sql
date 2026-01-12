-- Verification script for order notification function and trigger
-- Run this in your Supabase SQL Editor to verify the implementation

-- Check if the function exists
SELECT
  proname as function_name,
  pg_get_function_identity_arguments(oid) as arguments,
  obj_description(oid, 'pg_proc') as description
FROM pg_proc
WHERE proname = 'notify_order_insert';

-- Check if the trigger exists
SELECT
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgfoid::regproc as function_name,
  tgtype,
  CASE WHEN tgtype & 2 = 2 THEN 'BEFORE' ELSE 'AFTER' END as timing,
  CASE WHEN tgtype & 4 = 4 THEN 'INSERT' WHEN tgtype & 8 = 8 THEN 'DELETE' WHEN tgtype & 16 = 16 THEN 'UPDATE' END as operation
FROM pg_trigger
WHERE tgname = 'orders_notify_trigger';

-- Check if http_post extension is available (optional, for reference)
SELECT name, default_version, installed_version
FROM pg_available_extensions
WHERE name = 'http';

-- Test query to see if we can call the function (this will fail if function doesn't exist)
-- Uncomment the line below to test (replace with actual order ID)
-- SELECT notify_order_insert();
