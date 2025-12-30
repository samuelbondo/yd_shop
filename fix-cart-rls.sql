-- Drop existing restrictive policies and add guest-friendly ones
DROP POLICY IF EXISTS "Users can view their own cart" ON carts;
DROP POLICY IF EXISTS "Users can manage their own cart" ON carts;
DROP POLICY IF EXISTS "Users can view their cart items" ON cart_items;
DROP POLICY IF EXISTS "Users can manage their cart items" ON cart_items;

-- Allow all operations on carts (guest and user)
CREATE POLICY "Allow cart operations" ON carts FOR ALL USING (true);

-- Allow all operations on cart_items (guest and user)  
CREATE POLICY "Allow cart items operations" ON cart_items FOR ALL USING (true);