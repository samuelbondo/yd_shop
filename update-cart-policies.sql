-- Update existing policies to allow guest access
DROP POLICY IF EXISTS "Users can view their own cart" ON carts;
DROP POLICY IF EXISTS "Users can manage their own cart" ON carts;
DROP POLICY IF EXISTS "Users can view their cart items" ON cart_items;
DROP POLICY IF EXISTS "Users can manage their cart items" ON cart_items;

-- Create new secure policies
CREATE POLICY "Secure cart access" ON carts
  FOR ALL USING (
    (auth.uid()::text = user_id::text) OR 
    (auth.uid() IS NULL AND session_id IS NOT NULL AND user_id IS NULL)
  );

CREATE POLICY "Secure cart items access" ON cart_items
  FOR ALL USING (
    cart_id IN (
      SELECT id FROM carts WHERE 
        (auth.uid()::text = user_id::text) OR 
        (auth.uid() IS NULL AND session_id IS NOT NULL AND user_id IS NULL)
    )
  );