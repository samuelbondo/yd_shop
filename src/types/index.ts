// User types
export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  avatar_url?: string;
  role: 'customer' | 'vendor' | 'rider' | 'admin';
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
}

// Location types
export interface Location {
  id: string;
  province: string;
  district: string;
  sector?: string;
  delivery_fee: number;
  is_active: boolean;
}

// Category types
export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image_url?: string;
  parent_id?: string;
  is_active: boolean;
  sort_order: number;
}

// Vendor types
export interface VendorProfile {
  id: string;
  user_id: string;
  business_name: string;
  business_description?: string;
  logo_url?: string;
  cover_image_url?: string;
  location_id?: string;
  address?: string;
  momo_number?: string;
  momo_name?: string;
  airtel_number?: string;
  airtel_name?: string;
  is_verified: boolean;
  rating: number;
  total_reviews: number;
  total_sales: number;
  created_at: string;
  location?: Location;
}

// Rider types
export interface RiderProfile {
  id: string;
  user_id: string;
  vehicle_type: 'bicycle' | 'motorcycle' | 'car' | 'van';
  vehicle_plate?: string;
  license_number?: string;
  id_card_url?: string;
  license_url?: string;
  location_id?: string;
  availability: 'available' | 'busy' | 'offline';
  is_verified: boolean;
  rating: number;
  total_deliveries: number;
  total_earnings: number;
  created_at: string;
  location?: Location;
}

// Product types
export interface Product {
  id: string;
  vendor_id: string;
  category_id?: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  compare_price?: number;
  cost_price?: number;
  stock_quantity: number;
  low_stock_threshold: number;
  sku?: string;
  status: 'draft' | 'active' | 'out_of_stock' | 'discontinued';
  is_featured: boolean;
  weight?: number;
  dimensions?: string;
  tags?: string[];
  location_id?: string;
  views: number;
  rating: number;
  total_reviews: number;
  is_approved: boolean;
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at: string;
  images?: ProductImage[];
  variants?: ProductVariant[];
  category?: Category;
  vendor?: VendorProfile;
  location?: Location;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  alt_text?: string;
  is_primary: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  sku?: string;
  price?: number;
  stock_quantity: number;
  attributes?: Record<string, string>;
  image_url?: string;
  is_active: boolean;
}

// Cart types
export interface Cart {
  id: string;
  user_id?: string;
  session_id?: string;
  created_at: string;
  items?: CartItem[];
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  variant_id?: string;
  quantity: number;
  product?: Product;
  variant?: ProductVariant;
}

// Order types
export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  vendor_id: string;
  rider_id?: string;
  status: 'pending' | 'confirmed' | 'processing' | 'ready_for_pickup' | 'out_for_delivery' | 'delivered' | 'cancelled';
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  delivery_type: 'delivery' | 'pickup';
  delivery_location_id?: string;
  delivery_address?: string;
  delivery_notes?: string;
  pickup_location?: string;
  customer_name: string;
  customer_phone: string;
  customer_email?: string;
  estimated_delivery?: string;
  delivered_at?: string;
  cancelled_at?: string;
  cancellation_reason?: string;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
  payment?: Payment;
  delivery_tracking?: DeliveryTracking;
  vendor?: VendorProfile;
  rider?: RiderProfile;
  location?: Location;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id?: string;
  product_name: string;
  variant_name?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  product?: Product;
}

// Payment types
export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  payment_method: 'mtn_momo' | 'airtel_money' | 'cash_on_delivery';
  status: 'pending' | 'uploaded' | 'verified' | 'rejected' | 'refunded';
  transaction_id?: string;
  proof_image_url?: string;
  payer_phone?: string;
  payer_name?: string;
  verified_by?: string;
  verified_at?: string;
  rejection_reason?: string;
  notes?: string;
  created_at: string;
}

// Delivery tracking types
export interface DeliveryTracking {
  id: string;
  order_id: string;
  rider_id?: string;
  status: 'pending' | 'assigned' | 'picked_up' | 'in_transit' | 'delivered' | 'failed';
  latitude?: number;
  longitude?: number;
  pickup_photo_url?: string;
  delivery_photo_url?: string;
  signature_url?: string;
  notes?: string;
  picked_up_at?: string;
  delivered_at?: string;
  created_at: string;
}

// Review types
export interface Review {
  id: string;
  user_id: string;
  product_id: string;
  vendor_id?: string;
  order_id?: string;
  rating: number;
  title?: string;
  comment?: string;
  images?: string[];
  is_verified_purchase: boolean;
  is_approved: boolean;
  created_at: string;
  user?: User;
}

// Notification types
export interface Notification {
  id: string;
  user_id: string;
  type: 'order' | 'payment' | 'delivery' | 'system' | 'promotion';
  title: string;
  message: string;
  data?: Record<string, any>;
  is_read: boolean;
  created_at: string;
}

// Earnings types
export interface Earning {
  id: string;
  user_id: string;
  order_id?: string;
  type: 'sale' | 'delivery' | 'commission' | 'refund' | 'bonus';
  amount: number;
  commission: number;
  net_amount: number;
  status: 'pending' | 'available' | 'withdrawn' | 'cancelled';
  description?: string;
  created_at: string;
}

// Application types
export interface VendorApplication {
  id: string;
  user_id: string;
  business_name: string;
  business_description?: string;
  business_type?: string;
  location_id?: string;
  address?: string;
  phone: string;
  email: string;
  id_card_url?: string;
  business_license_url?: string;
  momo_number?: string;
  momo_name?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  notes?: string;
  created_at: string;
  location?: Location;
}

export interface RiderApplication {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  email: string;
  location_id?: string;
  address?: string;
  vehicle_type: 'bicycle' | 'motorcycle' | 'car' | 'van';
  vehicle_plate?: string;
  id_card_url?: string;
  license_url?: string;
  vehicle_photo_url?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by?: string;
  reviewed_at?: string;
  rejection_reason?: string;
  notes?: string;
  created_at: string;
  location?: Location;
}

// System settings
export interface SystemSettings {
  id: string;
  key: string;
  value: Record<string, any>;
  description?: string;
  updated_by?: string;
  created_at: string;
  updated_at: string;
}
