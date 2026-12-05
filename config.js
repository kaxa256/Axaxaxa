// Konfigurasi pusat. Isi URL dan anon/publishable key milik project Supabase Anda.
export const CONFIG = Object.freeze({
  SUPABASE_URL: 'https://rmsebrdrthdzlylmpmok.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_x1hnMv1uydL-3No2W-A81A_Y2-QhIXd',
  APP_NAME: 'PERSONAL FINANCE',
  APP_VERSION: '1.0.0',
  STORAGE_PREFIX: 'personal-finance:v1:',
  MAX_AMOUNT: Number.MAX_SAFE_INTEGER,
  PAGE_SIZE: 15,
  SYNC_PAGE_SIZE: 1000,
  DEBUG: false
});

export const DEFAULT_CATEGORIES = Object.freeze({
  income: ['Uang saku', 'Gaji', 'Bonus', 'Hadiah', 'Bisnis', 'Lainnya'],
  expense: ['Makanan', 'Transportasi', 'Pendidikan', 'Kebutuhan pribadi', 'Hiburan', 'Tagihan', 'Kesehatan', 'Lainnya']
});

export const PAGE_META = Object.freeze({
  dashboard: ['RINGKASAN KEUANGAN', 'Dashboard'],
  transactions: ['CATATAN KEUANGAN', 'Transaksi'],
  savings: ['RENCANA MASA DEPAN', 'Tabungan'],
  analytics: ['INSIGHT KEUANGAN', 'Analisis'],
  settings: ['PREFERENSI APLIKASI', 'Pengaturan']
});
