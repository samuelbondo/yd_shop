-- Product Approval System and Admin Payment Settings Migration

-- Add approval fields to products table
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id),
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Add admin payment settings to system_settings
INSERT INTO system_settings (key, value, description) 
VALUES (
  'admin_payment_settings',
  '{
    "mtn_momo_number": "",
    "mtn_momo_name": "Young Devs Ltd",
    "airtel_number": "",
    "airtel_name": "Young Devs Ltd",
    "payment_instructions": "Payment will be processed by Young Devs Market administration."
  }',
  'Admin payment settings for admin-created products'
) ON CONFLICT (key) DO NOTHING;

-- Update RLS policies for products to include approval status
DROP POLICY IF EXISTS "Public can view active products" ON products;
CREATE POLICY "Public can view approved active products" ON products
  FOR SELECT USING (status = 'active' AND is_approved = true);

-- Policy for vendors to see their own products (approved or not)
DROP POLICY IF EXISTS "Vendors can view their products" ON products;
CREATE POLICY "Vendors can view their products" ON products
  FOR SELECT USING (
    vendor_id IN (
      SELECT vp.id FROM vendor_profiles vp WHERE vp.user_id = auth.uid()
    )
  );

-- Policy for admins to see all products
DROP POLICY IF EXISTS "Admins can view all products" ON products;
CREATE POLICY "Admins can view all products" ON products
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Function to approve product
CREATE OR REPLACE FUNCTION approve_product(
  product_id UUID,
  admin_id UUID
) RETURNS BOOLEAN AS $$
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = admin_id AND role = 'admin') THEN
    RETURN FALSE;
  END IF;
  
  -- Approve the product
  UPDATE products 
  SET 
    is_approved = true,
    approved_by = admin_id,
    approved_at = NOW(),
    rejection_reason = NULL
  WHERE id = product_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to reject product
CREATE OR REPLACE FUNCTION reject_product(
  product_id UUID,
  admin_id UUID,
  reason TEXT
) RETURNS BOOLEAN AS $$
BEGIN
  -- Check if user is admin
  IF NOT EXISTS (SELECT 1 FROM users WHERE id = admin_id AND role = 'admin') THEN
    RETURN FALSE;
  END IF;
  
  -- Reject the product
  UPDATE products 
  SET 
    is_approved = false,
    approved_by = admin_id,
    approved_at = NOW(),
    rejection_reason = reason
  WHERE id = product_id;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION approve_product(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION reject_product(UUID, UUID, TEXT) TO authenticated;

-- Update existing products to be approved (for backward compatibility)
UPDATE products SET is_approved = true WHERE is_approved IS NULL OR is_approved = false;

-- Create notification for successful migration
DO $$
BEGIN
    RAISE NOTICE 'Product approval system migration completed successfully!';
    RAISE NOTICE 'Added: approval fields, admin payment settings, RLS policies, approval functions';
END $$;