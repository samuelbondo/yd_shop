-- SQL script to create missing RPC functions for admin product management
-- Run this in your Supabase SQL editor

-- Function to get all products for admin with proper joins
CREATE OR REPLACE FUNCTION get_all_products_admin()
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
BEGIN
  RETURN QUERY
  SELECT 
    p.*,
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
  ORDER BY p.created_at DESC;
END;
$$;

-- Function to get all users for admin (if not exists)
CREATE OR REPLACE FUNCTION get_all_users_admin()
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
BEGIN
  RETURN QUERY
  SELECT 
    u.id,
    u.email,
    u.full_name,
    u.role,
    u.is_active,
    u.created_at
  FROM users u
  ORDER BY u.created_at DESC;
END;
$$;

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION get_all_products_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION get_all_users_admin() TO authenticated;