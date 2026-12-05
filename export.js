import { activeTransactions } from './transactions.js';
import { CONFIG } from './config.js';
import { isValidISODate } from './storage.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dateTag() {
  return new Date().toISOString().slice(0, 10);
}

export function backupJson(store) {
  const payload = {
    app: CONFIG.APP_NAME,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    transactions: store.transactions || [],
    savings_goals: store.savings_goals || [],
    savings_history: store.savings_history || [],
    categories: store.categories || []
  };
  downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }), `personal-finance-backup-${dateTag()}.json`);
}

function isValidDateTime(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function validateCommon(row, label) {
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new Error(`${label}: format record tidak valid.`);
  if (!UUID_RE.test(String(row.id || ''))) throw new Error(`${label}: ID harus UUID yang valid.`);
  if (row.deleted_at !== undefined && row.deleted_at !== null && !isValidDateTime(row.deleted_at)) throw new Error(`${label}: waktu penghapusan tidak valid.`);
}

function validateBackup(data) {
  if (!data || typeof data !== 'object' || data.schemaVersion !== 1) throw new Error('Versi atau struktur backup tidak didukung.');
  for (const key of ['transactions', 'savings_goals', 'savings_history', 'categories']) {
    if (!Array.isArray(data[key])) throw new Error(`Bagian ${key} tidak ditemukan atau bukan daftar.`);
  }
  const transactions = data.transactions.map((row) => {
    validateCommon(row, 'Transaksi');
    if (typeof row.name !== 'string' || row.name.length < 2 || row.name.length > 80) throw new Error('Nama transaksi pada backup tidak valid.');
    if (!['income', 'expense'].includes(row.type)) throw new Error('Jenis transaksi pada backup tidak valid.');
    if (!Number.isSafeInteger(row.amount) || row.amount <= 0 || row.amount > CONFIG.MAX_AMOUNT) throw new Error('Nominal transaksi pada backup tidak valid.');
    if (typeof row.category !== 'string' || row.category.length > 32 || !isValidISODate(row.date)) throw new Error('Kategori atau tanggal transaksi pada backup tidak valid.');
    if (!isValidDateTime(row.created_at) || !isValidDateTime(row.updated_at)) throw new Error('Waktu transaksi pada backup tidak valid.');
    if (row.note !== undefined && (typeof row.note !== 'string' || row.note.length > 300)) throw new Error('Catatan transaksi pada backup tidak valid.');
    return { id: row.id, name: row.name, type: row.type, amount: row.amount, category: row.category, date: row.date, note: row.note || '', created_at: row.created_at, updated_at: row.updated_at, deleted_at: row.deleted_at || null };
  });
  const goals = data.savings_goals.map((row) => {
    validateCommon(row, 'Target tabungan');
    if (typeof row.name !== 'string' || row.name.length < 2 || row.name.length > 70) throw new Error('Nama target pada backup tidak valid.');
    if (!Number.isSafeInteger(row.target_amount) || row.target_amount <= 0 || !Number.isSafeInteger(row.saved_amount) || row.saved_amount < 0 || row.saved_amount > row.target_amount) throw new Error('Nominal target tabungan pada backup tidak valid.');
    if (!isValidDateTime(row.created_at) || !isValidDateTime(row.updated_at)) throw new Error('Waktu target pada backup tidak valid.');
    if (row.deadline && !isValidISODate(row.deadline)) throw new Error('Deadline pada backup tidak valid.');
    return { id: row.id, name: row.name, target_amount: row.target_amount, saved_amount: row.saved_amount, deadline: row.deadline || null, created_at: row.created_at, updated_at: row.updated_at, deleted_at: row.deleted_at || null };
  });
  const goalIds = new Set(goals.map((item) => item.id));
  const history = data.savings_history.map((row) => {
    validateCommon(row, 'Riwayat tabungan');
    if (!UUID_RE.test(String(row.goal_id || '')) || !goalIds.has(row.goal_id)) throw new Error('Riwayat merujuk target tabungan yang tidak ada di dalam backup.');
    if (!Number.isSafeInteger(row.amount) || row.amount <= 0 || !['deposit', 'withdrawal'].includes(row.type)) throw new Error('Nominal atau jenis riwayat tabungan tidak valid.');
    if (!isValidDateTime(row.created_at) || (row.note !== undefined && (typeof row.note !== 'string' || row.note.length > 200))) throw new Error('Catatan atau waktu riwayat tabungan tidak valid.');
    return { id: row.id, goal_id: row.goal_id, amount: row.amount, type: row.type, note: row.note || '', created_at: row.created_at, deleted_at: row.deleted_at || null };
  });
  const categories = data.categories.map((row) => {
    validateCommon(row, 'Kategori');
    if (typeof row.name !== 'string' || row.name.length < 2 || row.name.length > 32 || !['income', 'expense'].includes(row.type)) throw new Error('Kategori pada backup tidak valid.');
    if (!isValidDateTime(row.created_at) || !isValidDateTime(row.updated_at)) throw new Error('Waktu kategori pada backup tidak valid.');
    return { id: row.id, name: row.name, type: row.type, created_at: row.created_at, updated_at: row.updated_at, deleted_at: row.deleted_at || null };
  });
  return { transactions, savings_goals: goals, savings_history: history, categories };
}

export async function restoreJsonFile(file, store, userId) {
  if (!file || file.size > 10 * 1024 * 1024) throw new Error('File tidak ditemukan atau lebih besar dari 10 MB.');
  let parsed;
  try { parsed = JSON.parse(await file.text()); } catch { throw new Error('File bukan JSON yang valid.'); }
  const incoming = validateBackup(parsed);
  const next = { ...store };
  const owner = userId === 'guest' ? null : userId;
  for (const key of ['transactions', 'savings_goals', 'savings_history', 'categories']) {
    const localById = new Map((store[key] || []).map((row) => [row.id, row]));
    for (const row of incoming[key]) {
      const record = { ...row, user_id: owner };
      const existing = localById.get(record.id);
      if (!existing) localById.set(record.id, record);
      else {
        const incomingStamp = Date.parse(record.updated_at || record.created_at);
        const currentStamp = Date.parse(existing.updated_at || existing.created_at);
        if (Number.isFinite(incomingStamp) && incomingStamp > currentStamp) localById.set(record.id, record);
      }
    }
    next[key] = [...localById.values()];
  }
  // Riwayat hanya dapat menunjuk goal yang sudah ada di cache hasil merge.
  const allGoalIds = new Set(next.savings_goals.map((goal) => goal.id));
  if (next.savings_history.some((entry) => !allGoalIds.has(entry.goal_id))) throw new Error('Backup tidak konsisten: ditemukan riwayat tanpa target. Data lama tidak diubah.');
  return next;
}

function csvCell(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportCsv(store) {
  const rows = activeTransactions(store);
  const header = ['Tanggal', 'Nama', 'Jenis', 'Kategori', 'Nominal_Rp', 'Catatan'];
  const lines = [header, ...rows.map((item) => [item.date, item.name, item.type === 'income' ? 'Pemasukan' : 'Pengeluaran', item.category, item.amount, item.note || ''])];
  const csv = '\uFEFF' + lines.map((row) => row.map(csvCell).join(';')).join('\r\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `personal-finance-transaksi-${dateTag()}.csv`);
}

function loadScript(src, globalName) {
  if (window[globalName]) return Promise.resolve(window[globalName]);
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => window[globalName] ? resolve(window[globalName]) : reject(new Error('Library ekspor tidak tersedia.'));
    script.onerror = () => reject(new Error('Library ekspor gagal dimuat. Periksa koneksi internet.'));
    document.head.append(script);
  });
}

export async function exportExcel(store) {
  const XLSX = await loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', 'XLSX');
  const transactions = activeTransactions(store).map((item) => ({
    Tanggal: item.date, Nama: item.name, Jenis: item.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
    Kategori: item.category, Nominal_Rp: item.amount, Catatan: item.note || ''
  }));
  const goals = (store.savings_goals || []).filter((goal) => !goal.deleted_at).map((goal) => ({ Nama: goal.name, Target_Rp: goal.target_amount, Terkumpul_Rp: goal.saved_amount, Sisa_Rp: Math.max(0, goal.target_amount - goal.saved_amount), Deadline: goal.deadline || '' }));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(transactions), 'Transaksi');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(goals), 'Target Tabungan');
  XLSX.writeFile(workbook, `personal-finance-${dateTag()}.xlsx`);
}

