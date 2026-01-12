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

-- Function to notify Vercel Edge Function on order insert (with retry logic and logging)
CREATE OR REPLACE FUNCTION public.notify_order_insert()
RETURNS TRIGGER AS $$
DECLARE
  res JSON;
  attempt_count INTEGER;
  last_attempt RECORD;
BEGIN
  -- Check for recent notifications (rate limiting - no more than once per minute per order)
  SELECT * FROM notification_logs
  WHERE order_id = NEW.id
  ORDER BY attempt_number DESC
  LIMIT 1
  INTO last_attempt;

  IF last_attempt.created_at IS NOT NULL AND
     EXTRACT(EPOCH FROM (NOW() - last_attempt.created_at)) < 60 THEN
    -- Log rate limited attempt
    INSERT INTO notification_logs (order_id, attempt_number, status, error_message)
    VALUES (NEW.id, COALESCE(last_attempt.attempt_number, 0) + 1, 'failed', 'Rate limited - notification sent too recently');
    RETURN NEW;
  END IF;

  -- Get attempt count
  attempt_count := COALESCE(last_attempt.attempt_number, 0) + 1;

  -- Don't retry more than 3 times automatically
  IF attempt_count > 3 THEN
    INSERT INTO notification_logs (order_id, attempt_number, status, error_message)
    VALUES (NEW.id, attempt_count, 'failed', 'Maximum automatic retry attempts exceeded');
    RETURN NEW;
  END IF;

  -- Attempt to send notification
  BEGIN
    SELECT http_post(
      'https://ecommerce-students-market.vercel.app/api/order-notification',
      json_build_object('order_id', NEW.id)::TEXT,
      'application/json'
    ) INTO res;

    -- Log successful notification
    INSERT INTO notification_logs (order_id, attempt_number, status, response_data)
    VALUES (NEW.id, attempt_count, 'success', res::jsonb);

  EXCEPTION WHEN OTHERS THEN
    -- Log failed notification
    INSERT INTO notification_logs (order_id, attempt_number, status, error_message)
    VALUES (NEW.id, attempt_count, 'failed', SQLERRM);

    -- For first attempt failures, we could schedule a retry here
    -- For now, just log and continue
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on orders table
DROP TRIGGER IF EXISTS orders_notify_trigger ON public.orders;
CREATE TRIGGER orders_notify_trigger
AFTER INSERT ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.notify_order_insert();
