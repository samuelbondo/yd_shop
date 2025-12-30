import { supabase } from './supabase';
import { notificationService } from './notifications';

export class CustomerOrderService {
  static async placeOrder(orderData: {
    items: Array<{ product_id: string; quantity: number; price: number; product_name: string }>;
    delivery_address: string;
    delivery_fee: number;
    payment_method: string;
    notes?: string;
  }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get user profile for customer info
      const { data: userProfile } = await supabase
        .from('users')
        .select('full_name, phone')
        .eq('id', user.id)
        .single();

      const subtotal = orderData.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const total = subtotal + orderData.delivery_fee;
      const orderNumber = `ORD-${Date.now()}`;

      // Create order with customer info for admin/rider visibility
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
          user_id: user.id,
          order_number: orderNumber,
          status: 'pending',
          subtotal,
          delivery_fee: orderData.delivery_fee,
          total,
          delivery_address: orderData.delivery_address,
          delivery_notes: orderData.notes,
          payment_method: orderData.payment_method,
          customer_name: userProfile?.full_name || user.email?.split('@')[0] || 'Customer',
          customer_phone: userProfile?.phone || '',
          customer_email: user.email,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = orderData.items.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.price * item.quantity
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      // Notify admin of new order
      await notificationService.sendNotification({
        user_id: 'admin',
        title: 'New Order Received',
        message: `New order ${orderNumber} from ${userProfile?.full_name || 'Customer'} - Total: ${total.toLocaleString()} RWF`,
        type: 'new_order'
      });

      // Notify customer of order confirmation
      await notificationService.sendNotification({
        user_id: user.id,
        title: 'Order Placed Successfully',
        message: `Your order ${orderNumber} has been placed and is pending approval. Total: ${total.toLocaleString()} RWF`,
        type: 'order_confirmation'
      });

      return { data: order, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }

  static async getCustomerOrders(userId: string) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*, products(name, images)),
          rider:rider_profiles(user:users(full_name, phone))
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { data: data || [], error: null };
    } catch (error: any) {
      return { data: [], error: error.message };
    }
  }

  static async trackOrder(orderId: string) {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items(*, products(name, images)),
          delivery_tracking(*)
        `)
        .eq('id', orderId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error: error.message };
    }
  }

  static subscribeToOrderUpdates(userId: string, callback: (order: any) => void) {
    const subscription = supabase
      .channel(`customer-orders-${userId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `user_id=eq.${userId}`
      }, (payload) => {
        callback(payload.new);
      })
      .subscribe();

    return () => subscription.unsubscribe();
  }

  static async cancelOrder(orderId: string, reason?: string) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Use same RPC as admin for consistency
      const { error } = await supabase.rpc('update_order_status', {
        order_id: orderId,
        new_status: 'cancelled',
        notes: `Order cancelled by customer. Reason: ${reason || 'No reason provided'}`
      });

      if (error) throw error;

      // Notify admin
      await notificationService.sendNotification({
        user_id: 'admin',
        title: 'Order Cancelled',
        message: `Customer cancelled order ${orderId.slice(-8)}. Reason: ${reason || 'No reason provided'}`,
        type: 'order_cancelled'
      });

      return { success: true, error: null };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}