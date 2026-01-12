-- Flutter App Required Database Functions

-- Function to get vendor top products
CREATE OR REPLACE FUNCTION get_vendor_top_products(vendor_id_param UUID)
RETURNS TABLE (
  product_id UUID,
  product_name TEXT,
  total_sold BIGINT,
  total_revenue NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id as product_id,
    p.name as product_name,
    COALESCE(SUM(oi.quantity), 0) as total_sold,
    COALESCE(SUM(oi.total_price), 0) as total_revenue
  FROM products p
  LEFT JOIN order_items oi ON p.id = oi.product_id
  LEFT JOIN orders o ON oi.order_id = o.id
  WHERE p.vendor_id = vendor_id_param
    AND (o.status IS NULL OR o.status IN ('delivered', 'completed'))
  GROUP BY p.id, p.name
  ORDER BY total_revenue DESC
  LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- Function to get vendor monthly sales
CREATE OR REPLACE FUNCTION get_vendor_monthly_sales(vendor_id_param UUID)
RETURNS TABLE (
  month TEXT,
  total_sales NUMERIC,
  total_orders BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    TO_CHAR(DATE_TRUNC('month', o.created_at), 'Mon YYYY') as month,
    COALESCE(SUM(o.total), 0) as total_sales,
    COUNT(o.id) as total_orders
  FROM orders o
  WHERE o.vendor_id = vendor_id_param
    AND o.created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '11 months')
    AND o.status IN ('delivered', 'completed')
  GROUP BY DATE_TRUNC('month', o.created_at)
  ORDER BY DATE_TRUNC('month', o.created_at) DESC
  LIMIT 12;
END;
$$ LANGUAGE plpgsql;

-- Function to get vendor category performance
CREATE OR REPLACE FUNCTION get_vendor_category_performance(vendor_id_param UUID)
RETURNS TABLE (
  category_name TEXT,
  total_products BIGINT,
  total_sales NUMERIC,
  avg_rating NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.name as category_name,
    COUNT(DISTINCT p.id) as total_products,
    COALESCE(SUM(oi.total_price), 0) as total_sales,
    COALESCE(AVG(pr.rating), 0) as avg_rating
  FROM categories c
  LEFT JOIN products p ON c.id = p.category_id AND p.vendor_id = vendor_id_param
  LEFT JOIN order_items oi ON p.id = oi.product_id
  LEFT JOIN orders o ON oi.order_id = o.id AND o.status IN ('delivered', 'completed')
  LEFT JOIN product_reviews pr ON p.id = pr.product_id
  WHERE p.id IS NOT NULL
  GROUP BY c.id, c.name
  ORDER BY total_sales DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get vendor customer insights
CREATE OR REPLACE FUNCTION get_vendor_customer_insights(vendor_id_param UUID)
RETURNS TABLE (
  total_customers BIGINT,
  repeat_customers BIGINT,
  new_customers BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH customer_orders AS (
    SELECT 
      o.customer_id,
      COUNT(o.id) as order_count,
      MIN(o.created_at) as first_order
    FROM orders o
    WHERE o.vendor_id = vendor_id_param
      AND o.status IN ('delivered', 'completed')
    GROUP BY o.customer_id
  )
  SELECT 
    COUNT(*)::BIGINT as total_customers,
    COUNT(CASE WHEN order_count > 1 THEN 1 END)::BIGINT as repeat_customers,
    COUNT(CASE WHEN first_order >= DATE_TRUNC('month', CURRENT_DATE) THEN 1 END)::BIGINT as new_customers
  FROM customer_orders;
END;
$$ LANGUAGE plpgsql;

-- Create vendor_payment_settings table if not exists
CREATE TABLE IF NOT EXISTS vendor_payment_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  preferred_method TEXT DEFAULT 'mtn_momo',
  mtn_enabled BOOLEAN DEFAULT false,
  mtn_number TEXT,
  mtn_name TEXT,
  airtel_enabled BOOLEAN DEFAULT false,
  airtel_number TEXT,
  airtel_name TEXT,
  bank_enabled BOOLEAN DEFAULT false,
  bank_name TEXT,
  bank_account TEXT,
  account_holder TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(vendor_id)
);

-- Create vendor_payments table if not exists
CREATE TABLE IF NOT EXISTS vendor_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  amount NUMERIC(10,2) NOT NULL,
  commission_rate NUMERIC(5,2) DEFAULT 10.00,
  payment_method TEXT DEFAULT 'mtn_momo',
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'paid', 'failed')),
  transaction_id TEXT,
  payment_date TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on new tables
ALTER TABLE vendor_payment_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_payments ENABLE ROW LEVEL SECURITY;

-- RLS policies for vendor_payment_settings
CREATE POLICY "Vendors can view own payment settings" ON vendor_payment_settings
  FOR SELECT USING (
    vendor_id IN (
      SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Vendors can update own payment settings" ON vendor_payment_settings
  FOR ALL USING (
    vendor_id IN (
      SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can view all payment settings" ON vendor_payment_settings
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RLS policies for vendor_payments
CREATE POLICY "Vendors can view own payments" ON vendor_payments
  FOR SELECT USING (
    vendor_id IN (
      SELECT id FROM vendor_profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all payments" ON vendor_payments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Grant permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON vendor_payment_settings TO authenticated;
GRANT ALL ON vendor_payments TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_top_products TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_monthly_sales TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_category_performance TO authenticated;
GRANT EXECUTE ON FUNCTION get_vendor_customer_insights TO authenticated;