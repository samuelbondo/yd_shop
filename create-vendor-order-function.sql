-- Enhanced order creation function for multi-vendor support
CREATE OR REPLACE FUNCTION create_vendor_order(
  vendor_id_param UUID,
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
  -- Insert order with vendor_id
  INSERT INTO orders (
    order_number, user_id, vendor_id, subtotal, delivery_fee, total,
    delivery_address, customer_name, customer_phone, customer_email,
    status, created_at
  )
  VALUES (
    order_data->>'order_number',
    (order_data->>'user_id')::UUID,
    vendor_id_param,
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

-- Add payment_status column if it doesn't exist
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending' 
CHECK (payment_status IN ('pending', 'approved', 'rejected'));