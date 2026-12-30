-- DomTrack Phase 1 Core Schema
-- PostgreSQL / Supabase Migration
-- Includes: profiles, accounts, categories, transactions, transfers,
--           account_balances view (security_invoker), integrity triggers,
--           auto-seeding on signup, strict RLS, and private receipts storage bucket.

create extension if not exists pgcrypto;

-- ============================================================
-- 1. TABLES
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  currency text not null default 'IDR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  type text not null check (type in ('cash', 'bank', 'e_wallet')),
  initial_balance numeric(15, 2) not null default 0,
  icon text not null default 'wallet',
  color text not null default '#3B82D6',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  type text not null check (type in ('income', 'expense')),
  icon text not null default 'tag',
  color text not null default '#E5534B',
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_user_name_type_unique unique (user_id, name, type)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete restrict,
  category_id uuid not null references public.categories (id) on delete restrict,
  type text not null check (type in ('income', 'expense')),
  amount numeric(15, 2) not null check (amount > 0),
  transaction_date date not null default current_date,
  title text not null check (char_length(trim(title)) between 1 and 120),
  note text,
  receipt_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  from_account_id uuid not null references public.accounts (id) on delete restrict,
  to_account_id uuid not null references public.accounts (id) on delete restrict,
  amount numeric(15, 2) not null check (amount > 0),
  transfer_date date not null default current_date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transfers_distinct_accounts check (from_account_id <> to_account_id)
);

-- ============================================================
-- 2. INDEXES
-- ============================================================

create index if not exists idx_accounts_user_id on public.accounts (user_id);
create index if not exists idx_categories_user_type on public.categories (user_id, type);
create index if not exists idx_transactions_user_date on public.transactions (user_id, transaction_date desc, created_at desc);
create index if not exists idx_transactions_user_account on public.transactions (user_id, account_id);
create index if not exists idx_transactions_user_category on public.transactions (user_id, category_id);
create index if not exists idx_transfers_user_date on public.transfers (user_id, transfer_date desc, created_at desc);
create index if not exists idx_transfers_from_account on public.transfers (user_id, from_account_id);
create index if not exists idx_transfers_to_account on public.transfers (user_id, to_account_id);

-- ============================================================
-- 3. FUNCTIONS & TRIGGERS
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_accounts_updated_at on public.accounts;
create trigger trg_accounts_updated_at
before update on public.accounts
for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
before update on public.categories
for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
before update on public.transactions
for each row execute function public.set_updated_at();

drop trigger if exists trg_transfers_updated_at on public.transfers;
create trigger trg_transfers_updated_at
before update on public.transfers
for each row execute function public.set_updated_at();

-- Enforce ownership & category-type match for transactions
create or replace function public.validate_transaction_integrity()
returns trigger
language plpgsql
as $$
declare
  v_account_owner uuid;
  v_category_owner uuid;
  v_category_type text;
begin
  select user_id into v_account_owner
  from public.accounts
  where id = new.account_id;

  if v_account_owner is null or v_account_owner <> new.user_id then
    raise exception 'Akun sumber dana tidak valid atau bukan milik pengguna.';
  end if;

  select user_id, type into v_category_owner, v_category_type
  from public.categories
  where id = new.category_id;

  if v_category_owner is null or v_category_owner <> new.user_id then
    raise exception 'Kategori tidak valid atau bukan milik pengguna.';
  end if;

  if v_category_type <> new.type then
    raise exception 'Jenis kategori (%) tidak sesuai dengan jenis transaksi (%).', v_category_type, new.type;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_transaction_integrity on public.transactions;
create trigger trg_validate_transaction_integrity
before insert or update on public.transactions
for each row execute function public.validate_transaction_integrity();

-- Enforce ownership & distinct accounts for transfers
create or replace function public.validate_transfer_integrity()
returns trigger
language plpgsql
as $$
declare
  v_from_owner uuid;
  v_to_owner uuid;
begin
  if new.from_account_id = new.to_account_id then
    raise exception 'Akun asal dan akun tujuan tidak boleh sama.';
  end if;

  select user_id into v_from_owner from public.accounts where id = new.from_account_id;
  select user_id into v_to_owner from public.accounts where id = new.to_account_id;

  if v_from_owner is null or v_from_owner <> new.user_id then
    raise exception 'Akun asal tidak valid atau bukan milik pengguna.';
  end if;

  if v_to_owner is null or v_to_owner <> new.user_id then
    raise exception 'Akun tujuan tidak valid atau bukan milik pengguna.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_transfer_integrity on public.transfers;
create trigger trg_validate_transfer_integrity
before insert or update on public.transfers
for each row execute function public.validate_transfer_integrity();

