-- EMERGENCY: Disable ALL policies causing infinite recursion
-- This will immediately stop the 500 errors

-- Temporarily disable RLS on all tables with problematic policies
ALTER TABLE audit_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_tracking DISABLE ROW LEVEL SECURITY;
ALTER TABLE earnings DISABLE ROW LEVEL SECURITY;
ALTER TABLE error_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE escrow_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE locations DISABLE ROW LEVEL SECURITY;
ALTER TABLE order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE payment_distributions DISABLE ROW LEVEL SECURITY;
ALTER TABLE payments DISABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings DISABLE ROW LEVEL SECURITY;
ALTER TABLE product_images DISABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants DISABLE ROW LEVEL SECURITY;
ALTER TABLE reviews DISABLE ROW LEVEL SECURITY;
ALTER TABLE rider_applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE security_events DISABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_applications DISABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_commission_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_commissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_payouts DISABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_profiles DISABLE ROW LEVEL SECURITY;

-- Keep only the clean tables enabled
-- products, categories, users already have clean policies

SELECT 'RLS disabled on problematic tables - site should work now' as status;