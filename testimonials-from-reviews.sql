-- Get testimonials from existing reviews (no new table needed)
CREATE OR REPLACE FUNCTION get_featured_testimonials(limit_count INTEGER DEFAULT 3)
RETURNS TABLE (
    id UUID,
    customer_name TEXT,
    customer_location TEXT,
    testimonial_text TEXT,
    rating INTEGER,
    customer_avatar_url TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        r.id,
        COALESCE(u.full_name, 'Anonymous') as customer_name,
        COALESCE(u.location, 'Rwanda') as customer_location,
        r.comment as testimonial_text,
        r.rating,
        u.avatar_url as customer_avatar_url
    FROM reviews r
    LEFT JOIN users u ON r.user_id = u.id
    WHERE r.rating >= 3 
    AND r.comment IS NOT NULL 
    AND LENGTH(TRIM(r.comment)) > 5
    AND r.is_featured = true
    ORDER BY r.created_at DESC
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add is_featured column to reviews table if not exists
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;

-- Admin can mark reviews as featured testimonials
UPDATE reviews 
SET is_featured = true 
WHERE rating = 5 
AND comment IS NOT NULL 
AND LENGTH(comment) > 30
AND id IN (
    SELECT id FROM reviews 
    WHERE rating = 5 
    AND comment IS NOT NULL 
    AND LENGTH(comment) > 30
    ORDER BY created_at DESC 
    LIMIT 3
);