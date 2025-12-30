-- =====================================================
-- PRODUCT APPROVAL WORKFLOW & ADMIN PAYMENT FIXES - CORRECTED
-- =====================================================

-- 1. Add admin payment settings to system_settings
INSERT INTO system_settings (key, value, description, created_at, updated_at) 
VALUES (
  'admin_payment_settings',
  '{
    "business_name": "Young Devs Market",
    "momo_number": "0794047261",
    "momo_name": "Young Devs Market",
    "airtel_number": "0731234261",
    "airtel_name": "Young Devs Market",
    "payment_instructions": "Send payment to the number above and upload proof of payment."
  }'::jsonb,
  'Admin payment settings for admin-owned products',
  NOW(),
  NOW()
) ON CONFLICT (key) DO UPDATE SET 
  value = EXCLUDED.value,
  updated_at = NOW();

-- 2. Update ProductService to enforce approval-based visibility
CREATE OR REPLACE FUNCTION get_public_products()
RETURNS TABLE (
  id UUID,
  vendor_id UUID,
  category_id UUID,
  name TEXT,
  slug TEXT,
  description TEXT,
  price DECIMAL(12,2),
  stock_quantity INTEGER,
  status TEXT,
  is_approved BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id, p.vendor_id, p.category_id, p.name, p.slug, p.description,
    p.price, p.stock_quantity, p.status, p.is_approved,
    p.created_at, p.updated_at
  FROM products p
  WHERE p.status = 'active' 
    AND p.is_approved = true 
    AND p.stock_quantity > 0;
END;
$$;

-- 3. Create admin product management function (CORRECTED PARAMETERS)
CREATE OR REPLACE FUNCTION admin_create_product(
  product_name TEXT,
  product_price DECIMAL(12,2),
  stock_quantity INTEGER DEFAULT 0,
  product_description TEXT DEFAULT NULL,
  category_id UUID DEFAULT NULL,
  vendor_id UUID DEFAULT NULL,
  product_images JSONB DEFAULT '[]'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_product_id UUID;
  image_record JSONB;
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin') THEN
    RAISE EXCEPTION 'Access denied. Admin role required';
  END IF;
  
  -- Create product (admin products are auto-approved)
  INSERT INTO products (
    vendor_id, category_id, name, slug, description, price, stock_quantity, 
    status, is_approved, approved_by, approved_at, created_at, updated_at
  ) VALUES (
    vendor_id, category_id, TRIM(product_name),
    LOWER(REPLACE(REPLACE(TRIM(product_name), ' ', '-'), '''', '')),
    TRIM(product_description), product_price, COALESCE(stock_quantity, 0),
    'active', true, auth.uid(), NOW(), NOW(), NOW()
  ) RETURNING id INTO new_product_id;
  
  -- Add images if provided
  IF jsonb_array_length(product_images) > 0 THEN
    FOR image_record IN SELECT * FROM jsonb_array_elements(product_images)
    LOOP
      INSERT INTO product_images (
        product_id, image_url, alt_text, brand, color, type, is_primary, sort_order
      ) VALUES (
        new_product_id, image_record->>'url', COALESCE(image_record->>'description', ''),
        image_record->>'brand', image_record->>'color', image_record->>'type',
        COALESCE((image_record->>'is_primary')::boolean, false),
        COALESCE((image_record->>'sort_order')::integer, 0)
      );
    END LOOP;
  END IF;
  
  RETURN new_product_id;
END;
$$;

-- 4. Update RLS policies for proper access control
DROP POLICY IF EXISTS "Public can view approved products" ON products;
CREATE POLICY "Public can view approved products" ON products
  FOR SELECT USING (status = 'active' AND is_approved = true);

DROP POLICY IF EXISTS "Vendors can view their products" ON products;
CREATE POLICY "Vendors can view their products" ON products
  FOR SELECT USING (
    vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
    (status = 'active' AND is_approved = true)
  );

DROP POLICY IF EXISTS "Admins can view all products" ON products;
CREATE POLICY "Admins can view all products" ON products
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- 5. Grant permissions
GRANT EXECUTE ON FUNCTION get_public_products() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_create_product(TEXT, DECIMAL, INTEGER, TEXT, UUID, UUID, JSONB) TO authenticated;