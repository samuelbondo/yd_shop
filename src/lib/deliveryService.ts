import { supabase } from './supabase';

export class DeliveryService {
  static async getActiveLocations() {
    const { data, error } = await supabase
      .from('locations')
      .select('id, province, district, sector, delivery_fee')
      .eq('is_active', true)
      .order('province, district, sector');
    
    if (error) throw error;
    return data || [];
  }

  static async calculateDeliveryFee(locationId: string, subtotal: number) {
    const { data, error } = await supabase
      .rpc('calculate_delivery_fee', {
        p_location_id: locationId,
        p_order_total: subtotal
      });
    
    if (error) throw error;
    return data || 0;
  }

  // Fetch approved riders (admin-only)
  static async getApprovedRiders() {
    const { data, error } = await supabase
      .from('rider_profiles')
      .select(`
        user_id,
        location_id,
        locations(province, district, sector)
      `)
      .eq('is_verified', true);
    
    if (error) throw error;
    return data || [];
  }

  // Create delivery (ADMIN ACTION ONLY)
  static async createDelivery(orderData: {
    order_id: string;
    rider_id: string;
    notes?: string;
  }) {
    const { error } = await supabase
      .from('delivery_tracking')
      .insert({
        order_id: orderData.order_id,
        rider_id: orderData.rider_id,
        status: 'assigned',
        notes: orderData.notes || null
      });
    
    if (error) throw error;
    return true;
  }

  // Reassignment logic (ADMIN ACTION ONLY)
  static async reassignRider(deliveryId: string, newRiderId: string) {
    const { error } = await supabase
      .from('delivery_tracking')
      .update({
        rider_id: newRiderId,
        status: 'assigned'
      })
      .eq('id', deliveryId);
    
    if (error) throw error;
    return true;
  }

  // Fetch deliveries for rider dashboard (RLS enforced)
  static async getRiderDeliveries() {
    const { data, error } = await supabase
      .from('delivery_tracking')
      .select(`
        id,
        status,
        notes,
        picked_up_at,
        delivered_at,
        orders (
          id,
          customer_name,
          customer_phone,
          delivery_address,
          total,
          locations (province, district, sector)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  }

  // Update delivery status (RIDER ACTION ONLY - RLS enforced)
  static async updateDeliveryStatus(deliveryId: string, status: string, deliveryPhotoUrl?: string) {
    const updateData: any = {
      status,
      ...(status === 'delivered' && { delivered_at: new Date().toISOString() }),
      ...(status === 'picked_up' && { picked_up_at: new Date().toISOString() }),
      ...(deliveryPhotoUrl && { delivery_photo_url: deliveryPhotoUrl })
    };

    const { error } = await supabase
      .from('delivery_tracking')
      .update(updateData)
      .eq('id', deliveryId);
    
    if (error) throw error;
    return true;
  }

  // Get SLA info (frontend only - no enforcement)
  static async getLocationSLA(locationId: string) {
    const { data, error } = await supabase
      .from('locations')
      .select('estimated_delivery_minutes')
      .eq('id', locationId)
      .single();
    
    if (error) throw error;
    return data?.estimated_delivery_minutes || 60; // Default 60 minutes
  }

  // Get delivery tracking with order details
  static async getDeliveryWithOrder(orderId: string) {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id,
        status,
        delivery_tracking (
          status,
          picked_up_at,
          delivered_at,
          created_at
        )
      `)
      .eq('id', orderId)
      .single();
    
    if (error) throw error;
    return data;
  }
}