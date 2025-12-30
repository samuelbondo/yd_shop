-- Add admin function for products (production-safe)
-- Run this in Supabase SQL Editor

-- Create admin function to get all products
CREATE OR REPLACE FUNCTION get_all_products_admin()
RETURNS json
SECURITY DEFINER
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN (
    SELECT json_agg(
      json_build_object(
        'id', p.id,
        'name', p.name,
        'description', p.description,
        'price', p.price,
        'stock_quantity', p.stock_quantity,
        'status', p.status,
        'is_approved', p.is_approved,
        'vendor_id', p.vendor_id,
        'category_id', p.category_id,
        'created_at', p.created_at,
        'updated_at', p.updated_at,
        'category', CASE WHEN c.id IS NOT NULL THEN json_build_object('id', c.id, 'name', c.name) ELSE NULL END,
        'product_images', COALESCE(
          (SELECT json_agg(
            json_build_object(
              'id', pi.id,
              'image_url', pi.image_url,
              'alt_text', pi.alt_text,
              'is_primary', pi.is_primary,
              'sort_order', pi.sort_order,
              'webp_url', pi.webp_url,
              'thumbnail_url', pi.thumbnail_url
            ) ORDER BY pi.sort_order
          ) FROM product_images pi WHERE pi.product_id = p.id),
          '[]'::json
        )
      ) ORDER BY p.created_at DESC
    )
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
  );
END;
$$;

-- Grant execute permission
GRANT EXECUTE ON FUNCTION get_all_products_admin() TO authenticated;