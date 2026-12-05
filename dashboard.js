import { activeTransactions } from './transactions.js';
import { activeGoals } from './savings.js';

export function sumByType(transactions, type) {
  return transactions.filter((item) => item.type === type).reduce((total, item) => total + BigInt(item.amount || 0), 0n);
}

export function getFinancialTotals(store) {
  const transactions = activeTransactions(store);
  const income = sumByType(transactions, 'income');
  const expense = sumByType(transactions, 'expense');
  const savings = activeGoals(store).reduce((total, goal) => total + BigInt(goal.saved_amount || 0), 0n);
  return { income, expense, savings, balance: income - expense - savings, netWorth: income - expense };
}

export function getPeriodRange(period, startValue, endValue, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const end = new Date(start);
  if (period === 'today') return { start: toDate(start), end: toDate(end) };
  if (period === 'week') {
    const day = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - day);
    end.setTime(start.getTime()); end.setDate(end.getDate() + 6);
  } else if (period === 'month') {
    start.setDate(1); end.setMonth(end.getMonth() + 1, 0);
  } else if (period === 'year') {
    start.setMonth(0, 1); end.setMonth(11, 31);
  } else if (period === 'custom') {
    return { start: startValue || toDate(start), end: endValue || toDate(end) };
  }
  return { start: toDate(start), end: toDate(end) };
}

function toDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function filterTransactionsByPeriod(store, range) {
  return activeTransactions(store).filter((item) => item.date >= range.start && item.date <= range.end);
}

export function buildCashflowSeries(transactions, range) {
  const first = new Date(`${range.start}T00:00:00`);
  const last = new Date(`${range.end}T00:00:00`);
  const days = Math.max(1, Math.round((last - first) / 86400000) + 1);
  const monthly = days > 93;
  const buckets = new Map();
  transactions.forEach((item) => {
    const key = monthly ? item.date.slice(0, 7) : item.date;
    if (!buckets.has(key)) buckets.set(key, { income: 0n, expense: 0n });
    buckets.get(key)[item.type] += BigInt(item.amount || 0);
  });
  const labels = [];
  const income = [];
  const expense = [];
  if (monthly) {
    const cursor = new Date(first.getFullYear(), first.getMonth(), 1);
    while (cursor <= last) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      labels.push(cursor.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }));
      income.push(Number(buckets.get(key)?.income || 0n));
      expense.push(Number(buckets.get(key)?.expense || 0n));
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    const cursor = new Date(first);
    while (cursor <= last) {
      const key = toDate(cursor);
      labels.push(cursor.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
      income.push(Number(buckets.get(key)?.income || 0n));
      expense.push(Number(buckets.get(key)?.expense || 0n));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return { labels, income, expense };
}

export function buildExpenseCategories(transactions) {
  const totals = new Map();
  transactions.filter((item) => item.type === 'expense').forEach((item) => {
    totals.set(item.category, (totals.get(item.category) || 0n) + BigInt(item.amount || 0));
  });
  return [...totals.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => a.value === b.value ? 0 : a.value > b.value ? -1 : 1);
}
