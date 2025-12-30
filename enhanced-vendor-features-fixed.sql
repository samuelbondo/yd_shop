-- Enhanced Vendor Features Database Migration (Fixed)
-- This script safely adds missing fields for the enhanced vendor functionality

-- Add payment preference fields to vendor_profiles table (only if they don't exist)
DO $$ 
BEGIN
    -- Add preferred_payment_method if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_profiles' AND column_name = 'preferred_payment_method') THEN
        ALTER TABLE vendor_profiles ADD COLUMN preferred_payment_method VARCHAR(20) DEFAULT 'both' CHECK (preferred_payment_method IN ('mtn_momo', 'airtel_money', 'both'));
    END IF;
    
    -- Add auto_accept_payments if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_profiles' AND column_name = 'auto_accept_payments') THEN
        ALTER TABLE vendor_profiles ADD COLUMN auto_accept_payments BOOLEAN DEFAULT false;
    END IF;
    
    -- Add payment_verification_required if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_profiles' AND column_name = 'payment_verification_required') THEN
        ALTER TABLE vendor_profiles ADD COLUMN payment_verification_required BOOLEAN DEFAULT true;
    END IF;
    
    -- Add minimum_order_amount if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_profiles' AND column_name = 'minimum_order_amount') THEN
        ALTER TABLE vendor_profiles ADD COLUMN minimum_order_amount DECIMAL(10,2) DEFAULT 1000;
    END IF;
    
    -- Add payment_instructions if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'vendor_profiles' AND column_name = 'payment_instructions') THEN
        ALTER TABLE vendor_profiles ADD COLUMN payment_instructions TEXT;
    END IF;
END $$;

-- Add additional fields to product_images table for better variant support (only if they don't exist)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'product_images' AND column_name = 'brand') THEN
        ALTER TABLE product_images ADD COLUMN brand VARCHAR(100);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'product_images' AND column_name = 'color') THEN
        ALTER TABLE product_images ADD COLUMN color VARCHAR(50);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'product_images' AND column_name = 'type') THEN
        ALTER TABLE product_images ADD COLUMN type VARCHAR(100);
    END IF;
END $$;

-- Create product_variants table if it doesn't exist
CREATE TABLE IF NOT EXISTS product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE,
    price DECIMAL(10,2),
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    attributes JSONB DEFAULT '{}',
    image_url TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance (only if they don't exist)
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON product_variants(sku) WHERE sku IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_product_variants_active ON product_variants(is_active);

-- Enable RLS on product_variants
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist and recreate them
DO $$ 
BEGIN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Vendors can manage their product variants" ON product_variants;
    DROP POLICY IF EXISTS "Admins can manage all product variants" ON product_variants;
    DROP POLICY IF EXISTS "Public can view active product variants" ON product_variants;
    
    -- Create new policies
    CREATE POLICY "Vendors can manage their product variants" ON product_variants
        FOR ALL USING (
            product_id IN (
                SELECT p.id FROM products p
                JOIN vendor_profiles vp ON p.vendor_id = vp.id
                WHERE vp.user_id = auth.uid()
            )
        );

    CREATE POLICY "Admins can manage all product variants" ON product_variants
        FOR ALL USING (
            EXISTS (
                SELECT 1 FROM users 
                WHERE id = auth.uid() AND role = 'admin'
            )
        );

    CREATE POLICY "Public can view active product variants" ON product_variants
        FOR SELECT USING (is_active = true);
END $$;

-- Create or replace trigger function
CREATE OR REPLACE FUNCTION update_product_variants_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists and create new one
DROP TRIGGER IF EXISTS update_product_variants_updated_at ON product_variants;
CREATE TRIGGER update_product_variants_updated_at
    BEFORE UPDATE ON product_variants
    FOR EACH ROW
    EXECUTE FUNCTION update_product_variants_updated_at();

-- Create or replace analytics function
CREATE OR REPLACE FUNCTION get_vendor_analytics(vendor_user_id UUID, days_back INTEGER DEFAULT 30)
RETURNS JSON AS $$
DECLARE
    vendor_id UUID;
    result JSON;
BEGIN
    -- Get vendor profile ID
    SELECT id INTO vendor_id 
    FROM vendor_profiles 
    WHERE user_id = vendor_user_id;
    
    IF vendor_id IS NULL THEN
        RETURN '{"error": "Vendor profile not found"}'::JSON;
    END IF;
    
    -- Calculate analytics
    WITH date_range AS (
        SELECT NOW() - INTERVAL '1 day' * days_back AS start_date
    ),
    order_stats AS (
        SELECT 
            COUNT(*) as total_orders,
            COALESCE(SUM(total), 0) as total_revenue,
            COALESCE(AVG(total), 0) as avg_order_value
        FROM orders o, date_range dr
        WHERE o.vendor_id = vendor_id 
        AND o.created_at >= dr.start_date
    ),
    product_stats AS (
        SELECT COUNT(*) as total_products
        FROM products 
        WHERE vendor_id = vendor_id
    )
    SELECT json_build_object(
        'total_orders', os.total_orders,
        'total_revenue', os.total_revenue,
        'avg_order_value', os.avg_order_value,
        'total_products', ps.total_products
    ) INTO result
    FROM order_stats os, product_stats ps;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_vendor_analytics(UUID, INTEGER) TO authenticated;

-- Create or replace payment settings function
CREATE OR REPLACE FUNCTION get_vendor_payment_settings(vendor_user_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'momo_number', momo_number,
        'momo_name', momo_name,
        'airtel_number', airtel_number,
        'airtel_name', airtel_name,
        'preferred_payment_method', COALESCE(preferred_payment_method, 'both'),
        'auto_accept_payments', COALESCE(auto_accept_payments, false),
        'payment_verification_required', COALESCE(payment_verification_required, true),
        'minimum_order_amount', COALESCE(minimum_order_amount, 1000),
        'payment_instructions', payment_instructions
    ) INTO result
    FROM vendor_profiles
    WHERE user_id = vendor_user_id;
    
    RETURN COALESCE(result, '{}'::JSON);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_vendor_payment_settings(UUID) TO authenticated;

-- Success notification
DO $$
BEGIN
    RAISE NOTICE 'Enhanced vendor features migration completed successfully!';
    RAISE NOTICE 'Added: payment preferences, product variants, analytics functions';
END $$;