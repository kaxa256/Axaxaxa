-- PERSONAL FINANCE — Supabase PostgreSQL schema
-- Jalankan seluruh file ini melalui Supabase Dashboard > SQL Editor.
-- Gunakan anon/publishable key di frontend. JANGAN pernah memasukkan service_role key ke website.

create extension if not exists pgcrypto;

-- 1. TRANSAKSI
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name varchar(80) not null check (char_length(trim(name)) between 2 and 80),
  type text not null check (type in ('income', 'expense')),
  amount bigint not null check (amount > 0 and amount <= 9007199254740991),
  category varchar(32) not null check (char_length(trim(category)) between 1 and 32),
  date date not null,
  note varchar(300) not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

-- 2. TARGET TABUNGAN. saved_amount adalah alokasi dari saldo, bukan pemasukan baru.
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name varchar(70) not null check (char_length(trim(name)) between 2 and 70),
  target_amount bigint not null check (target_amount > 0 and target_amount <= 9007199254740991),
  saved_amount bigint not null default 0 check (saved_amount >= 0 and saved_amount <= target_amount and saved_amount <= 9007199254740991),
  deadline date null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

-- 3. RIWAYAT PERUBAHAN DANA. amount selalu positif; type menentukan arah perubahan.
create table if not exists public.savings_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  amount bigint not null check (amount > 0 and amount <= 9007199254740991),
  type text not null check (type in ('deposit', 'withdrawal')),
  note varchar(200) not null default '',
  created_at timestamptz not null default now(),
  deleted_at timestamptz null
);

-- 4. KATEGORI TAMBAHAN. Kategori bawaan berada di kode aplikasi.
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name varchar(32) not null check (char_length(trim(name)) between 2 and 32),
  type text not null check (type in ('income', 'expense')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

-- Index untuk filter berdasarkan pemilik, tanggal, dan kategori.
create index if not exists transactions_user_date_idx on public.transactions(user_id, date desc);
create index if not exists transactions_user_type_date_idx on public.transactions(user_id, type, date desc);
create index if not exists transactions_user_category_idx on public.transactions(user_id, category);
create index if not exists savings_goals_user_updated_idx on public.savings_goals(user_id, updated_at desc);
create index if not exists savings_history_user_created_idx on public.savings_history(user_id, created_at desc);
create index if not exists savings_history_goal_created_idx on public.savings_history(goal_id, created_at desc);
create index if not exists categories_user_type_idx on public.categories(user_id, type) where deleted_at is null;
create unique index if not exists categories_user_type_name_unique
  on public.categories(user_id, type, lower(name)) where deleted_at is null;

-- Trigger updated_at untuk record yang dapat diedit.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    new.updated_at = date_trunc('milliseconds', clock_timestamp());
  else
    new.updated_at = greatest(
      date_trunc('milliseconds', clock_timestamp()),
      date_trunc('milliseconds', old.updated_at) + interval '1 millisecond'
    );
  end if;
  return new;
end;
$$;

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at before insert or update on public.transactions
for each row execute function public.set_updated_at();

drop trigger if exists savings_goals_set_updated_at on public.savings_goals;
create trigger savings_goals_set_updated_at before insert or update on public.savings_goals
for each row execute function public.set_updated_at();

drop trigger if exists categories_set_updated_at on public.categories;
create trigger categories_set_updated_at before insert or update on public.categories
for each row execute function public.set_updated_at();

-- Row Level Security wajib aktif pada semua tabel.
alter table public.transactions enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_history enable row level security;
alter table public.categories enable row level security;

-- Policies dibuat ulang agar skrip dapat dijalankan kembali tanpa duplikasi nama.
drop policy if exists transactions_select_own on public.transactions;
drop policy if exists transactions_insert_own on public.transactions;
drop policy if exists transactions_update_own on public.transactions;
drop policy if exists transactions_delete_own on public.transactions;
create policy transactions_select_own on public.transactions for select to authenticated using (auth.uid() = user_id);
create policy transactions_insert_own on public.transactions for insert to authenticated with check (auth.uid() = user_id);
create policy transactions_update_own on public.transactions for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy transactions_delete_own on public.transactions for delete to authenticated using (auth.uid() = user_id);

drop policy if exists savings_goals_select_own on public.savings_goals;
drop policy if exists savings_goals_insert_own on public.savings_goals;
drop policy if exists savings_goals_update_own on public.savings_goals;
drop policy if exists savings_goals_delete_own on public.savings_goals;
create policy savings_goals_select_own on public.savings_goals for select to authenticated using (auth.uid() = user_id);
create policy savings_goals_insert_own on public.savings_goals for insert to authenticated with check (auth.uid() = user_id);
create policy savings_goals_update_own on public.savings_goals for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy savings_goals_delete_own on public.savings_goals for delete to authenticated using (auth.uid() = user_id);

drop policy if exists savings_history_select_own on public.savings_history;
drop policy if exists savings_history_insert_own on public.savings_history;
drop policy if exists savings_history_update_own on public.savings_history;
drop policy if exists savings_history_delete_own on public.savings_history;
create policy savings_history_select_own on public.savings_history for select to authenticated
  using (auth.uid() = user_id and exists (
    select 1 from public.savings_goals g where g.id = goal_id and g.user_id = auth.uid()
  ));
create policy savings_history_insert_own on public.savings_history for insert to authenticated
  with check (auth.uid() = user_id and exists (
    select 1 from public.savings_goals g where g.id = goal_id and g.user_id = auth.uid()
  ));
create policy savings_history_update_own on public.savings_history for update to authenticated
  using (auth.uid() = user_id and exists (
    select 1 from public.savings_goals g where g.id = goal_id and g.user_id = auth.uid()
  ))
  with check (auth.uid() = user_id and exists (
    select 1 from public.savings_goals g where g.id = goal_id and g.user_id = auth.uid()
  ));
create policy savings_history_delete_own on public.savings_history for delete to authenticated
  using (auth.uid() = user_id and exists (
    select 1 from public.savings_goals g where g.id = goal_id and g.user_id = auth.uid()
  ));

drop policy if exists categories_select_own on public.categories;
drop policy if exists categories_insert_own on public.categories;
drop policy if exists categories_update_own on public.categories;
drop policy if exists categories_delete_own on public.categories;
create policy categories_select_own on public.categories for select to authenticated using (auth.uid() = user_id);
create policy categories_insert_own on public.categories for insert to authenticated with check (auth.uid() = user_id);
create policy categories_update_own on public.categories for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy categories_delete_own on public.categories for delete to authenticated using (auth.uid() = user_id);

-- Batasi privilege tabel untuk anon secara eksplisit. RLS tetap menjadi pembatas utama.
revoke all on public.transactions from anon;
revoke all on public.savings_goals from anon;
revoke all on public.savings_history from anon;
revoke all on public.categories from anon;

-- Hak akses REST diberikan kepada role authenticated; seluruh query tetap dibatasi policy RLS.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.savings_goals to authenticated;
grant select, insert, update, delete on public.savings_history to authenticated;
grant select, insert, update, delete on public.categories to authenticated;

-- Catatan:
-- * Baris transaksi/goal/kategori yang dihapus aplikasi memakai deleted_at (soft delete).
-- * Tabungan merupakan pemindahan alokasi dari saldo tersedia ke target. Deposit mengurangi
-- saldo tersedia; withdrawal atau penghapusan target mengembalikan alokasi ke saldo tersedia.
-- * Kebijakan di atas membatasi akses per user. Jangan menonaktifkan RLS untuk memudahkan debug.
