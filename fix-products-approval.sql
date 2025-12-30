-- Fix Products Approval System
-- This script adds the missing is_approved column and related functionality

-- Add approval fields to products table if they don't exist
DO $$ 
BEGIN
    -- Add is_approved column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'products' AND column_name = 'is_approved') THEN
        ALTER TABLE products ADD COLUMN is_approved BOOLEAN DEFAULT true;
        RAISE NOTICE 'Added is_approved column to products table';
    END IF;
    
    -- Add approved_by column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'products' AND column_name = 'approved_by') THEN
        ALTER TABLE products ADD COLUMN approved_by UUID REFERENCES users(id);
        RAISE NOTICE 'Added approved_by column to products table';
    END IF;
    
    -- Add approved_at column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'products' AND column_name = 'approved_at') THEN
        ALTER TABLE products ADD COLUMN approved_at TIMESTAMPTZ;
        RAISE NOTICE 'Added approved_at column to products table';
    END IF;
    
    -- Add rejection_reason column
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'products' AND column_name = 'rejection_reason') THEN
        ALTER TABLE products ADD COLUMN rejection_reason TEXT;
        RAISE NOTICE 'Added rejection_reason column to products table';
    END IF;
END $$;

-- Update existing products to be approved by default
UPDATE products SET is_approved = true WHERE is_approved IS NULL;

-- Create or replace the approve_product function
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

-- Create or replace the reject_product function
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

-- Update RLS policies for better product visibility
DROP POLICY IF EXISTS "Anyone can view active products" ON products;
DROP POLICY IF EXISTS "Public can view approved active products" ON products;
DROP POLICY IF EXISTS "Vendors can view their products" ON products;
DROP POLICY IF EXISTS "Admins can view all products" ON products;
DROP POLICY IF EXISTS "Vendors can manage their products" ON products;
DROP POLICY IF EXISTS "Admins can manage all products" ON products;

-- Create comprehensive policies
CREATE POLICY "Public can view approved active products" ON products
  FOR SELECT USING (
    status = 'active' AND 
    (is_approved = true OR is_approved IS NULL)
  );

CREATE POLICY "Vendors can view their products" ON products
  FOR SELECT USING (
    vendor_id IN (
      SELECT vp.id FROM vendor_profiles vp WHERE vp.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all products" ON products
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Ensure vendors can still manage their products
CREATE POLICY "Vendors can manage their products" ON products
  FOR ALL USING (
    vendor_id IN (
      SELECT vp.id FROM vendor_profiles vp WHERE vp.user_id = auth.uid()
    )
  );

-- Admins can manage all products
CREATE POLICY "Admins can manage all products" ON products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
    )
  );