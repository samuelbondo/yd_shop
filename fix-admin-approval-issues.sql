-- Fix Admin Approval Issues - Complete Solution
-- Run this in your Supabase SQL Editor

-- 1. Create or replace the update_order_status function with proper notification handling
CREATE OR REPLACE FUNCTION update_order_status(
  order_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
)
RETURNS VOID
SECURITY DEFINER
AS $$
DECLARE
  old_status TEXT;
  order_user_id UUID;
BEGIN
  -- Get current status and user
  SELECT status, user_id INTO old_status, order_user_id
  FROM orders WHERE id = order_id;
  
  -- Update order status
  UPDATE orders 
  SET status = new_status, updated_at = NOW()
  WHERE id = order_id;
  
  -- Send notification to customer if user_id exists
  IF order_user_id IS NOT NULL THEN
    INSERT INTO notifications (
      user_id, type, title, message, data
    ) VALUES (
      order_user_id, 'order', 'Order Status Update',
      'Your order status has been updated to ' || new_status,
      jsonb_build_object('order_id', order_id, 'status', new_status)
    );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 2. Create or replace the payment verification function
CREATE OR REPLACE FUNCTION verify_payment(
  payment_id UUID,
  verification_status TEXT,
  admin_id UUID,
  verification_notes TEXT DEFAULT NULL
)
RETURNS VOID
SECURITY DEFINER
AS $$
DECLARE
  order_record RECORD;
