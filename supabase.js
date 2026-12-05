import { CONFIG } from './config.js';

const configured = Boolean(
  CONFIG.SUPABASE_URL &&
  CONFIG.SUPABASE_ANON_KEY &&
  !CONFIG.SUPABASE_URL.includes('YOUR-PROJECT') &&
  !CONFIG.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE')
);

let client = null;
if (configured) {
  try {
    // Muat SDK hanya ketika konfigurasi tersedia. Bila CDN gagal/offline,
    // aplikasi lokal tetap dapat dibuka tanpa menggagalkan seluruh entry point.
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.120.0');
    client = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: {
        storage: window.sessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      },
      global: { headers: { 'X-Client-Info': 'personal-finance-static/1.0.0' } }
    });
  } catch (error) {
    // Jangan menampilkan isi error atau konfigurasi pada console.
    console.warn('[PERSONAL FINANCE] SDK cloud tidak tersedia; mode lokal tetap aktif.', error?.name || 'network error');
  }
}

export const supabase = client;
export const isSupabaseConfigured = configured;
