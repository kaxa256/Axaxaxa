import { CONFIG } from './config.js';

export function createEmptyStore() {
  return {
    schemaVersion: 1,
    transactions: [],
    savings_goals: [],
    savings_history: [],
    categories: [],
    meta: { lastSyncAt: null }
  };
}

function storageKey(userKey) {
  return `${CONFIG.STORAGE_PREFIX}${userKey || 'guest'}`;
}

export function loadStore(userKey = 'guest') {
  const empty = createEmptyStore();
  try {
    const raw = window.localStorage.getItem(storageKey(userKey));
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 1) return empty;
    for (const key of ['transactions', 'savings_goals', 'savings_history', 'categories']) {
      if (!Array.isArray(parsed[key])) parsed[key] = [];
    }
    parsed.meta = parsed.meta && typeof parsed.meta === 'object' ? parsed.meta : { lastSyncAt: null };
    return { ...empty, ...parsed };
  } catch (error) {
    console.warn('[PERSONAL FINANCE] Cache lokal tidak dapat dibaca:', error?.name || 'storage error');
    return empty;
  }
}

export function saveStore(userKey = 'guest', store) {
  try {
    window.localStorage.setItem(storageKey(userKey), JSON.stringify(store));
    return true;
  } catch (error) {
    console.warn('[PERSONAL FINANCE] Cache lokal gagal disimpan:', error?.name || 'storage error');
    return false;
  }
}

export function clearStore(userKey = 'guest') {
  try {
    window.localStorage.removeItem(storageKey(userKey));
    return true;
  } catch {
    return false;
  }
}

export function createId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  // Fallback UUID v4 menggunakan crypto.getRandomValues bila tersedia.
  const bytes = new Uint8Array(16);
  if (window.crypto?.getRandomValues) window.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function isValidAmount(value, allowZero = false) {
  return Number.isSafeInteger(value) && value <= CONFIG.MAX_AMOUNT && (allowZero ? value >= 0 : value > 0);
}

export function nextTimestamp(previous = null) {
  const previousMs = previous ? Date.parse(previous) : 0;
  return new Date(Math.max(Date.now(), Number.isFinite(previousMs) ? previousMs + 1 : 0)).toISOString();
}

export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
