import { supabase } from './supabase.js';
import { CONFIG } from './config.js';
import { saveStore } from './storage.js';

const TABLES = [
  { key: 'transactions', table: 'transactions', mutable: true },
  { key: 'savings_goals', table: 'savings_goals', mutable: true },
  { key: 'categories', table: 'categories', mutable: true },
  { key: 'savings_history', table: 'savings_history', mutable: false }
];

function stamp(record, mutable) {
  return new Date(record.updated_at || record.created_at || 0).getTime() || 0;
}

async function fetchAll(table, userId) {
  const rows = [];
  let from = 0;
  while (true) {
    const to = from + CONFIG.SYNC_PAGE_SIZE - 1;
    const { data, error } = await supabase.from(table).select('*').eq('user_id', userId).order('id').range(from, to);
    if (error) throw error;
    rows.push(...(data || []));
    if (!data || data.length < CONFIG.SYNC_PAGE_SIZE) break;
    from += CONFIG.SYNC_PAGE_SIZE;
  }
  return rows;
}

function normalizeLocal(records, userId) {
  return records
    .filter((record) => !record.user_id || record.user_id === userId)
    .map((record) => ({ ...record, user_id: userId }));
}

async function syncCollection(store, definition, userId) {
  const local = normalizeLocal(store[definition.key] || [], userId);
  const remote = await fetchAll(definition.table, userId);
  const remoteById = new Map(remote.map((item) => [item.id, item]));
  const localById = new Map(local.map((item) => [item.id, item]));
  const mergedById = new Map();
  const upload = [];

  for (const [id, localRecord] of localById) {
    const remoteRecord = remoteById.get(id);
    if (!remoteRecord) {
      mergedById.set(id, localRecord);
      upload.push(localRecord);
      continue;
    }
    if (definition.mutable && stamp(localRecord, true) > stamp(remoteRecord, true)) {
      mergedById.set(id, localRecord);
      upload.push(localRecord);
    } else {
      // Jika timestamp sama, versi cloud menang agar hasil konflik konsisten.
      mergedById.set(id, remoteRecord);
    }
  }
  for (const [id, remoteRecord] of remoteById) {
    if (!localById.has(id)) mergedById.set(id, remoteRecord);
  }

  // Upsert idempotent: retry setelah jaringan putus tidak menggandakan baris.
  for (let index = 0; index < upload.length; index += 100) {
    const chunk = upload.slice(index, index + 100);
    const { error } = await supabase.from(definition.table).upsert(chunk, { onConflict: 'id' });
    if (error) throw error;
  }
  // Ambil timestamp hasil trigger database agar edit berikutnya memakai versi server terakhir.
  if (upload.length) {
    const refreshed = await fetchAll(definition.table, userId);
    for (const remoteRecord of refreshed) {
      const localRecord = mergedById.get(remoteRecord.id);
      if (!localRecord || !definition.mutable || stamp(remoteRecord, true) >= stamp(localRecord, true)) {
        mergedById.set(remoteRecord.id, remoteRecord);
      }
    }
  }
  return [...mergedById.values()];
}

export async function syncNow(user, store, userKey, onStatus = () => {}) {
  if (!supabase || !user?.id) throw new Error('Akun cloud belum aktif.');
  if (!navigator.onLine) throw new Error('Tidak ada koneksi internet. Data lokal tetap aman.');
  onStatus('syncing');
  try {
    // Sinkronisasi merupakan merge per-ID (bukan replace seluruh cache lokal).
    // Konflik edit pada record yang sama diselesaikan dengan updated_at terbaru.
    for (const definition of TABLES) {
      store[definition.key] = await syncCollection(store, definition, user.id);
    }
    store.meta = store.meta || {};
    store.meta.lastSyncAt = new Date().toISOString();
    const saved = saveStore(userKey, store);
    if (!saved) throw new Error('Sinkronisasi berhasil, tetapi cache lokal tidak dapat diperbarui. Periksa ruang penyimpanan perangkat.');
    onStatus('online');
    return store;
  } catch (error) {
    onStatus('error');
    throw error;
  }
}
