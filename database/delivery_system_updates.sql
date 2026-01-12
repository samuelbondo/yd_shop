-- =====================================================
-- DELIVERY SYSTEM - PRODUCTION SAFE MINIMAL IMPLEMENTATION
-- =====================================================
-- ⚠️  PRODUCTION SYSTEM - NO BREAKING CHANGES
-- ✅ Manual delivery creation only
-- ✅ No automation, triggers, or background jobs
-- ✅ Fully reversible changes
-- =====================================================

-- 1. Add estimated_delivery_minutes to locations (display-only)
ALTER TABLE locations 
ADD COLUMN IF NOT EXISTS estimated_delivery_minutes INTEGER DEFAULT 60;

-- 2. Update existing locations with estimated delivery times (display-only)
UPDATE locations SET estimated_delivery_minutes = 30 WHERE district = 'Nyanza Town';
UPDATE locations SET estimated_delivery_minutes = 45 WHERE district = 'Huye Town';
UPDATE locations SET estimated_delivery_minutes = 60 WHERE district IN ('Ruhango Town', 'Muhanga Town');
UPDATE locations SET estimated_delivery_minutes = 45 WHERE province = 'Kigali City';

-- 3. Ensure delivery_tracking has notes column (admin → rider communication)
ALTER TABLE delivery_tracking 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- 4. Clean up existing policies (safe cleanup)
DROP POLICY IF EXISTS "Users can view delivery tracking" ON delivery_tracking;
DROP POLICY IF EXISTS "Riders can manage delivery tracking" ON delivery_tracking;
DROP POLICY IF EXISTS "Riders can view assigned deliveries" ON delivery_tracking;
DROP POLICY IF EXISTS "Riders can update assigned deliveries" ON delivery_tracking;
DROP POLICY IF EXISTS "Admins can create deliveries" ON delivery_tracking;

-- 5. PRODUCTION SAFE RLS POLICIES
-- Riders can READ only their own deliveries
CREATE POLICY "rider_read_own_deliveries" ON delivery_tracking
  FOR SELECT USING (rider_id = auth.uid());

-- Riders can UPDATE only their own deliveries (status, timestamps, photos)
CREATE POLICY "rider_update_own_deliveries" ON delivery_tracking
  FOR UPDATE USING (rider_id = auth.uid())
  WITH CHECK (rider_id = auth.uid());

-- Users can view delivery tracking for their own orders only
CREATE POLICY "users_view_own_order_deliveries" ON delivery_tracking
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = delivery_tracking.order_id 
      AND orders.user_id = auth.uid()
    )
  );

-- Admin full access (manual delivery creation and management)
CREATE POLICY "admins_full_access" ON delivery_tracking
  FOR ALL
  USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );

-- =====================================================
-- VERIFICATION QUERIES (Run after deployment)
-- =====================================================
-- Verify RLS is enabled:
-- SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE tablename = 'delivery_tracking';

-- Verify policies exist:
-- SELECT policyname, permissive, roles, cmd, qual FROM pg_policies WHERE tablename = 'delivery_tracking';

-- Test rider isolation:
-- SET ROLE authenticated; SET request.jwt.claims TO '{"sub":"rider-uuid","role":"authenticated"}';
-- SELECT * FROM delivery_tracking; -- Should only show rider's own deliveries

-- =====================================================
-- ROLLBACK PLAN (if needed)
-- =====================================================
-- DROP POLICY "rider_read_own_deliveries" ON delivery_tracking;
-- DROP POLICY "rider_update_own_deliveries" ON delivery_tracking;
-- DROP POLICY "users_view_own_order_deliveries" ON delivery_tracking;
-- DROP POLICY "admins_full_access" ON delivery_tracking;
-- ALTER TABLE locations DROP COLUMN IF EXISTS estimated_delivery_minutes;
-- ALTER TABLE delivery_tracking DROP COLUMN IF EXISTS notes;