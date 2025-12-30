-- Create user avatars storage bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('user-avatars', 'user-avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Allow avatar uploads
CREATE POLICY "Allow avatar uploads" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'user-avatars');

-- Allow public avatar access
CREATE POLICY "Allow public avatar access" ON storage.objects
FOR SELECT USING (bucket_id = 'user-avatars');