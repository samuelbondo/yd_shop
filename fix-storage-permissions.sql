-- Fix storage bucket permissions for payment proof images

-- Create payment-proofs bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public) 
VALUES ('payment-proofs', 'payment-proofs', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Remove existing policies
DROP POLICY IF EXISTS "Allow authenticated users to upload payment proofs" ON storage.objects;
DROP POLICY IF EXISTS "Allow public access to payment proofs" ON storage.objects;
DROP POLICY IF EXISTS "Allow riders to upload delivery photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow public access to delivery photos" ON storage.objects;

-- Create new policies for payment proofs
CREATE POLICY "Allow authenticated users to upload payment proofs" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'payment-proofs' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Allow public access to payment proofs" ON storage.objects
FOR SELECT USING (bucket_id = 'payment-proofs');

-- Also create delivery-photos bucket if needed
INSERT INTO storage.buckets (id, name, public) 
VALUES ('delivery-photos', 'delivery-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Create policies for delivery photos
CREATE POLICY "Allow riders to upload delivery photos" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'delivery-photos'
  AND auth.uid() IN (
    SELECT user_id FROM rider_profiles
  )
);

CREATE POLICY "Allow public access to delivery photos" ON storage.objects
FOR SELECT USING (bucket_id = 'delivery-photos');