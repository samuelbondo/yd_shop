-- Create testimonials table for dynamic testimonials management
CREATE TABLE IF NOT EXISTS testimonials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_name VARCHAR(100) NOT NULL,
    customer_location VARCHAR(100) NOT NULL,
    testimonial_text TEXT NOT NULL,
    rating INTEGER DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
    customer_avatar_url TEXT,
    is_featured BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    order_id UUID REFERENCES orders(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert sample testimonials (replace hardcoded ones)
INSERT INTO testimonials (customer_name, customer_location, testimonial_text, rating, is_featured, is_active) VALUES
('Jean Pierre', 'Huye', 'Amazing service! Got my laptop delivered the same day. The prices are very affordable for students.', 5, true, true),
('Marie Claire', 'Nyanza', 'I love shopping on YDM. The vendors are trustworthy and the delivery is always on time.', 5, true, true),
('Patrick', 'Kigali', 'As a vendor, YDM has helped me reach more customers. The platform is easy to use and support is great.', 5, true, true);

-- RLS policies
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active testimonials" ON testimonials
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admin can manage testimonials" ON testimonials
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM users 
            WHERE users.id = auth.uid() 
            AND users.role = 'admin'
        )
    );

-- Function to get featured testimonials
CREATE OR REPLACE FUNCTION get_featured_testimonials(limit_count INTEGER DEFAULT 3)
RETURNS TABLE (
    id UUID,
    customer_name VARCHAR,
    customer_location VARCHAR,
    testimonial_text TEXT,
    rating INTEGER,
    customer_avatar_url TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.id,
        t.customer_name,
        t.customer_location,
        t.testimonial_text,
        t.rating,
        t.customer_avatar_url
    FROM testimonials t
    WHERE t.is_active = true AND t.is_featured = true
    ORDER BY t.created_at DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;