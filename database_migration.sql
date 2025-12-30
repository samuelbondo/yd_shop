-- Payment Distribution Table
CREATE TABLE IF NOT EXISTS payment_distributions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES vendor_profiles(user_id) ON DELETE SET NULL,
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

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_payment_distributions_order_id ON payment_distributions(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_distributions_vendor_id ON payment_distributions(vendor_id);
CREATE INDEX IF NOT EXISTS idx_payment_distributions_status ON payment_distributions(status);
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_order_id ON escrow_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_status ON escrow_transactions(status);

-- Add vendor payment fields to vendor_profiles if not exists
ALTER TABLE vendor_profiles 
ADD COLUMN IF NOT EXISTS commission_rate DECIMAL(5,2) DEFAULT 5.00;

-- Enable RLS
ALTER TABLE payment_distributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE escrow_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for payment_distributions
CREATE POLICY "Vendors can view their own distributions" ON payment_distributions
    FOR SELECT USING (
        vendor_id = auth.uid() OR 
        EXISTS (SELECT 1 FROM vendor_profiles WHERE user_id = auth.uid() AND user_id = payment_distributions.vendor_id)
    );

CREATE POLICY "Admins can view all distributions" ON payment_distributions
    FOR ALL USING (
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );

-- RLS Policies for escrow_transactions  
CREATE POLICY "Users can view escrow for their orders" ON escrow_transactions
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM orders WHERE id = escrow_transactions.order_id AND user_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
    );