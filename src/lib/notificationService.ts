import { supabase } from './supabase';
import { errorHandler } from './errorHandler';
export interface NotificationLog {
  id: string;
  order_id: string;
  attempt_number: number;
  status: 'success' | 'failed' | 'retry_scheduled';
  error_message?: string;
  response_data?: any;
  created_at: string;
  updated_at: string;
}
export interface NotificationMetrics {
  total_sent: number;
  total_failed: number;
  total_retry_success: number;
  retry_success_rate: number;
  today_sent: number;
  today_failed: number;
  last_7_days_sent: number;
  last_7_days_failed: number;
  last_30_days_sent: number;
  last_30_days_failed: number;
}
export class NotificationService {
  /**
   * Manually resend notification for an order (admin only)
   */
  static async resendOrderNotification(orderId: string): Promise<{ success: boolean; message: string }> {
    try {
      const { data, error } = await supabase.rpc('resend_order_notification', {
        order_id: orderId
      });
      if (error) {
        throw error;
      }
      return {
        success: data?.success || false,
        message: data?.message || 'Notification resent successfully'
      };
    } catch (error) {
      await errorHandler.handleApiError(error, 'resendOrderNotification');
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to resend notification'
      };
    }
  }
  /**
   * Get notification metrics for admin dashboard
   */
  static async getNotificationMetrics(filters?: {
    start_date?: string;
    end_date?: string;
  }): Promise<NotificationMetrics | null> {
    try {
      const { data, error } = await supabase.rpc('get_notification_metrics', {
        filters: filters || {}
      });
      if (error) {
        throw error;
      }
      return data as NotificationMetrics;
    } catch (error) {
      await errorHandler.handleApiError(error, 'getNotificationMetrics');
      return null;
    }
  }
  /**
   * Get notification logs for a specific order
   */
  static async getOrderNotificationLogs(orderId: string): Promise<NotificationLog[]> {
    try {
      const { data, error } = await supabase
        .from('notification_logs')
        .select('*')
        .eq('order_id', orderId)
        .order('attempt_number', { ascending: true });
      if (error) {
        throw error;
      }
      return data || [];
    } catch (error) {
      await errorHandler.handleApiError(error, 'getOrderNotificationLogs');
      return [];
    }
  }
  /**
   * Get recent notification logs (for admin dashboard)
   */
  static async getRecentNotificationLogs(limit: number = 50): Promise<NotificationLog[]> {
    try {
      const { data, error } = await supabase
        .from('notification_logs')
        .select(`
          *,
          orders!notification_logs_order_id_fkey(order_number, customer_name)
        `)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (error) {
        throw error;
      }
      return data || [];
    } catch (error) {
      await errorHandler.handleApiError(error, 'getRecentNotificationLogs');
      return [];
    }
  }
}
