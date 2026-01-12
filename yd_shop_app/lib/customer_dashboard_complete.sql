-- Customer Dashboard Functions for Flutter App
-- These functions mirror the web implementation exactly

-- Function to place a new order
CREATE OR REPLACE FUNCTION place_customer_order(
  user_id_param UUID,
  order_items JSONB,
  delivery_address_param TEXT,
  delivery_fee_param DECIMAL,
  payment_method_param TEXT,
  notes_param TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  user_profile RECORD;
  subtotal_amount DECIMAL := 0;
  total_amount DECIMAL;
  order_number_generated TEXT;
  new_order_id UUID;
  item JSONB;
  result JSON;
BEGIN
  -- Get user profile
  SELECT full_name, phone INTO user_profile
  FROM users
  WHERE id = user_id_param;

  -- Calculate subtotal
  FOR item IN SELECT * FROM jsonb_array_elements(order_items)
  LOOP
    subtotal_amount := subtotal_amount + ((item->>'price')::DECIMAL * (item->>'quantity')::INTEGER);
  END LOOP;

  total_amount := subtotal_amount + delivery_fee_param;
  order_number_generated := 'ORD-' || EXTRACT(EPOCH FROM NOW())::BIGINT;

  -- Create order
  INSERT INTO orders (
    user_id, order_number, status, subtotal, delivery_fee, total,
    delivery_address, delivery_notes, payment_method,
    customer_name, customer_phone, customer_email, created_at
  )
  VALUES (
    user_id_param, order_number_generated, 'pending', subtotal_amount, delivery_fee_param, total_amount,
    delivery_address_param, notes_param, payment_method_param,
    COALESCE(user_profile.full_name, (SELECT email FROM users WHERE id = user_id_param LIMIT 1)),
    user_profile.phone,
    (SELECT email FROM users WHERE id = user_id_param LIMIT 1),
    NOW()
  )
  RETURNING id INTO new_order_id;

  -- Create order items
  FOR item IN SELECT * FROM jsonb_array_elements(order_items)
  LOOP
    INSERT INTO order_items (
      order_id, product_id, product_name, quantity, unit_price, total_price
    )
    VALUES (
      new_order_id,
      (item->>'product_id')::UUID,
      item->>'product_name',
      (item->>'quantity')::INTEGER,
      (item->>'price')::DECIMAL,
      (item->>'price')::DECIMAL * (item->>'quantity')::INTEGER
    );
  END LOOP;

  -- Create notifications
  INSERT INTO notifications (user_id, type, title, message, data, created_at)
  VALUES (
    user_id_param,
    'order_confirmation',
    'Order Placed Successfully',
    'Your order ' || order_number_generated || ' has been placed and is pending approval. Total: ' || total_amount || ' RWF',
    json_build_object('order_id', new_order_id),
    NOW()
  );

  result := json_build_object(
    'success', true,
    'order_id', new_order_id,
    'order_number', order_number_generated,
    'total', total_amount
  );

  RETURN result;
END;
$$;

-- Function to get customer orders with details
CREATE OR REPLACE FUNCTION get_customer_orders(user_id_param UUID)
RETURNS TABLE (
  id UUID,
  order_number TEXT,
  status TEXT,
  subtotal DECIMAL,
  delivery_fee DECIMAL,
  total DECIMAL,
  delivery_address TEXT,
  delivery_notes TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  created_at TIMESTAMPTZ,
  order_items JSON,
  rider JSON,
  delivery_photo_url TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    o.id,
    o.order_number,
    o.status,
    o.subtotal,
    o.delivery_fee,
    o.total,
    o.delivery_address,
    o.delivery_notes,
    o.customer_name,
    o.customer_phone,
    o.created_at,
    COALESCE(
      json_agg(
        json_build_object(
          'id', oi.id,
          'product_id', oi.product_id,
          'product_name', oi.product_name,
          'quantity', oi.quantity,
          'unit_price', oi.unit_price,
          'total_price', oi.total_price
        )
      ) FILTER (WHERE oi.id IS NOT NULL),
      '[]'::json
    ) as order_items,
    CASE 
      WHEN rp.id IS NOT NULL THEN
        json_build_object(
          'user', json_build_object(
            'full_name', ru.full_name,
            'phone', ru.phone
          )
        )
      ELSE NULL
    END as rider,
    dt.delivery_photo_url
  FROM orders o
  LEFT JOIN order_items oi ON o.id = oi.order_id
  LEFT JOIN rider_profiles rp ON o.rider_id = rp.id
  LEFT JOIN users ru ON rp.user_id = ru.id
  LEFT JOIN delivery_tracking dt ON o.id = dt.order_id
  WHERE o.user_id = user_id_param
  GROUP BY o.id, o.order_number, o.status, o.subtotal, o.delivery_fee, o.total,
           o.delivery_address, o.delivery_notes, o.customer_name, o.customer_phone,
           o.created_at, rp.id, ru.full_name, ru.phone, dt.delivery_photo_url
  ORDER BY o.created_at DESC;
END;
$$;

-- Function to get reviewable products for customer
CREATE OR REPLACE FUNCTION get_reviewable_products(user_id_param UUID)
RETURNS TABLE (
  product_id UUID,
  product_name TEXT,
  order_id UUID,
  order_number TEXT,
  order_created_at TIMESTAMPTZ,
  product JSON
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    oi.product_id,
    oi.product_name,
    o.id as order_id,
    o.order_number,
    o.created_at as order_created_at,
    json_build_object(
      'id', p.id,
      'name', p.name,
      'description', p.description
    ) as product
  FROM order_items oi
  JOIN orders o ON oi.order_id = o.id
  LEFT JOIN products p ON oi.product_id = p.id
  WHERE o.user_id = user_id_param
    AND o.status = 'delivered'
    AND NOT EXISTS (
      SELECT 1 FROM reviews r 
      WHERE r.user_id = user_id_param 
        AND r.product_id = oi.product_id
    )
  ORDER BY o.created_at DESC;
END;
$$;

-- Function to get customer reviews
CREATE OR REPLACE FUNCTION get_customer_reviews(user_id_param UUID)
RETURNS TABLE (
  id UUID,
  product_id UUID,
  order_id UUID,
  rating INTEGER,
  title TEXT,
  comment TEXT,
  is_approved BOOLEAN,
  created_at TIMESTAMPTZ,
  product JSON,
  vendor_profile JSON
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    r.product_id,
    r.order_id,
    r.rating,
    r.title,
    r.comment,
    r.is_approved,
    r.created_at,
    json_build_object(
      'name', p.name
    ) as product,
    CASE 
      WHEN vp.id IS NOT NULL THEN
        json_build_object(
          'business_name', vp.business_name
        )
      ELSE NULL
    END as vendor_profile
  FROM reviews r
  LEFT JOIN products p ON r.product_id = p.id
  LEFT JOIN vendor_profiles vp ON p.vendor_id = vp.id
  WHERE r.user_id = user_id_param
  ORDER BY r.created_at DESC;
END;
$$;

-- Function to submit a product review
CREATE OR REPLACE FUNCTION submit_product_review(
  user_id_param UUID,
  product_id_param UUID,
  order_id_param UUID,
  rating_param INTEGER,
  title_param TEXT DEFAULT NULL,
  comment_param TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result JSON;
BEGIN
  -- Validate rating
  IF rating_param < 1 OR rating_param > 5 THEN
    RETURN json_build_object('success', false, 'error', 'Rating must be between 1 and 5');
  END IF;

  -- Check if user has already reviewed this product
  IF EXISTS (
    SELECT 1 FROM reviews 
    WHERE user_id = user_id_param AND product_id = product_id_param
  ) THEN
    RETURN json_build_object('success', false, 'error', 'You have already reviewed this product');
  END IF;

  -- Insert review
  INSERT INTO reviews (
    user_id, product_id, order_id, rating, title, comment,
    is_verified_purchase, created_at
  )
  VALUES (
    user_id_param, product_id_param, order_id_param, rating_param,
    title_param, comment_param, true, NOW()
  );

  result := json_build_object('success', true);
  RETURN result;
END;
$$;

-- Function to get customer payments
CREATE OR REPLACE FUNCTION get_customer_payments(user_id_param UUID)
RETURNS TABLE (
  id UUID,
  order_id UUID,
  amount DECIMAL,
  payment_method TEXT,
  status TEXT,
  proof_image_url TEXT,
  payer_name TEXT,
  payer_phone TEXT,
  created_at TIMESTAMPTZ,
  order_info JSON
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.order_id,
    p.amount,
    p.payment_method,
    p.status,
    p.proof_image_url,
    p.payer_name,
    p.payer_phone,
    p.created_at,
    json_build_object(
      'order_number', o.order_number,
      'total', o.total
    ) as order_info
  FROM payments p
  JOIN orders o ON p.order_id = o.id
  WHERE o.user_id = user_id_param
  ORDER BY p.created_at DESC;
END;
$$;

-- Function to get customer statistics
CREATE OR REPLACE FUNCTION get_customer_stats(user_id_param UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  total_orders INTEGER;
  pending_orders INTEGER;
  completed_orders INTEGER;
  total_spent DECIMAL;
  total_reviews INTEGER;
  result JSON;
BEGIN
  -- Get order counts
  SELECT COUNT(*) INTO total_orders
  FROM orders WHERE user_id = user_id_param;

  SELECT COUNT(*) INTO pending_orders
  FROM orders 
  WHERE user_id = user_id_param 
    AND status IN ('pending', 'processing', 'shipped');

  SELECT COUNT(*) INTO completed_orders
  FROM orders 
  WHERE user_id = user_id_param 
    AND status = 'delivered';

  -- Get total spent
  SELECT COALESCE(SUM(total), 0) INTO total_spent
  FROM orders 
  WHERE user_id = user_id_param;

  -- Get review count
  SELECT COUNT(*) INTO total_reviews
  FROM reviews WHERE user_id = user_id_param;

  result := json_build_object(
    'totalOrders', total_orders,
    'pendingOrders', pending_orders,
    'completedOrders', completed_orders,
    'totalSpent', total_spent,
    'totalReviews', total_reviews,
    'wishlistItems', 0
  );

  RETURN result;
END;
$$;

-- Function to cancel customer order
CREATE OR REPLACE FUNCTION cancel_customer_order(
  order_id_param UUID,
  user_id_param UUID,
  reason_param TEXT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  order_record RECORD;
  result JSON;
BEGIN
  -- Get order details and verify ownership
  SELECT * INTO order_record
  FROM orders
  WHERE id = order_id_param AND user_id = user_id_param;

  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Order not found or access denied');
  END IF;

  -- Check if order can be cancelled
  IF order_record.status NOT IN ('pending', 'confirmed') THEN
    RETURN json_build_object('success', false, 'error', 'Order cannot be cancelled at this stage');
  END IF;

  -- Update order status
  UPDATE orders
  SET status = 'cancelled',
      cancellation_reason = COALESCE(reason_param, 'Cancelled by customer'),
      cancelled_at = NOW(),
      updated_at = NOW()
  WHERE id = order_id_param;

  -- Create notification
  INSERT INTO notifications (user_id, type, title, message, data, created_at)
  VALUES (
    user_id_param,
    'order_cancelled',
    'Order Cancelled',
    'Your order ' || order_record.order_number || ' has been cancelled successfully.',
    json_build_object('order_id', order_id_param),
    NOW()
  );

  result := json_build_object('success', true);
  RETURN result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION place_customer_order TO authenticated;
GRANT EXECUTE ON FUNCTION get_customer_orders TO authenticated;
GRANT EXECUTE ON FUNCTION get_reviewable_products TO authenticated;
GRANT EXECUTE ON FUNCTION get_customer_reviews TO authenticated;
GRANT EXECUTE ON FUNCTION submit_product_review TO authenticated;
GRANT EXECUTE ON FUNCTION get_customer_payments TO authenticated;
GRANT EXECUTE ON FUNCTION get_customer_stats TO authenticated;
GRANT EXECUTE ON FUNCTION cancel_customer_order TO authenticated;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_orders_user_id_status ON orders(user_id, status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id_product_id ON reviews(user_id, product_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_created_at ON notifications(user_id, created_at DESC);

-- Update RLS policies for customer access
CREATE POLICY "Customers can view their own orders" ON orders
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Customers can create their own orders" ON orders
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Customers can view their order items" ON order_items
  FOR SELECT USING (order_id IN (
    SELECT id FROM orders WHERE user_id = auth.uid()
  ));

CREATE POLICY "Customers can view their reviews" ON reviews
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Customers can create reviews" ON reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Customers can view their payments" ON payments
  FOR SELECT USING (order_id IN (
    SELECT id FROM orders WHERE user_id = auth.uid()
  ));

CREATE POLICY "Customers can view their notifications" ON notifications
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Customers can update their notifications" ON notifications
  FOR UPDATE USING (user_id = auth.uid());