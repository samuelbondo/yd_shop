import { supabase } from './supabase';

export interface FeedbackData {
  name?: string;
  email?: string;
  message: string;
  rating?: number;
}

export interface Feedback extends FeedbackData {
  id: string;
  created_at: string;
}

// Legacy interface for backward compatibility
export interface FeedbackRecord extends Feedback {}

export class FeedbackService {
  static async submitFeedback(data: FeedbackData) {
    try {
      const { error } = await supabase
        .from('feedbacks')
        .insert([{
          name: data.name || null,
          email: data.email || null,
          message: data.message,
          rating: data.rating || null
        }]);

      if (error) {
        console.error('Supabase error:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      console.error('Feedback submission error:', error);
      return { success: false, error: 'Failed to submit feedback' };
    }
  }

  static async getAllFeedback(): Promise<{ data: Feedback[]; error?: { message: string } }> {
    try {
      const { data, error } = await supabase
        .from('feedbacks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        return { data: [], error: { message: error.message } };
      }

      return { data: data || [] };
    } catch (error) {
      console.error('Feedback fetch error:', error);
      return { data: [], error: { message: 'Failed to fetch feedback' } };
    }
  }

  static async getFeedbackStats(): Promise<{ data?: any; error?: { message: string } }> {
    try {
      const { data, error } = await supabase.rpc('get_feedback_stats');

      if (error) {
        console.error('Supabase error:', error);
        return { error: { message: error.message } };
      }

      return { data };
    } catch (error) {
      console.error('Feedback stats error:', error);
      return { error: { message: 'Failed to fetch feedback stats' } };
    }
  }
}