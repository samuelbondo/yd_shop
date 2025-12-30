-- Optimize products query with proper indexing
CREATE INDEX IF NOT EXISTS idx_products_status_approved ON products(status, is_approved) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active, sort_order) WHERE is_active = true;

-- Create optimized view for public products
CREATE OR REPLACE VIEW public_products_view AS
SELECT 
  p.*,
  c.id as category_id,
  c.name as category_name,
  COALESCE(
    (SELECT json_agg(
      json_build_object(
        'id', pi.id,
        'image_url', pi.image_url,
        'alt_text', pi.alt_text,
        'is_primary', pi.is_primary,
        'sort_order', pi.sort_order
      ) ORDER BY pi.sort_order
    ) FROM product_images pi WHERE pi.product_id = p.id),
    '[]'::json
  ) as product_images
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
WHERE p.status = 'active' 
  AND (p.is_approved IS TRUE OR p.is_approved IS NULL)
ORDER BY p.created_at DESC;

-- Create function for fast product fetching
CREATE OR REPLACE FUNCTION get_public_products_fast()
RETURNS TABLE (
  id uuid,
  name text,
  description text,
  price numeric,
  stock_quantity integer,
  status text,
  is_featured boolean,
  category_id uuid,
  category_name text,
  product_images json,
  created_at timestamptz,
  rating numeric
) 
LANGUAGE sql
STABLE
AS $$
  SELECT 
    p.id,
    p.name,
    p.description,
    p.price,
    p.stock_quantity,
    p.status,
    p.is_featured,
    p.category_id,
    c.name as category_name,
    COALESCE(
      (SELECT json_agg(
        json_build_object(
          'id', pi.id,
          'image_url', pi.image_url,
          'alt_text', pi.alt_text,
          'is_primary', pi.is_primary
        ) ORDER BY pi.sort_order
      ) FROM product_images pi WHERE pi.product_id = p.id LIMIT 3),
      '[]'::json
    ) as product_images,
    p.created_at,
    COALESCE(p.rating, 0) as rating
  FROM products p
  LEFT JOIN categories c ON p.category_id = c.id
  WHERE p.status = 'active' 
    AND (p.is_approved IS TRUE OR p.is_approved IS NULL)
  ORDER BY p.is_featured DESC, p.created_at DESC;
$$;