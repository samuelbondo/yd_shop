// Example: How to integrate realtime into existing cart component
import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useCartItemsRealtime } from '@/hooks/useRealtimeHooks';

export function CartComponent({ userId }: { userId: string }) {
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // EXISTING LOGIC - Keep unchanged
  useEffect(() => {
    async function fetchCartItems() {
      setLoading(true);
      const { data, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('user_id', userId);
      
      if (!error && data) {
        setCartItems(data);
      }
      setLoading(false);
    }

    if (userId) {
      fetchCartItems();
    }
  }, [userId]);

  // NEW: Add realtime subscription (additive only)
  useCartItemsRealtime(cartItems, setCartItems, userId);

  // EXISTING UI LOGIC - Keep unchanged
  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {cartItems.map(item => (
        <div key={item.id}>
          {item.product_name} - Qty: {item.quantity}
        </div>
      ))}
    </div>
  );
}

// Example: Orders component with realtime
export function OrdersComponent({ userId }: { userId: string }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // EXISTING LOGIC - Keep unchanged
  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setOrders(data);
      }
      setLoading(false);
    }

    if (userId) {
      fetchOrders();
    }
  }, [userId]);

  // NEW: Add realtime subscription (additive only)
  useOrdersRealtime(orders, setOrders, userId);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {orders.map(order => (
        <div key={order.id}>
          Order #{order.id} - Status: {order.status}
        </div>
      ))}
    </div>
  );
}

// Example: Product listing with realtime stock updates
export function ProductsComponent() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // EXISTING LOGIC - Keep unchanged
  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true);
      
      if (!error && data) {
        setProducts(data);
      }
      setLoading(false);
    }

    fetchProducts();
  }, []);

  // NEW: Add realtime subscription for stock/price updates
  useProductsRealtime(products, setProducts);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {products.map(product => (
        <div key={product.id}>
          {product.name} - ${product.price} (Stock: {product.stock_quantity})
        </div>
      ))}
    </div>
  );
}