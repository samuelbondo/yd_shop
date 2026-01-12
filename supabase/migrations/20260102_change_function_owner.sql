-- Make functions SECURITY DEFINER
ALTER FUNCTION public.handle_user_insert() SECURITY DEFINER;
ALTER FUNCTION public.auto_create_vendor_profile() SECURITY DEFINER;
ALTER FUNCTION public.create_vendor_order(vendor_id_param uuid, order_data jsonb, order_items jsonb) SECURITY DEFINER;

-- Change function owner to service_role
ALTER FUNCTION public.handle_user_insert() OWNER TO service_role;
ALTER FUNCTION public.auto_create_vendor_profile() OWNER TO service_role;
ALTER FUNCTION public.create_vendor_order(vendor_id_param uuid, order_data jsonb, order_items jsonb) OWNER TO service_role;
