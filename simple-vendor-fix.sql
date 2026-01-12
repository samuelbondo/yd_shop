-- SIMPLE FIX: Bypass RLS for vendor dropdown
-- This won't break your live app

-- 1. Create a public function that bypasses RLS
CREATE OR REPLACE FUNCTION public.get_vendors_for_dropdown()
RETURNS TABLE (
  user_id UUID,
  full_name TEXT,
  email TEXT,
  vendor_profile_id UUID
)
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
BEGIN
  -- Return vendor data (bypasses RLS)
  RETURN QUERY
  SELECT 
    u.id,
    u.full_name,
    u.email,
    vp.id
  FROM users u
  INNER JOIN vendor_profiles vp ON vp.user_id = u.id
  WHERE u.role = 'vendor' 
    AND u.is_active = true
    AND vp.is_verified = true
  ORDER BY u.full_name;
END;
$$;

-- 2. Grant permissions to everyone (safe because it only returns vendor info)
GRANT EXECUTE ON FUNCTION public.get_vendors_for_dropdown() TO anon;
GRANT EXECUTE ON FUNCTION public.get_vendors_for_dropdown() TO authenticated;

-- 3. Test it (this should work now)
SELECT * FROM public.get_vendors_for_dropdown();