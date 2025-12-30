-- MINIMAL DATABASE PATCH - NO BREAKING CHANGES
-- Run this ONLY if you need the new payment features

-- 1. Add missing columns (safe - won't break existing)
ALTER TABLE order_items 
ADD COLUMN IF NOT EXISTS selected_image_id UUID REFERENCES product_images(id) ON DELETE SET NULL;

ALTER TABLE vendor_profiles 
ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5,2) DEFAULT 5.00;

-- 2. Create new tables (safe - won't affect existing)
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

-- 3. Add indexes
CREATE INDEX IF NOT EXISTS idx_order_items_selected_image_id ON order_items(selected_image_id);
CREATE INDEX IF NOT EXISTS idx_payment_distributions_order_id ON payment_distributions(order_id);
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_order_id ON escrow_transactions(order_id);