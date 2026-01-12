-- Fix admin product creation - add missing RLS policy
-- Run this in Supabase SQL editor

-- Allow admins to create products
DROP POLICY IF EXISTS "Admins can create products" ON products;
CREATE POLICY "Admins can create products" ON products
FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- Allow admins to update products  
DROP POLICY IF EXISTS "Admins can update products" ON products;
CREATE POLICY "Admins can update products" ON products
FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);