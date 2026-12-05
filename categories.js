import { DEFAULT_CATEGORIES } from './config.js';
import { createId, nextTimestamp } from './storage.js';

export function getCategories(store, type, includeDeleted = false) {
  const defaults = DEFAULT_CATEGORIES[type] || [];
  const custom = (store.categories || [])
    .filter((item) => item.type === type && (includeDeleted || !item.deleted_at))
    .map((item) => item.name);
  return [...new Set([...defaults, ...custom])].sort((a, b) => a.localeCompare(b, 'id'));
}

export function addCategory(store, input, userId) {
  const name = String(input.name || '').trim();
  const type = input.type;
  if (!['income', 'expense'].includes(type)) throw new Error('Jenis kategori tidak valid.');
  if (name.length < 2 || name.length > 32) throw new Error('Nama kategori harus 2–32 karakter.');
  const existing = getCategories(store, type).some((item) => item.toLocaleLowerCase('id') === name.toLocaleLowerCase('id'));
  if (existing) throw new Error('Kategori tersebut sudah tersedia.');
  const now = nextTimestamp();
  const record = { id: createId(), user_id: userId === 'guest' ? null : userId, name, type, created_at: now, updated_at: now, deleted_at: null };
  store.categories.push(record);
  return record;
}

export function removeCategory(store, id) {
  const record = store.categories.find((item) => item.id === id && !item.deleted_at);
  if (!record) throw new Error('Kategori tidak ditemukan.');
  record.deleted_at = nextTimestamp(record.updated_at);
  record.updated_at = record.deleted_at;
}
