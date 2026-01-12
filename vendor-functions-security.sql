-- VENDOR FUNCTIONS SECURITY AUDIT IMPLEMENTATION
-- Based on security classification: Frontend Safe vs Backend Only

-- =============================================
-- REVOKE ALL EXISTING PERMISSIONS (Clean Slate)
-- =============================================

REVOKE ALL ON FUNCTION get_current_vendor_profile() FROM authenticated;
REVOKE ALL ON FUNCTION get_vendor_payment_info(vendor_profile_id uuid) FROM authenticated;
REVOKE ALL ON FUNCTION get_vendor_payment_settings(vendor_user_id uuid) FROM authenticated;
REVOKE ALL ON FUNCTION get_vendor_analytics(vendor_user_id uuid, days_back integer) FROM authenticated;
REVOKE ALL ON FUNCTION get_vendor_commission_summary(p_vendor_id uuid) FROM authenticated;
REVOKE ALL ON FUNCTION get_vendor_orders_summary(vendor_uuid uuid) FROM authenticated;
REVOKE ALL ON FUNCTION auto_create_vendor_profile() FROM authenticated;
REVOKE ALL ON FUNCTION create_vendor_profile_on_user_creation() FROM authenticated;
REVOKE ALL ON FUNCTION calculate_vendor_commission() FROM authenticated;
REVOKE ALL ON FUNCTION update_vendor_commissions_updated_at() FROM authenticated;
REVOKE ALL ON FUNCTION create_vendor_order(vendor_id_param uuid, order_data jsonb, order_items jsonb) FROM authenticated;
REVOKE ALL ON FUNCTION approve_vendor_application(application_id uuid, admin_id uuid) FROM authenticated;
REVOKE ALL ON FUNCTION approve_vendor_application(application_id uuid, approval_status text, rejection_reason text) FROM authenticated;

-- =============================================
-- GRANT PERMISSIONS TO FRONTEND-SAFE FUNCTIONS
-- =============================================

-- ✅ SAFE FOR FRONTEND - Read-only vendor functions
GRANT EXECUTE ON FUNCTION get_current_vendor_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_payment_info(vendor_profile_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_payment_settings(vendor_user_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_analytics(vendor_user_id uuid, days_back integer) TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_commission_summary(p_vendor_id uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_orders_summary(vendor_uuid uuid) TO authenticated;

-- =============================================
-- BACKEND-ONLY FUNCTIONS (NO FRONTEND ACCESS)
-- =============================================

-- ❌ BACKEND ONLY - Keep restricted to service_role
-- These functions are SECURITY DEFINER and perform sensitive operations
-- NEVER grant these to authenticated role:
-- - auto_create_vendor_profile()
-- - create_vendor_profile_on_user_creation()
-- - calculate_vendor_commission()
-- - update_vendor_commissions_updated_at()
-- - create_vendor_order(uuid, jsonb, jsonb)
-- - approve_vendor_application(uuid)

-- Ensure service_role has access to backend functions
GRANT EXECUTE ON FUNCTION auto_create_vendor_profile() TO service_role;
GRANT EXECUTE ON FUNCTION create_vendor_profile_on_user_creation() TO service_role;
GRANT EXECUTE ON FUNCTION calculate_vendor_commission() TO service_role;
GRANT EXECUTE ON FUNCTION update_vendor_commissions_updated_at() TO service_role;
GRANT EXECUTE ON FUNCTION create_vendor_order(vendor_id_param uuid, order_data jsonb, order_items jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION approve_vendor_application(application_id uuid, admin_id uuid) TO service_role;
GRANT EXECUTE ON FUNCTION approve_vendor_application(application_id uuid, approval_status text, rejection_reason text) TO service_role;

-- =============================================
-- VERIFICATION QUERY
-- =============================================

-- Verify permissions are correctly set
SELECT 
    p.proname as function_name,
    pg_get_function_identity_arguments(p.oid) as arguments,
    CASE 
        WHEN has_function_privilege('authenticated', p.oid, 'EXECUTE') THEN '✅ Frontend Safe'
        ELSE '❌ Backend Only'
    END as frontend_access,
    CASE 
        WHEN has_function_privilege('service_role', p.oid, 'EXECUTE') THEN '✅ Service Role'
        ELSE '❌ No Service Role'
    END as backend_access
FROM pg_proc p
WHERE p.proname LIKE '%vendor%'
    AND p.pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
ORDER BY 
    CASE WHEN has_function_privilege('authenticated', p.oid, 'EXECUTE') THEN 1 ELSE 2 END,
    p.proname;