-- Auto-create profile, default Cash account, and default categories on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.accounts (user_id, name, type, initial_balance, icon, color)
  values (new.id, 'Tunai', 'cash', 0, 'banknote', '#2E9E5B');

  insert into public.categories (user_id, name, type, icon, color) values
    (new.id, 'Gaji', 'income', 'briefcase', '#2E9E5B'),
    (new.id, 'Freelance', 'income', 'laptop', '#3B82D6'),
    (new.id, 'Bonus', 'income', 'gift', '#D4A017'),
    (new.id, 'Pemasukan Lainnya', 'income', 'plus-circle', '#4D7C5D'),
    (new.id, 'Makan & Minum', 'expense', 'utensils', '#E5534B'),
    (new.id, 'Transportasi', 'expense', 'car', '#3B82D6'),
    (new.id, 'Tagihan & Utilitas', 'expense', 'receipt', '#C97B2B'),
    (new.id, 'Belanja', 'expense', 'shopping-bag', '#B85C9E'),
    (new.id, 'Kesehatan', 'expense', 'heart-pulse', '#D9485F'),
    (new.id, 'Hiburan', 'expense', 'film', '#6D5BD0'),
    (new.id, 'Pengeluaran Lainnya', 'expense', 'tag', '#52525B')
  on conflict (user_id, name, type) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================
-- 4. BALANCE VIEW (Single Source of Truth, Security Invoker)
-- Saldo Akhir = Saldo Awal + Pemasukan - Pengeluaran + Transfer Masuk - Transfer Keluar
-- ============================================================

create or replace view public.account_balances
with (security_invoker = true)
as
select
  a.id,
  a.user_id,
  a.name,
  a.type,
  a.initial_balance,
  a.icon,
  a.color,
  a.is_archived,
  a.created_at,
  a.updated_at,
  coalesce(tx.total_income, 0)::numeric(15, 2) as total_income,
  coalesce(tx.total_expense, 0)::numeric(15, 2) as total_expense,
  coalesce(tr_in.total_in, 0)::numeric(15, 2) as total_transfer_in,
  coalesce(tr_out.total_out, 0)::numeric(15, 2) as total_transfer_out,
  (
    a.initial_balance
    + coalesce(tx.total_income, 0)
    - coalesce(tx.total_expense, 0)
    + coalesce(tr_in.total_in, 0)
    - coalesce(tr_out.total_out, 0)
  )::numeric(15, 2) as current_balance,
  (coalesce(tx.tx_count, 0) + coalesce(tr_in.in_count, 0) + coalesce(tr_out.out_count, 0))::int as activity_count
from public.accounts a
left join (
  select
    account_id,
    sum(case when type = 'income' then amount else 0 end) as total_income,
    sum(case when type = 'expense' then amount else 0 end) as total_expense,
    count(*) as tx_count
  from public.transactions
  group by account_id
) tx on tx.account_id = a.id
left join (
  select
    to_account_id as account_id,
    sum(amount) as total_in,
    count(*) as in_count
  from public.transfers
  group by to_account_id
) tr_in on tr_in.account_id = a.id
left join (
  select
    from_account_id as account_id,
    sum(amount) as total_out,
    count(*) as out_count
  from public.transfers
  group by from_account_id
) tr_out on tr_out.account_id = a.id;

-- ============================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.transfers enable row level security;

-- Profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Accounts
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select using (auth.uid() = user_id);
drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own" on public.accounts
  for insert with check (auth.uid() = user_id);
drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own" on public.accounts
  for delete using (auth.uid() = user_id);

-- Categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select using (auth.uid() = user_id);
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert with check (auth.uid() = user_id);
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete using (auth.uid() = user_id);

-- Transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select using (auth.uid() = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert with check (auth.uid() = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete using (auth.uid() = user_id);

-- Transfers
drop policy if exists "transfers_select_own" on public.transfers;
create policy "transfers_select_own" on public.transfers
  for select using (auth.uid() = user_id);
drop policy if exists "transfers_insert_own" on public.transfers;
create policy "transfers_insert_own" on public.transfers
  for insert with check (auth.uid() = user_id);
drop policy if exists "transfers_update_own" on public.transfers;
create policy "transfers_update_own" on public.transfers
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "transfers_delete_own" on public.transfers;
create policy "transfers_delete_own" on public.transfers
  for delete using (auth.uid() = user_id);

-- ============================================================
-- 6. SUPABASE STORAGE: PRIVATE RECEIPTS BUCKET
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "receipts_select_own" on storage.objects;
create policy "receipts_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_insert_own" on storage.objects;
create policy "receipts_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_update_own" on storage.objects;
create policy "receipts_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_delete_own" on storage.objects;
create policy "receipts_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
