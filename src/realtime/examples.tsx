// PRODUCTION EXAMPLES - Enterprise Realtime Integration

import React, { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useProductsRealtime, useDeliveryRealtime, useOrdersRealtime } from '@/realtime/hooks'
import { useBufferedUpdates } from '@/realtime/useBufferedUpdates'

interface Product {
  id: string
  name: string
  price: number
  stock_quantity: number
  is_active: boolean
}

interface DeliveryTrackingItem {
  id: string
  order_id: string
  status: string
  location: string
  created_at: string
}

interface Order {
  id: string
  order_number: string
  vendor_id: string
  status: string
  total: number
  created_at: string
}

// Example A: Product Catalog with Stock Updates
export function ProductCatalog() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // EXISTING LOGIC - Keep unchanged
  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('products')
          .select('*')
          .eq('is_active', true)
        
        if (error) throw error
        if (data) setProducts(data)
      } catch (err) {
        setError('Failed to load products')
        console.error('Product fetch error')
      } finally {
        setLoading(false)
      }
    }
    fetchProducts()
  }, [])

  // NEW: Add realtime for stock updates
  useProductsRealtime<Product>(
    (product) => {
      setProducts(prev => prev.map(p => 
        p.id === product.id ? { ...p, ...product } : p
      ))
    }
  )

  if (loading) return <div>Loading products...</div>
  if (error) return <div>Error: {error}</div>

  return (
    <div className="grid grid-cols-4 gap-4">
      {products.map(product => (
        <div key={product.id} className="border p-4">
          <h3>{product.name}</h3>
          <p>${product.price}</p>
          <p>Stock: {product.stock_quantity}</p>
          {product.stock_quantity === 0 && (
            <span className="text-red-500">Out of Stock</span>
          )}
        </div>
      ))}
    </div>
  )
}

// Example B: Delivery Tracking with Buffered Updates
export function DeliveryTracking({ orderId }: { orderId: string }) {
  const [tracking, setTracking] = useState<DeliveryTrackingItem[]>([])
  const [loading, setLoading] = useState(true)

  // EXISTING LOGIC - Keep unchanged
  useEffect(() => {
    async function fetchTracking() {
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('delivery_tracking')
          .select('*')
          .eq('order_id', orderId)
          .order('created_at', { ascending: false })
        
        if (error) throw error
        if (data) setTracking(data)
      } catch (err) {
        console.error('Tracking fetch error')
      } finally {
        setLoading(false)
      }
    }
    fetchTracking()
  }, [orderId])

  // NEW: Buffered updates for frequent changes
  const applyUpdates = useBufferedUpdates<DeliveryTrackingItem>(
    (updates) => {
      setTracking(prev => 
        prev.map(t => {
          const update = updates.find(u => u.id === t.id)
          return update ?? t
        })
      )
    },
    500
  )

  useDeliveryRealtime<DeliveryTrackingItem>(
    // onInsert
    (tracking) => {
      if (tracking.order_id === orderId) {
        setTracking(prev => [tracking, ...prev])
      }
    },
    // onUpdate
    applyUpdates
  )

  if (loading) return <div>Loading tracking...</div>

  return (
    <div className="space-y-2">
      {tracking.map(item => (
        <div key={item.id} className="border p-3">
          <p>{item.status}</p>
          <p className="text-sm text-gray-500">{item.location}</p>
          <p className="text-xs">{new Date(item.created_at).toLocaleString()}</p>
        </div>
      ))}
    </div>
  )
}

// Example C: Vendor Dashboard with Order Updates
export function VendorDashboard() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  // EXISTING LOGIC - Keep unchanged
  useEffect(() => {
    async function fetchVendorOrders() {
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('orders')
          .select('*')
          .eq('vendor_id', 'current-vendor-id')
          .order('created_at', { ascending: false })
        
        if (error) throw error
        if (data) setOrders(data)
      } catch (err) {
        console.error('Orders fetch error')
      } finally {
        setLoading(false)
      }
    }
    fetchVendorOrders()
  }, [])

  // NEW: Realtime order updates
  useOrdersRealtime<Order>(
    // onInsert
    (order) => {
      if (order.vendor_id === 'current-vendor-id') {
        setOrders(prev => [order, ...prev])
      }
    },
    // onUpdate
    (order) => {
      if (order.vendor_id === 'current-vendor-id') {
        setOrders(prev => prev.map(o => o.id === order.id ? order : o))
      }
    }
  )

  if (loading) return <div>Loading orders...</div>

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'confirmed': return 'bg-blue-100 text-blue-800'
      default: return 'bg-green-100 text-green-800'
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
        <span className="text-sm text-gray-600">Live Updates Active</span>
      </div>
      
      {orders.map(order => (
        <div key={order.id} className="border p-4 rounded">
          <div className="flex justify-between items-center">
            <h3>Order #{order.order_number}</h3>
            <span className={`px-2 py-1 rounded text-sm ${getStatusClass(order.status)}`}>
              {order.status.toUpperCase()}
            </span>
          </div>
          <p className="text-gray-600">${order.total}</p>
        </div>
      ))}
    </div>
  )
}