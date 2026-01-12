-- SQL script to create missing RPC functions for admin product management
-- Run this in your Supabase SQL editor

-- Function to get all products for admin with proper joins
CREATE OR REPLACE FUNCTION get_all_products_admin(
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  vendor_id uuid,
  category_id uuid,
  name text,
  slug text,
  description text,
  price decimal,
  compare_price decimal,
  cost_price decimal,
  stock_quantity integer,
  low_stock_threshold integer,
  sku text,
  status text,
  is_featured boolean,
  weight decimal,
  dimensions text,
  tags text[],
  location_id uuid,
  views integer,
  rating decimal,
  total_reviews integer,
  created_at timestamptz,
  updated_at timestamptz,
  is_approved boolean,
  approved_by uuid,
  approved_at timestamptz,
  rejection_reason text,
  product_images json
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_admin_role text;
BEGIN
  SELECT u.role INTO current_admin_role
  FROM public.users u
  WHERE u.id = auth.uid();

  IF current_admin_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT 
    p.id,
    p.vendor_id,
    p.category_id,
    p.name,
    p.slug,
    p.description,
    p.price,
    p.compare_price,
    p.cost_price,
    p.stock_quantity,
    p.low_stock_threshold,
    p.sku,
    p.status,
    p.is_featured,
    p.weight,
    p.dimensions,
    p.tags,
    p.location_id,
    p.views,
    p.rating,
    p.total_reviews,
    p.created_at,
    p.updated_at,
    p.is_approved,
    p.approved_by,
    p.approved_at,
    p.rejection_reason,
    COALESCE(
      json_agg(
        json_build_object(
          'id', pi.id,
          'image_url', pi.image_url,
          'alt_text', pi.alt_text,
          'brand', pi.brand,
          'color', pi.color,
          'type', pi.type,
          'is_primary', pi.is_primary,
          'sort_order', pi.sort_order,
          'webp_url', pi.webp_url,
          'thumbnail_url', pi.thumbnail_url
        ) ORDER BY pi.sort_order
      ) FILTER (WHERE pi.id IS NOT NULL),
      '[]'::json
    ) as product_images
  FROM products p
  LEFT JOIN product_images pi ON p.id = pi.product_id
  GROUP BY p.id
  ORDER BY p.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- Function to get all users for admin (if not exists)
CREATE OR REPLACE FUNCTION get_all_users_admin(
  p_limit int DEFAULT 50,
  p_offset int DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  email text,
  full_name text,
  role text,
  is_active boolean,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_admin_role text;
BEGIN
  SELECT u.role INTO current_admin_role
  FROM public.users u
  WHERE u.id = auth.uid();

  IF current_admin_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  RETURN QUERY
  SELECT 
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.is_active,
    u.created_at
  FROM users u
  ORDER BY u.created_at DESC
  LIMIT p_limit OFFSET p_offset;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_all_products_admin(int, int) TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users_admin(int, int) TO authenticated;

-- Create audit table for admin actions
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL,
  action text NOT NULL,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

-- Admin function for controlled profile creation
-- This ensures profiles are only created through admin approval, not UI or triggers

CREATE OR REPLACE FUNCTION admin_change_user_role(
  p_target_user_id uuid,
  p_new_role text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  current_admin_role text;
BEGIN
  -- Enforce admin identity from auth context
  SELECT u.role
  INTO current_admin_role
  FROM public.users u
  WHERE u.id = auth.uid();

  IF current_admin_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Unauthorized: Admin access required';
  END IF;

  -- Validate role
  IF p_new_role NOT IN ('customer', 'vendor', 'rider', 'admin') THEN
    RAISE EXCEPTION 'Invalid role specified';
  END IF;

  -- Ensure target user exists
  IF NOT EXISTS (
    SELECT 1 FROM users WHERE id = p_target_user_id
  ) THEN
    RAISE EXCEPTION 'Target user does not exist';
  END IF;

  -- Prevent downgrading rider with active orders
  IF p_new_role <> 'rider' AND EXISTS (
    SELECT 1
    FROM orders o
    JOIN rider_profiles rp ON rp.id = o.rider_id
    WHERE rp.user_id = p_target_user_id
      AND o.status IN ('assigned','picked_up','in_transit')
  ) THEN
    RAISE EXCEPTION 'Cannot change role: rider has active orders';
  END IF;

  -- Update role
  UPDATE users
  SET role = p_new_role,
      updated_at = now()
  WHERE id = p_target_user_id;

  -- Create role-specific profile if needed
  IF p_new_role = 'vendor' THEN
    INSERT INTO vendor_profiles (
      user_id,
      business_name,
      business_description,
      created_at,
      updated_at
    )
    VALUES (
      p_target_user_id,
      '',
      '',
      now(),
      now()
    )
    ON CONFLICT (user_id) DO NOTHING;

  ELSIF p_new_role = 'rider' THEN
    INSERT INTO rider_profiles (
      user_id,
      vehicle_type,
      vehicle_plate,
      license_number,
      created_at,
      updated_at
    )
    VALUES (
      p_target_user_id,
      '',
      '',
      '',
      now(),
      now()
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  -- Log admin action
  INSERT INTO audit_logs (actor_user_id, action, metadata)
  VALUES (
    auth.uid(),
    'admin_change_user_role',
    json_build_object(
      'target_user_id', p_target_user_id,
      'new_role', p_new_role
    )
  );

  RETURN json_build_object(
    'success', true,
    'user_id', p_target_user_id,
    'new_role', p_new_role
  );
END;
$$;

GRANT EXECUTE ON FUNCTION admin_change_user_role(uuid, text) TO authenticated;