export async function exportPdf(store) {
  const jspdf = await loadScript('https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js', 'jspdf');
  const { jsPDF } = jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const rows = activeTransactions(store).sort((a, b) => b.date.localeCompare(a.date));
  const fmt = (value) => new Intl.NumberFormat('id-ID').format(value);
  let y = 18;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.text('PERSONAL FINANCE', 14, y);
  y += 7; doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(`Laporan transaksi • ${dateTag()}`, 14, y);
  y += 10; doc.setFont('helvetica', 'bold'); doc.text('Tanggal', 14, y); doc.text('Deskripsi', 42, y); doc.text('Jenis', 119, y); doc.text('Nominal (Rp)', 196, y, { align: 'right' });
  y += 3; doc.setDrawColor(210); doc.line(14, y, 196, y); y += 6; doc.setFont('helvetica', 'normal');
  for (const item of rows) {
    const description = doc.splitTextToSize(`${item.name} • ${item.category}${item.note ? ` — ${item.note}` : ''}`, 72);
    const rowHeight = Math.max(6, description.length * 4.2);
    if (y + rowHeight > 282) { doc.addPage(); y = 18; }
    doc.text(item.date, 14, y);
    doc.text(description, 42, y);
    doc.text(item.type === 'income' ? 'Masuk' : 'Keluar', 119, y);
    doc.text(fmt(item.amount), 196, y, { align: 'right' });
    y += rowHeight + 2;
  }
  if (!rows.length) doc.text('Belum ada transaksi.', 14, y);
  doc.save(`personal-finance-${dateTag()}.pdf`);
}
