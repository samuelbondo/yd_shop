import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const BASE_URL =
  import.meta.env.VITE_APP_URL || window.location.origin;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  realtime: {
    enabled: true,
    params: {
      eventsPerSecond: 10
    }
  },
  global: {
    headers: {
      'X-Client-Info': 'ecommerce-app',
    },
  },
});

export const getImageUrl = (imageUrl: string | null, webpUrl?: string | null): string => {
  const url = webpUrl || imageUrl;
  if (!url) return '/placeholder.svg';
  if (url.startsWith('http') || url.startsWith('/')) return url;
  return `${supabaseUrl}/storage/v1/object/public/${url}`;
};