-- =============================================
-- COMPLETE DATABASE SETUP FOR PRODUCTION
-- =============================================

-- 1. CREATE MISSING TABLES
-- =============================================

-- Payment Distribution Table
CREATE TABLE IF NOT EXISTS payment_distributions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    platform_commission DECIMAL(10,2) NOT NULL DEFAULT 0,
    vendor_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- Escrow Transactions Table
CREATE TABLE IF NOT EXISTS escrow_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'released', 'refunded')),
    held_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    released_at TIMESTAMP WITH TIME ZONE,
    release_trigger TEXT CHECK (release_trigger IN ('delivery_confirmed', 'manual_release', 'dispute_resolved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. ADD MISSING COLUMNS
-- =============================================

-- Add commission rate to vendor profiles
ALTER TABLE vendor_profiles 
ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5,2) DEFAULT 5.00;

-- Add selected_image_id to order_items if not exists
ALTER TABLE order_items 
ADD COLUMN IF NOT EXISTS selected_image_id UUID REFERENCES product_images(id) ON DELETE SET NULL;

-- Add delivery photo to orders
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS delivery_photo_url TEXT;

-- 3. CREATE REQUIRED RPC FUNCTIONS
-- =============================================

-- Function to create vendor orders (with unique signature)
DROP FUNCTION IF EXISTS create_vendor_order(UUID, JSONB, JSONB[]);
CREATE OR REPLACE FUNCTION create_vendor_order(
    vendor_id_param UUID,
    order_data JSONB,
    order_items JSONB[]
) RETURNS JSONB AS $$
DECLARE
    new_order_id UUID;
    item JSONB;
    result JSONB;
BEGIN
    -- Insert order
    INSERT INTO orders (
        order_number, user_id, vendor_id, subtotal, delivery_fee, total,
        delivery_address, customer_name, customer_phone, customer_email,
        status, created_at, updated_at
    ) VALUES (
        (order_data->>'order_number')::TEXT,
        (order_data->>'user_id')::UUID,
        vendor_id_param,
        (order_data->>'subtotal')::DECIMAL,
        (order_data->>'delivery_fee')::DECIMAL,
        (order_data->>'total')::DECIMAL,
        (order_data->>'delivery_address')::TEXT,
        (order_data->>'customer_name')::TEXT,
        (order_data->>'customer_phone')::TEXT,
        (order_data->>'customer_email')::TEXT,
        'pending',
        NOW(),
        NOW()
    ) RETURNING id INTO new_order_id;

    -- Insert order items
    FOREACH item IN ARRAY order_items LOOP
        INSERT INTO order_items (
            order_id, product_id, product_name, quantity, 
            unit_price, total_price, selected_image_id
        ) VALUES (
            new_order_id,
            (item->>'product_id')::UUID,
            (item->>'product_name')::TEXT,
            (item->>'quantity')::INTEGER,
            (item->>'unit_price')::DECIMAL,
            (item->>'total_price')::DECIMAL,
            CASE WHEN item->>'selected_image_id' = 'null' OR item->>'selected_image_id' = '' 
                 THEN NULL 
                 ELSE (item->>'selected_image_id')::UUID 
            END
        );
    END LOOP;

    -- Insert payment record
    INSERT INTO payments (
        order_id, user_id, amount, payment_method, 
        proof_image_url, payer_phone, payer_name, status
    ) VALUES (
        new_order_id,
        (order_data->>'user_id')::UUID,
        (order_data->>'total')::DECIMAL,
        (order_data->>'payment_method')::TEXT,
        (order_data->>'proof_image_url')::TEXT,
        (order_data->>'payer_phone')::TEXT,
        (order_data->>'payer_name')::TEXT,
        'uploaded'
    );

    -- Return order data
    result := jsonb_build_object('id', new_order_id);
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update order status with logging
CREATE OR REPLACE FUNCTION update_order_status(
    order_id UUID,
    new_status TEXT,
    notes TEXT DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
    UPDATE orders 
    SET status = new_status, updated_at = NOW()
    WHERE id = order_id;
    
    -- Log status change (optional)
    INSERT INTO order_status_logs (order_id, old_status, new_status, notes, changed_at)
    SELECT order_id, 
           (SELECT status FROM orders WHERE id = order_id), 
           new_status, 
           notes, 
           NOW()
    WHERE EXISTS (SELECT 1 FROM orders WHERE id = order_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create user if not exists
CREATE OR REPLACE FUNCTION create_user_if_not_exists(
    user_id UUID,
    user_email TEXT,
    user_name TEXT,
    user_phone TEXT
) RETURNS VOID AS $$
BEGIN
    INSERT INTO users (id, email, full_name, phone, role, created_at, updated_at)
    VALUES (user_id, user_email, user_name, user_phone, 'customer', NOW(), NOW())
    ON CONFLICT (id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        phone = EXCLUDED.phone,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. CREATE INDEXES FOR PERFORMANCE
-- =============================================

CREATE INDEX IF NOT EXISTS idx_payment_distributions_order_id ON payment_distributions(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_distributions_vendor_id ON payment_distributions(vendor_id);
CREATE INDEX IF NOT EXISTS idx_payment_distributions_status ON payment_distributions(status);
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_order_id ON escrow_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_status ON escrow_transactions(status);
CREATE INDEX IF NOT EXISTS idx_order_items_selected_image_id ON order_items(selected_image_id);

-- 5. ENABLE ROW LEVEL SECURITY
-- =============================================

ALTER TABLE payment_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE escrow_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for payment_distributions
DROP POLICY IF EXISTS "Vendors can view their own distributions" ON payment_distributions;
CREATE POLICY "Vendors can view their own distributions" ON payment_distributions
    FOR SELECT USING (
        vendor_id = auth.uid() OR 
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

DROP POLICY IF EXISTS "Admins can manage all distributions" ON payment_distributions;
CREATE POLICY "Admins can manage all distributions" ON payment_distributions
    FOR ALL USING (
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

-- RLS Policies for escrow_transactions  
DROP POLICY IF EXISTS "Users can view escrow for their orders" ON escrow_transactions;
CREATE POLICY "Users can view escrow for their orders" ON escrow_transactions
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM orders WHERE id = escrow_transactions.order_id AND user_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role IN ('admin', 'vendor', 'rider'))
    );

DROP POLICY IF EXISTS "Admins can manage escrow" ON escrow_transactions;
CREATE POLICY "Admins can manage escrow" ON escrow_transactions
    FOR ALL USING (
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

-- 6. CREATE ORDER STATUS LOGS TABLE (OPTIONAL)
-- =============================================

CREATE TABLE IF NOT EXISTS order_status_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    old_status TEXT,
    new_status TEXT,
    notes TEXT,
    changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_order_status_logs_order_id ON order_status_logs(order_id);

-- 7. GRANT NECESSARY PERMISSIONS
-- =============================================

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION create_vendor_order TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_status TO authenticated;
GRANT EXECUTE ON FUNCTION create_user_if_not_exists TO authenticated;

-- Grant table permissions
GRANT SELECT, INSERT, UPDATE ON payment_distributions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON escrow_transactions TO authenticated;
GRANT SELECT, INSERT ON order_status_logs TO authenticated;