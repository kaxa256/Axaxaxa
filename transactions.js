import { createId, isValidAmount, nextTimestamp, isValidISODate } from './storage.js';

export function activeTransactions(store) {
  return (store.transactions || []).filter((item) => !item.deleted_at);
}

export function saveTransaction(store, input, userId, id = null) {
  const name = String(input.name || '').trim();
  const note = String(input.note || '').trim();
  const amount = Number(input.amount);
  const type = input.type;
  const date = String(input.date || '');
  const category = String(input.category || '').trim();
  if (name.length < 2 || name.length > 80) throw new Error('Nama transaksi harus 2–80 karakter.');
  if (!['income', 'expense'].includes(type)) throw new Error('Jenis transaksi tidak valid.');
  if (!isValidAmount(amount)) throw new Error('Nominal harus bilangan bulat positif dan tidak melebihi batas aman.');
  if (!isValidISODate(date)) throw new Error('Tanggal transaksi tidak valid.');
  if (!category || category.length > 32) throw new Error('Pilih kategori transaksi.');
  if (note.length > 300) throw new Error('Catatan maksimal 300 karakter.');

  const existingRecord = id ? store.transactions.find((item) => item.id === id && !item.deleted_at) : null;
  const now = nextTimestamp(existingRecord?.updated_at);
  const record = id ? store.transactions.find((item) => item.id === id && !item.deleted_at) : null;
  if (id && !record) throw new Error('Transaksi tidak ditemukan.');
  const data = {
    ...(record || {}),
    id: record?.id || createId(),
    user_id: userId === 'guest' ? null : userId,
    name, type, amount, category, date, note,
    created_at: record?.created_at || now,
    updated_at: now,
    deleted_at: null
  };
  if (record) Object.assign(record, data);
  else store.transactions.push(data);
  return data;
}

export function deleteTransaction(store, id) {
  const record = store.transactions.find((item) => item.id === id && !item.deleted_at);
  if (!record) throw new Error('Transaksi tidak ditemukan.');
  record.deleted_at = nextTimestamp(record.updated_at);
  record.updated_at = record.deleted_at;
  return record;
}

export function findTransaction(store, id) {
  return store.transactions.find((item) => item.id === id && !item.deleted_at) || null;
}
