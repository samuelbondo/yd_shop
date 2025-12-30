-- Auto-commission calculation trigger for delivered orders

-- Function to calculate and update vendor commission when order is delivered
CREATE OR REPLACE FUNCTION calculate_vendor_commission()
RETURNS TRIGGER AS $$
DECLARE
    commission_rate DECIMAL(5,2);
    commission_amount DECIMAL(12,2);
    default_rate DECIMAL(5,2);
BEGIN
    -- Only process if order status changed to 'delivered' and has a vendor
    IF NEW.status = 'delivered' AND OLD.status != 'delivered' AND NEW.vendor_id IS NOT NULL THEN
        
        -- Get default commission rate from platform settings
        SELECT default_commission_rate INTO default_rate
        FROM platform_settings
        WHERE id = 1;
        
        -- Get vendor-specific commission rate or use default
        SELECT COALESCE(vc.commission_rate, default_rate, 5.00) INTO commission_rate
        FROM vendor_commissions vc
        WHERE vc.vendor_id = NEW.vendor_id
        UNION ALL
        SELECT default_rate
        WHERE NOT EXISTS (
            SELECT 1 FROM vendor_commissions WHERE vendor_id = NEW.vendor_id
        )
        LIMIT 1;
        
        -- Calculate commission amount
        commission_amount := NEW.total * (commission_rate / 100);
        
        -- Update or insert vendor commission record
        INSERT INTO vendor_commissions (vendor_id, commission_rate, updated_at)
        VALUES (NEW.vendor_id, commission_rate, NOW())
        ON CONFLICT (vendor_id) 
        DO UPDATE SET 
            commission_rate = EXCLUDED.commission_rate,
            updated_at = NOW();
        
        -- Log the commission calculation (optional - for audit trail)
        INSERT INTO vendor_commission_logs (
            order_id, 
            vendor_id, 
            order_total, 
            commission_rate, 
            commission_amount,
            vendor_earnings,
            calculated_at
        ) VALUES (
            NEW.id,
            NEW.vendor_id,
            NEW.total,
            commission_rate,
            commission_amount,
            NEW.total - commission_amount,
            NOW()
        );
        
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create commission logs table for audit trail
CREATE TABLE IF NOT EXISTS vendor_commission_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    vendor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    order_total DECIMAL(12,2) NOT NULL,
    commission_rate DECIMAL(5,2) NOT NULL,
    commission_amount DECIMAL(12,2) NOT NULL,
    vendor_earnings DECIMAL(12,2) NOT NULL,
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create the trigger
DROP TRIGGER IF EXISTS trigger_calculate_vendor_commission ON orders;
CREATE TRIGGER trigger_calculate_vendor_commission
    AFTER UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION calculate_vendor_commission();

-- Add RLS policy for commission logs
ALTER TABLE vendor_commission_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can view all commission logs" ON vendor_commission_logs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

CREATE POLICY "Vendors can view their own commission logs" ON vendor_commission_logs
    FOR SELECT USING (
        vendor_id = auth.uid() OR
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_vendor_commission_logs_vendor_id ON vendor_commission_logs(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_commission_logs_order_id ON vendor_commission_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_vendor_commission_logs_calculated_at ON vendor_commission_logs(calculated_at);

-- Function to get vendor commission summary
CREATE OR REPLACE FUNCTION get_vendor_commission_summary(p_vendor_id UUID)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_sales', COALESCE(SUM(order_total), 0),
        'total_commission', COALESCE(SUM(commission_amount), 0),
        'total_earnings', COALESCE(SUM(vendor_earnings), 0),
        'total_orders', COUNT(*),
        'avg_commission_rate', COALESCE(AVG(commission_rate), 0)
    ) INTO result
    FROM vendor_commission_logs
    WHERE vendor_id = p_vendor_id;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get platform commission analytics
CREATE OR REPLACE FUNCTION get_platform_commission_analytics()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_platform_sales', COALESCE(SUM(order_total), 0),
        'total_commission_earned', COALESCE(SUM(commission_amount), 0),
        'total_vendor_earnings', COALESCE(SUM(vendor_earnings), 0),
        'total_orders', COUNT(*),
        'avg_commission_rate', COALESCE(AVG(commission_rate), 0),
        'vendor_count', COUNT(DISTINCT vendor_id)
    ) INTO result
    FROM vendor_commission_logs;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;