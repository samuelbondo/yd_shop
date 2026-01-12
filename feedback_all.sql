-- Temporary Feedback System - Simple Setup
-- Run this file in Supabase SQL Editor to set up temporary feedback
-- Easy to drop/remove for final deployment

-- Drop existing feedbacks table if exists (clean start)
DROP TABLE IF EXISTS public.feedbacks CASCADE;

-- Create simple feedbacks table
CREATE TABLE public.feedbacks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT,
    email TEXT,
    message TEXT NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- Simple RLS policies
CREATE POLICY "Allow public feedback submissions" ON public.feedbacks
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow admin to view all feedback" ON public.feedbacks
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE users.id = auth.uid()
            AND users.role = 'admin'
        )
    );

-- Grant permissions
GRANT INSERT ON public.feedbacks TO anon;
GRANT INSERT ON public.feedbacks TO authenticated;
GRANT SELECT ON public.feedbacks TO authenticated;

-- Simple stats function (optional)
CREATE OR REPLACE FUNCTION get_feedback_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN (
        SELECT jsonb_build_object(
            'total_feedbacks', COUNT(*),
            'average_rating', ROUND(AVG(rating)::numeric, 2),
            'recent_feedbacks', COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')
        )
        FROM public.feedbacks
    );
END;
$$;

GRANT EXECUTE ON FUNCTION get_feedback_stats() TO authenticated;

-- To completely remove this temporary system, run:
-- DROP FUNCTION IF EXISTS get_feedback_stats();
-- DROP TABLE IF EXISTS public.feedbacks CASCADE;