import { supabase, isSupabaseConfigured } from './supabase.js';

function currentRedirectUrl() {
  return `${window.location.origin}${window.location.pathname}`;
}

function unavailableMessage() {
  return isSupabaseConfigured
    ? 'Library Supabase tidak dapat dimuat. Periksa koneksi internet/CDN lalu muat ulang halaman.'
    : 'Fitur akun cloud belum tersedia. Lengkapi konfigurasi Supabase terlebih dahulu.';
}

export async function getInitialSession() {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user ?? null;
}

export function listenAuthChanges(callback) {
  if (!supabase) return { data: { subscription: { unsubscribe() {} } } };
  return supabase.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null, _event));
}

export async function signIn(email, password) {
  if (!supabase) throw new Error(unavailableMessage());
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signUp(email, password) {
  if (!supabase) throw new Error(unavailableMessage());
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: currentRedirectUrl() }
  });
  if (error) throw error;
  return data;
}

export async function requestPasswordReset(email) {
  if (!supabase) throw new Error(unavailableMessage());
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: currentRedirectUrl() });
  if (error) throw error;
}

export async function updatePassword(password) {
  if (!supabase) throw new Error(unavailableMessage());
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
  return data.user;
}

export async function signOut() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export function authAvailable() {
  return isSupabaseConfigured;
}
