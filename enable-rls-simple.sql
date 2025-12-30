-- Re-enable RLS with working policies
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- Simple working policies
CREATE POLICY "Allow all cart operations" ON carts FOR ALL USING (true);
CREATE POLICY "Allow all cart item operations" ON cart_items FOR ALL USING (true);