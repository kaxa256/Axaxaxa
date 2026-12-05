import { activeTransactions } from './transactions.js';
import { activeGoals } from './savings.js';
import { sumByType, filterTransactionsByPeriod, getFinancialTotals } from './dashboard.js';

export function calculateAnalytics(store, range) {
  const all = activeTransactions(store);
  const current = filterTransactionsByPeriod(store, range);
  const start = new Date(`${range.start}T00:00:00`);
  const end = new Date(`${range.end}T00:00:00`);
  const span = Math.max(1, Math.round((end - start) / 86400000) + 1);
  const previousEnd = new Date(start); previousEnd.setDate(previousEnd.getDate() - 1);
  const previousStart = new Date(previousEnd); previousStart.setDate(previousStart.getDate() - (span - 1));
  const fmt = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const previous = all.filter((item) => item.date >= fmt(previousStart) && item.date <= fmt(previousEnd));
  const income = sumByType(current, 'income');
  const expense = sumByType(current, 'expense');
  const previousIncome = sumByType(previous, 'income');
  const previousExpense = sumByType(previous, 'expense');
  const expenses = current.filter((item) => item.type === 'expense');
  const topTransaction = [...expenses].sort((a, b) => b.amount - a.amount)[0] || null;
  const categoryTotals = new Map();
  expenses.forEach((item) => categoryTotals.set(item.category, (categoryTotals.get(item.category) || 0n) + BigInt(item.amount)));
  const topCategory = [...categoryTotals.entries()].sort((a, b) => a[1] === b[1] ? 0 : a[1] > b[1] ? -1 : 1)[0] || null;
  const savingsHistory = (store.savings_history || []).filter((item) => {
    const date = String(item.created_at || '').slice(0, 10);
    return date >= range.start && date <= range.end && !item.deleted_at;
  });
  const netAllocated = savingsHistory.reduce((sum, item) => sum + (item.type === 'deposit' ? BigInt(item.amount) : -BigInt(item.amount)), 0n);
  const totals = getFinancialTotals(store);
  const dailyAverage = Number(expense) / span;
  const averageTransaction = expenses.length ? Number(expense) / expenses.length : 0;
  const percentageChange = (currentValue, previousValue) => previousValue > 0n ? Number(currentValue - previousValue) / Number(previousValue) * 100 : null;
  return {
    income,
    expense,
    net: income - expense,
    savingsAllocated: netAllocated,
    savingsRatio: income > 0n ? Math.max(0, Number(netAllocated) / Number(income) * 100) : 0,
    dailyAverage,
    averageTransaction,
    topTransaction,
    topCategory,
    previousIncome,
    previousExpense,
    incomeChange: percentageChange(income, previousIncome),
    expenseChange: percentageChange(expense, previousExpense),
    availableBalance: totals.balance,
    savingsTotal: activeGoals(store).reduce((sum, goal) => sum + BigInt(goal.saved_amount || 0), 0n),
    periodDays: span,
    allTransactions: all
  };
}

export function buildBalanceSeries(store, range) {
  const start = new Date(`${range.start}T00:00:00`);
  const end = new Date(`${range.end}T00:00:00`);
  const transactions = activeTransactions(store);
  const history = store.savings_history || [];
  let running = 0n;
  transactions.filter((item) => item.date < range.start).forEach((item) => { running += item.type === 'income' ? BigInt(item.amount) : -BigInt(item.amount); });
  history.filter((item) => !item.deleted_at && String(item.created_at).slice(0, 10) < range.start).forEach((item) => { running += item.type === 'deposit' ? -BigInt(item.amount) : BigInt(item.amount); });
  const labels = [];
  const values = [];
  const dailyChanges = new Map();
  transactions.filter((item) => item.date >= range.start && item.date <= range.end).forEach((item) => {
    dailyChanges.set(item.date, (dailyChanges.get(item.date) || 0n) + (item.type === 'income' ? BigInt(item.amount) : -BigInt(item.amount)));
  });
  history.filter((item) => {
    if (item.deleted_at) return false;
    const date = String(item.created_at).slice(0, 10);
    return date >= range.start && date <= range.end;
  }).forEach((item) => {
    const date = String(item.created_at).slice(0, 10);
    dailyChanges.set(date, (dailyChanges.get(date) || 0n) + (item.type === 'deposit' ? -BigInt(item.amount) : BigInt(item.amount)));
  });
  const dayCount = Math.max(1, Math.round((end - start) / 86400000) + 1);
  const monthly = dayCount > 93;
  if (monthly) {
    const monthCount = Math.max(1, (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1);
    let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    for (let i = 0; i < monthCount; i += 1) {
      const monthKey = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      for (const [date, change] of dailyChanges) if (date.startsWith(monthKey)) running += change;
      labels.push(cursor.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }));
      values.push(Number(running));
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    const cursor = new Date(start);
    while (cursor <= end) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      running += dailyChanges.get(key) || 0n;
      labels.push(cursor.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
      values.push(Number(running));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return { labels, values };
}

export function buildSavingsSeries(store, range) {
  const all = [...(store.savings_history || [])].filter((item) => !item.deleted_at).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const starting = all.filter((item) => String(item.created_at).slice(0, 10) < range.start)
    .reduce((sum, item) => sum + (item.type === 'deposit' ? BigInt(item.amount) : -BigInt(item.amount)), 0n);
  const inRange = all.filter((item) => String(item.created_at).slice(0, 10) >= range.start && String(item.created_at).slice(0, 10) <= range.end);
  const buckets = new Map();
  inRange.forEach((item) => {
    const date = String(item.created_at).slice(0, 10);
    buckets.set(date, (buckets.get(date) || 0n) + (item.type === 'deposit' ? BigInt(item.amount) : -BigInt(item.amount)));
  });
  let running = starting;
  const labels = [];
  const values = [];
  const first = new Date(`${range.start}T00:00:00`);
  const last = new Date(`${range.end}T00:00:00`);
  const days = Math.max(1, Math.round((last - first) / 86400000) + 1);
  if (days > 93) {
    const cursor = new Date(first.getFullYear(), first.getMonth(), 1);
    while (cursor <= last) {
      const prefix = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      for (const [date, amount] of buckets) if (date.startsWith(prefix)) running += amount;
      labels.push(cursor.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }));
      values.push(Number(running));
      cursor.setMonth(cursor.getMonth() + 1);
    }
  } else {
    const cursor = new Date(first);
    while (cursor <= last) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      running += buckets.get(key) || 0n;
      labels.push(cursor.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
      values.push(Number(running));
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return { labels, values };
}
