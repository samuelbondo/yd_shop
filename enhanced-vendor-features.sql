-- Enhanced Vendor Features Database Migration
-- This script adds missing fields for the enhanced vendor functionality

-- Add payment preference fields to vendor_profiles table
ALTER TABLE vendor_profiles 
ADD COLUMN IF NOT EXISTS preferred_payment_method VARCHAR(20) DEFAULT 'both' CHECK (preferred_payment_method IN ('mtn_momo', 'airtel_money', 'both')),
ADD COLUMN IF NOT EXISTS auto_accept_payments BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS payment_verification_required BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS minimum_order_amount DECIMAL(10,2) DEFAULT 1000,
ADD COLUMN IF NOT EXISTS payment_instructions TEXT;

-- Add additional fields to product_images table for better variant support
ALTER TABLE product_images 
ADD COLUMN IF NOT EXISTS brand VARCHAR(100),
ADD COLUMN IF NOT EXISTS color VARCHAR(50),
ADD COLUMN IF NOT EXISTS type VARCHAR(100);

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

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_sku ON product_variants(sku) WHERE sku IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_product_variants_active ON product_variants(is_active);

-- Add RLS policies for product_variants
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- Policy for vendors to manage their own product variants
CREATE POLICY "Vendors can manage their product variants" ON product_variants
    FOR ALL USING (
        product_id IN (
            SELECT p.id FROM products p
            JOIN vendor_profiles vp ON p.vendor_id = vp.id
            WHERE vp.user_id = auth.uid()
        )
    );

-- Policy for admins to manage all product variants
CREATE POLICY "Admins can manage all product variants" ON product_variants
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE id = auth.uid() AND role = 'admin'
        )
    );

-- Policy for public to view active product variants
CREATE POLICY "Public can view active product variants" ON product_variants
    FOR SELECT USING (is_active = true);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_product_variants_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_product_variants_updated_at
    BEFORE UPDATE ON product_variants
    FOR EACH ROW
    EXECUTE FUNCTION update_product_variants_updated_at();

-- Add analytics helper functions for vendors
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
    ),
    monthly_revenue AS (
        SELECT 
            TO_CHAR(created_at, 'Mon YYYY') as month,
            SUM(total) as revenue
        FROM orders o, date_range dr
        WHERE o.vendor_id = vendor_id 
        AND o.created_at >= dr.start_date
        GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
        ORDER BY DATE_TRUNC('month', created_at)
    ),
    top_products AS (
        SELECT 
            oi.product_name,
            SUM(oi.quantity) as total_sold,
            SUM(oi.total_price) as total_revenue
        FROM order_items oi
        JOIN orders o ON oi.order_id = o.id, date_range dr
        WHERE o.vendor_id = vendor_id 
        AND o.created_at >= dr.start_date
        GROUP BY oi.product_name
        ORDER BY total_revenue DESC
        LIMIT 5
    )
    SELECT json_build_object(
        'total_orders', os.total_orders,
        'total_revenue', os.total_revenue,
        'avg_order_value', os.avg_order_value,
        'total_products', ps.total_products,
        'monthly_revenue', COALESCE(json_agg(DISTINCT mr.*) FILTER (WHERE mr.month IS NOT NULL), '[]'::json),
        'top_products', COALESCE(json_agg(DISTINCT tp.*) FILTER (WHERE tp.product_name IS NOT NULL), '[]'::json)
    ) INTO result
    FROM order_stats os, product_stats ps
    LEFT JOIN monthly_revenue mr ON true
    LEFT JOIN top_products tp ON true;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_vendor_analytics(UUID, INTEGER) TO authenticated;

-- Add function to get vendor payment settings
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
        'preferred_payment_method', preferred_payment_method,
        'auto_accept_payments', auto_accept_payments,
        'payment_verification_required', payment_verification_required,
        'minimum_order_amount', minimum_order_amount,
        'payment_instructions', payment_instructions
    ) INTO result
    FROM vendor_profiles
    WHERE user_id = vendor_user_id;
    
    RETURN COALESCE(result, '{}'::JSON);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION get_vendor_payment_settings(UUID) TO authenticated;

-- Add comments for documentation
COMMENT ON TABLE product_variants IS 'Stores product variations like different sizes, colors, etc.';
COMMENT ON COLUMN vendor_profiles.preferred_payment_method IS 'Vendor preferred payment method: mtn_momo, airtel_money, or both';
COMMENT ON COLUMN vendor_profiles.auto_accept_payments IS 'Whether to automatically accept payments when proof is uploaded';
COMMENT ON COLUMN vendor_profiles.payment_verification_required IS 'Whether customers must upload payment proof';
COMMENT ON COLUMN vendor_profiles.minimum_order_amount IS 'Minimum order amount in RWF';
COMMENT ON COLUMN vendor_profiles.payment_instructions IS 'Special payment instructions for customers';

-- Create notification for successful migration
DO $$
BEGIN
    RAISE NOTICE 'Enhanced vendor features migration completed successfully!';
    RAISE NOTICE 'Added: payment preferences, product variants, analytics functions';
END $$;