BEGIN
  -- Get order and user information
  SELECT o.id, o.user_id, o.order_number 
  INTO order_record
  FROM payments p
  JOIN orders o ON p.order_id = o.id
  WHERE p.id = payment_id;
  
  -- Update payment status
  UPDATE payments 
  SET 
    status = verification_status,
    verified_by = admin_id,
    verified_at = NOW(),
    notes = verification_notes
  WHERE id = payment_id;
  
  -- If payment is verified, update order status to confirmed
  IF verification_status = 'verified' THEN
    UPDATE orders 
    SET status = 'confirmed', updated_at = NOW()
    WHERE id = order_record.id;
    
    -- Send notification to customer if user_id exists
    IF order_record.user_id IS NOT NULL THEN
      INSERT INTO notifications (
        user_id, type, title, message, data
      ) VALUES (
        order_record.user_id, 'payment', 'Payment Verified',
        'Your payment has been verified and your order is confirmed',
        jsonb_build_object('order_id', order_record.id, 'payment_id', payment_id)
      );
    END IF;
  ELSIF verification_status = 'rejected' THEN
    -- Send rejection notification if user_id exists
    IF order_record.user_id IS NOT NULL THEN
      INSERT INTO notifications (
        user_id, type, title, message, data
      ) VALUES (
        order_record.user_id, 'payment', 'Payment Rejected',
        'Your payment was rejected. Please upload a new payment proof.',
        jsonb_build_object('order_id', order_record.id, 'payment_id', payment_id, 'reason', verification_notes)
      );
    END IF;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 3. Fix the create_order function to remove user_id from payments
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

  -- Insert payment record (without user_id since payments table doesn't have it)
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

-- 4. Create a function to safely send notifications (handles missing user_id gracefully)
CREATE OR REPLACE FUNCTION safe_send_notification(
  target_user_id UUID,
  notification_type TEXT,
  notification_title TEXT,
  notification_message TEXT,
  notification_data JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID
SECURITY DEFINER
AS $$
BEGIN
  -- Only send notification if user_id is valid and exists
  IF target_user_id IS NOT NULL AND EXISTS (SELECT 1 FROM users WHERE id = target_user_id) THEN
    INSERT INTO notifications (
      user_id, type, title, message, data, created_at
    ) VALUES (
      target_user_id, notification_type, notification_title, notification_message, notification_data, NOW()
    );
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail the main operation
    RAISE NOTICE 'Failed to send notification to user %: %', target_user_id, SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- 5. Create admin function to approve vendor applications
CREATE OR REPLACE FUNCTION approve_vendor_application(
  application_id UUID,
  admin_id UUID
)
RETURNS VOID
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
  new_token TEXT;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM vendor_applications
  WHERE id = application_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found or already processed';
  END IF;
  
  -- Update application status
  UPDATE vendor_applications
  SET 
    status = 'approved',
    reviewed_by = admin_id,
    reviewed_at = NOW()
  WHERE id = application_id;
  
  -- Generate account creation token
  new_token := encode(gen_random_bytes(32), 'hex');
  
  -- Insert token
  INSERT INTO account_creation_tokens (
    email, token, expires_at, application_id, application_type
  ) VALUES (
    app_record.email, new_token, NOW() + INTERVAL '7 days', application_id, 'vendor'
  );
  
  -- Send notification if user exists
  IF app_record.user_id IS NOT NULL THEN
    PERFORM safe_send_notification(
      app_record.user_id,
      'system',
      'Vendor Application Approved',
      'Congratulations! Your vendor application has been approved. Check your email for account creation instructions.',
      jsonb_build_object('application_id', application_id, 'token', new_token)
    );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 6. Create admin function to approve rider applications
CREATE OR REPLACE FUNCTION approve_rider_application(
  application_id UUID,
  admin_id UUID
)
RETURNS VOID
SECURITY DEFINER
AS $$
DECLARE
  app_record RECORD;
  new_token TEXT;
BEGIN
  -- Get application details
  SELECT * INTO app_record
  FROM rider_applications
  WHERE id = application_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Application not found or already processed';
  END IF;
  
  -- Update application status
  UPDATE rider_applications
  SET 
    status = 'approved',
    reviewed_by = admin_id,
    reviewed_at = NOW()
  WHERE id = application_id;
  
  -- Generate account creation token
  new_token := encode(gen_random_bytes(32), 'hex');
  
  -- Insert token
  INSERT INTO account_creation_tokens (
    email, token, expires_at, application_id, application_type
  ) VALUES (
    app_record.email, new_token, NOW() + INTERVAL '7 days', application_id, 'rider'
  );
  
  -- Send notification if user exists
  IF app_record.user_id IS NOT NULL THEN
    PERFORM safe_send_notification(
      app_record.user_id,
      'system',
      'Rider Application Approved',
      'Congratulations! Your rider application has been approved. Check your email for account creation instructions.',
      jsonb_build_object('application_id', application_id, 'token', new_token)
    );
  END IF;
END;
$$ LANGUAGE plpgsql;

-- 7. Grant necessary permissions
GRANT EXECUTE ON FUNCTION update_order_status TO authenticated;
GRANT EXECUTE ON FUNCTION verify_payment TO authenticated;
GRANT EXECUTE ON FUNCTION create_order TO authenticated;
GRANT EXECUTE ON FUNCTION safe_send_notification TO authenticated;
GRANT EXECUTE ON FUNCTION approve_vendor_application TO authenticated;
GRANT EXECUTE ON FUNCTION approve_rider_application TO authenticated;

-- 8. Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_created_at ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user_id_status ON orders(user_id, status);
CREATE INDEX IF NOT EXISTS idx_payments_order_id_status ON payments(order_id, status);

-- 9. Update RLS policies to ensure proper access
-- Allow system functions to insert notifications
DROP POLICY IF EXISTS "System can create notifications" ON notifications;
CREATE POLICY "System can create notifications" ON notifications
  FOR INSERT WITH CHECK (true);

-- Allow admins to update order status
DROP POLICY IF EXISTS "Authorized users can update orders" ON orders;
CREATE POLICY "Authorized users can update orders" ON orders
  FOR UPDATE USING (
    user_id::text = auth.uid()::text OR
    vendor_id IN (SELECT id FROM vendor_profiles WHERE user_id::text = auth.uid()::text) OR
    rider_id IN (SELECT id FROM rider_profiles WHERE user_id::text = auth.uid()::text) OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- Allow admins to update payments
DROP POLICY IF EXISTS "Users can update their payments" ON payments;
CREATE POLICY "Users can update their payments" ON payments
  FOR UPDATE USING (
    order_id IN (SELECT id FROM orders WHERE user_id::text = auth.uid()::text) OR
    EXISTS (SELECT 1 FROM users WHERE id::text = auth.uid()::text AND role = 'admin')
  );

-- 10. Add helpful comments
COMMENT ON FUNCTION update_order_status IS 'Updates order status and sends notification to customer';
COMMENT ON FUNCTION verify_payment IS 'Verifies payment and updates order status accordingly';
COMMENT ON FUNCTION safe_send_notification IS 'Safely sends notifications with error handling';
COMMENT ON FUNCTION approve_vendor_application IS 'Approves vendor application and creates account token';
COMMENT ON FUNCTION approve_rider_application IS 'Approves rider application and creates account token';

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Admin approval system fixes applied successfully!';
  RAISE NOTICE 'Functions created: update_order_status, verify_payment, safe_send_notification, approve_vendor_application, approve_rider_application';
  RAISE NOTICE 'RLS policies updated for proper admin access';
  RAISE NOTICE 'Performance indexes added';
END $$;