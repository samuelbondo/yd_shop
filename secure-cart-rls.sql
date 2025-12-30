-- Secure RLS policies for production guest carts
DROP POLICY IF EXISTS "Allow cart operations" ON carts;
DROP POLICY IF EXISTS "Allow cart items operations" ON cart_items;

-- Secure cart policies
CREATE POLICY "Users can manage their own cart" ON carts
  FOR ALL USING (
    (auth.uid()::text = user_id::text) OR 
    (auth.uid() IS NULL AND session_id IS NOT NULL AND user_id IS NULL)
  );

-- Secure cart items policies  
CREATE POLICY "Users can manage their cart items" ON cart_items
  FOR ALL USING (
    cart_id IN (
      SELECT id FROM carts WHERE 
        (auth.uid()::text = user_id::text) OR 
        (auth.uid() IS NULL AND session_id IS NOT NULL AND user_id IS NULL)
    )
  );