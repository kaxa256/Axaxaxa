import { createId, isValidAmount, nextTimestamp, isValidISODate } from './storage.js';

export function activeGoals(store) {
  return (store.savings_goals || []).filter((item) => !item.deleted_at);
}

export function saveGoal(store, input, userId, id = null) {
  const name = String(input.name || '').trim();
  const target = Number(input.target_amount);
  const deadline = input.deadline ? String(input.deadline) : null;
  if (name.length < 2 || name.length > 70) throw new Error('Nama target harus 2–70 karakter.');
  if (!isValidAmount(target)) throw new Error('Target harus nominal bulat positif.');
  if (deadline && !isValidISODate(deadline)) throw new Error('Deadline tidak valid.');
  const existing = id ? store.savings_goals.find((item) => item.id === id && !item.deleted_at) : null;
  const now = nextTimestamp(existing?.updated_at);
  if (id && !existing) throw new Error('Target tabungan tidak ditemukan.');
  if (existing && target < Number(existing.saved_amount)) throw new Error('Target tidak boleh lebih kecil dari dana yang sudah terkumpul.');
  const record = {
    ...(existing || {}),
    id: existing?.id || createId(),
    user_id: userId === 'guest' ? null : userId,
    name,
    target_amount: target,
    saved_amount: Number(existing?.saved_amount || 0),
    deadline,
    created_at: existing?.created_at || now,
    updated_at: now,
    deleted_at: null
  };
  if (existing) Object.assign(existing, record);
  else store.savings_goals.push(record);
  return record;
}

export function deleteGoal(store, id, userId = 'guest') {
  const goal = store.savings_goals.find((item) => item.id === id && !item.deleted_at);
  if (!goal) throw new Error('Target tabungan tidak ditemukan.');
  const now = nextTimestamp(goal.updated_at);
  const remaining = Number(goal.saved_amount) || 0;
  if (remaining > 0) {
    store.savings_history.push({
      id: createId(), user_id: userId === 'guest' ? null : userId, goal_id: goal.id,
      amount: remaining, type: 'withdrawal', note: 'Target dihapus; alokasi dikembalikan ke saldo tersedia', created_at: now
    });
    goal.saved_amount = 0;
  }
  goal.deleted_at = now;
  goal.updated_at = now;
}

export function adjustGoal(store, goalId, amountInput, type, note, userId) {
  const goal = store.savings_goals.find((item) => item.id === goalId && !item.deleted_at);
  if (!goal) throw new Error('Target tabungan tidak ditemukan.');
  const amount = Number(amountInput);
  if (!isValidAmount(amount)) throw new Error('Nominal harus bilangan bulat positif.');
  if (!['deposit', 'withdrawal'].includes(type)) throw new Error('Jenis perubahan dana tidak valid.');
  const current = Number(goal.saved_amount) || 0;
  const next = type === 'deposit' ? current + amount : current - amount;
  if (type === 'deposit' && next > Number(goal.target_amount)) throw new Error('Setoran melebihi sisa target. Naikkan target terlebih dahulu.');
  if (!Number.isSafeInteger(next) || next < 0) throw new Error('Dana tabungan tidak mencukupi atau nominal terlalu besar.');
  const cleanNote = String(note || '').trim();
  if (cleanNote.length > 200) throw new Error('Catatan maksimal 200 karakter.');
  const now = nextTimestamp(goal.updated_at);
  goal.saved_amount = next;
  goal.updated_at = now;
  const history = {
    id: createId(),
    user_id: userId === 'guest' ? null : userId,
    goal_id: goal.id,
    amount,
    type,
    note: cleanNote,
    created_at: now
  };
  store.savings_history.push(history);
  return { goal, history };
}

export function goalHistory(store, goalId) {
  return (store.savings_history || [])
    .filter((item) => item.goal_id === goalId && !item.deleted_at)
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}
