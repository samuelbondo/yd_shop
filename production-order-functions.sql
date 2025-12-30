-- Production-safe RPC functions for order processing
-- Run this in your Supabase SQL Editor

-- Function to create user if not exists
CREATE OR REPLACE FUNCTION create_user_if_not_exists(
  user_id UUID,
  user_email TEXT,
  user_name TEXT,
  user_phone TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO users (id, email, full_name, phone, role, is_active, email_verified)
  VALUES (user_id, user_email, user_name, user_phone, 'customer', true, true)
  ON CONFLICT (id) DO NOTHING;
END;
$$;

-- Function to create complete order with items and payment
CREATE OR REPLACE FUNCTION create_order(
  order_data JSONB,
  order_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_order_id UUID;
  order_result JSONB;
BEGIN
  -- Insert order
  INSERT INTO orders (
    order_number, user_id, subtotal, delivery_fee, total,
    delivery_address, customer_name, customer_phone, customer_email,
    status, created_at
  )
  VALUES (
    order_data->>'order_number',
    (order_data->>'user_id')::UUID,
    (order_data->>'subtotal')::DECIMAL,
    (order_data->>'delivery_fee')::DECIMAL,
    (order_data->>'total')::DECIMAL,
    order_data->>'delivery_address',
    order_data->>'customer_name',
    order_data->>'customer_phone',
    order_data->>'customer_email',
    'pending',
    NOW()
  )
  RETURNING id INTO new_order_id;

  -- Insert order items
  INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, total_price)
  SELECT 
    new_order_id,
    (item->>'product_id')::UUID,
    item->>'product_name',
    (item->>'quantity')::INTEGER,
    (item->>'unit_price')::DECIMAL,
    (item->>'total_price')::DECIMAL
  FROM jsonb_array_elements(order_items) AS item;

  -- Insert payment record
  INSERT INTO payments (
    order_id, amount, payment_method, status,
    proof_image_url, payer_phone, payer_name, created_at
  )
  VALUES (
    new_order_id,
    (order_data->>'total')::DECIMAL,
    order_data->>'payment_method',
    'uploaded',
    order_data->>'proof_image_url',
    order_data->>'payer_phone',
    order_data->>'payer_name',
    NOW()
  );

  -- Return order info
  SELECT jsonb_build_object('id', new_order_id, 'order_number', order_data->>'order_number')
  INTO order_result;
  
  RETURN order_result;
END;
$$;