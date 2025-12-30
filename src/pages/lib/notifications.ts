// Real-time notifications system
import { supabase } from './supabase';
import { User } from '../types';

export interface NotificationData {
  type: 'order' | 'payment' | 'delivery' | 'system' | 'promotion';
  title: string;
  message: string;
  data?: Record<string, any>;
  userId: string;
}

export class NotificationService {
  private static instance: NotificationService;
  private subscriptions: Map<string, any> = new Map();

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async sendNotification(data: {
    user_id: string;
    title: string;
    message: string;
    type: string;
  }): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert({
          user_id: data.user_id,
          type: data.type,
          title: data.title,
          message: data.message,
          is_read: false,
          created_at: new Date().toISOString()
        });

      if (error) throw error;
    } catch (error) {
      console.error('Failed to send notification:', error);
    }
  }

  // Send bulk notifications
  async sendBulkNotifications(notifications: NotificationData[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('notifications')
        .insert(notifications.map(n => ({
          user_id: n.userId,
          type: n.type,
          title: n.title,
          message: n.message,
          data: n.data || {},
          is_read: false
        })));

      if (error) throw error;
    } catch (error) {
      console.error('Failed to send bulk notifications:', error);
    }
  }

  // Subscribe to real-time notifications for a user
  subscribeToNotifications(userId: string, callback: (notification: any) => void): void {
    const subscription = supabase
      .channel(`notifications:${userId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      }, callback)
      .subscribe();

    this.subscriptions.set(userId, subscription);
  }

  // Unsubscribe from notifications
  unsubscribeFromNotifications(userId: string): void {
    const subscription = this.subscriptions.get(userId);
    if (subscription) {
      subscription.unsubscribe();
      this.subscriptions.delete(userId);
    }
  }

  // Mark notification as read
  async markAsRead(notificationId: string): Promise<void> {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }

  // Mark all notifications as read for user
  async markAllAsRead(userId: string): Promise<void> {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  }

  // Get unread count for user
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('is_read', false);

      return count || 0;
    } catch (error) {
      console.error('Failed to get unread count:', error);
      return 0;
    }
  }

  // Order-specific notifications
  async notifyOrderStatusChange(orderId: string, status: string, userId: string): Promise<void> {
    const statusMessages = {
      confirmed: 'Your order has been confirmed and is being prepared',
      processing: 'Your order is being processed by the vendor',
      ready_for_pickup: 'Your order is ready for pickup',
      out_for_delivery: 'Your order is out for delivery',
      delivered: 'Your order has been delivered successfully',
      cancelled: 'Your order has been cancelled'
    };

    await this.sendNotification({
      type: 'order',
      title: 'Order Status Update',
      message: statusMessages[status as keyof typeof statusMessages] || `Order status updated to ${status}`,
      data: { orderId, status },
      userId
    });
  }

  // Payment-specific notifications
  async notifyPaymentVerification(orderId: string, status: 'verified' | 'rejected', userId: string): Promise<void> {
    const message = status === 'verified' 
      ? 'Your payment has been verified and your order is confirmed'
      : 'Your payment was rejected. Please upload a new payment proof';

    await this.sendNotification({
      type: 'payment',
      title: 'Payment Update',
      message,
      data: { orderId, status },
      userId
    });
  }

  // Vendor application notifications
  async notifyVendorApplication(applicationId: string, status: 'approved' | 'rejected', userId: string): Promise<void> {
    const message = status === 'approved'
      ? 'Congratulations! Your vendor application has been approved'
      : 'Your vendor application has been rejected. Please check the details and reapply';

    await this.sendNotification({
      type: 'system',
      title: 'Vendor Application Update',
      message,
      data: { applicationId, status },
      userId
    });
  }

  // Rider application notifications
  async notifyRiderApplication(applicationId: string, status: 'approved' | 'rejected', userId: string): Promise<void> {
    const message = status === 'approved'
      ? 'Congratulations! Your rider application has been approved'
      : 'Your rider application has been rejected. Please check the details and reapply';

    await this.sendNotification({
      type: 'system',
      title: 'Rider Application Update',
      message,
      data: { applicationId, status },
      userId
    });
  }

  // System-wide notifications
  async sendSystemNotification(title: string, message: string, userRole?: string): Promise<void> {
    try {
      let query = supabase.from('users').select('id');
      
      if (userRole && userRole !== 'all') {
        // Map frontend role names to database role names
        const roleMapping: { [key: string]: string } = {
          'vendor': 'vendor',
          'rider': 'rider', 
          'customer': 'customer',
          'admin': 'admin'
        };
        
        const dbRole = roleMapping[userRole] || userRole;
        query = query.eq('role', dbRole);
      }

      const { data: users } = await query;
      
      if (users) {
        const notifications = users.map(user => ({
          type: 'system' as const,
          title,
          message,
          userId: user.id
        }));

        await this.sendBulkNotifications(notifications);
      }
    } catch (error) {
      console.error('Failed to send system notification:', error);
    }
  }
}

export const notificationService = NotificationService.getInstance();