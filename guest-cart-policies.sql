-- Allow guest cart operations (session_id based)
CREATE POLICY "Allow guest cart operations" ON carts
  FOR ALL USING (session_id IS NOT NULL);

-- Allow guest cart items operations
CREATE POLICY "Allow guest cart items operations" ON cart_items
  FOR ALL USING (
    cart_id IN (
      SELECT id FROM carts WHERE session_id IS NOT NULL
    )
  );