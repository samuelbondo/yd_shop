-- Check if required fields exist in orders table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'orders' 
AND column_name IN ('rider_id', 'delivery_photo_url', 'delivery_notes');

-- Add missing fields if they don't exist
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS rider_id UUID REFERENCES rider_profiles(id),
ADD COLUMN IF NOT EXISTS delivery_photo_url TEXT,
ADD COLUMN IF NOT EXISTS delivery_notes TEXT;

-- Create delivery-photos storage bucket if not exists
INSERT INTO storage.buckets (id, name, public) 
VALUES ('delivery-photos', 'delivery-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Set up storage policies for delivery photos
CREATE POLICY IF NOT EXISTS "Riders can upload delivery photos" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'delivery-photos' 
  AND auth.uid() IN (
    SELECT user_id FROM rider_profiles
  )
);

CREATE POLICY IF NOT EXISTS "Everyone can view delivery photos" ON storage.objects
FOR SELECT USING (bucket_id = 'delivery-photos');

-- Update RPC function to handle rider assignments
CREATE OR REPLACE FUNCTION update_order_status(
  order_id UUID,
  new_status TEXT,
  notes TEXT DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
  UPDATE orders 
  SET 
    status = new_status,
    updated_at = NOW(),
    delivery_notes = COALESCE(delivery_notes, '') || CASE 
      WHEN notes IS NOT NULL THEN E'\n' || notes 
      ELSE '' 
    END
  WHERE id = order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;