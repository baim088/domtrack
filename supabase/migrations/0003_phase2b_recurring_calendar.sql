-- Phase 2B schema: Recurring Transactions (FR-10) and Financial Calendar support (FR-11).

create table if not exists public.recurring_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  account_id uuid not null references public.accounts (id) on delete restrict,
  category_id uuid not null references public.categories (id) on delete restrict,
  type text not null check (type in ('income', 'expense')),
  title text not null check (char_length(trim(title)) between 1 and 120),
  amount numeric(15, 2) not null check (amount > 0),
  frequency text not null check (frequency in ('daily', 'weekly', 'monthly', 'yearly')),
  start_date date not null,
  end_date date,
  next_run_date date not null,
  last_run_date date,
  is_active boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recurring_end_after_start check (end_date is null or end_date >= start_date)
);

create index if not exists idx_recurring_user_active_next
  on public.recurring_transactions (user_id, is_active, next_run_date);

drop trigger if exists trg_recurring_transactions_updated_at on public.recurring_transactions;
create trigger trg_recurring_transactions_updated_at
before update on public.recurring_transactions
for each row execute function public.set_updated_at();

create or replace function public.validate_recurring_integrity()
returns trigger
language plpgsql
as $$
declare
  v_acc_owner uuid;
  v_cat_owner uuid;
  v_cat_type text;
begin
  select user_id into v_acc_owner
  from public.accounts
  where id = new.account_id;

  if v_acc_owner is null or v_acc_owner <> new.user_id then
    raise exception 'Akun sumber dana tidak valid atau bukan milik pengguna.';
  end if;

  select user_id, type into v_cat_owner, v_cat_type
  from public.categories
  where id = new.category_id;

  if v_cat_owner is null or v_cat_owner <> new.user_id then
    raise exception 'Kategori tidak valid atau bukan milik pengguna.';
  end if;

  if v_cat_type <> new.type then
    raise exception 'Jenis kategori harus sama dengan jenis transaksi berulang.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_recurring_integrity on public.recurring_transactions;
create trigger trg_validate_recurring_integrity
before insert or update on public.recurring_transactions
for each row execute function public.validate_recurring_integrity();

-- Link generated transactions and prevent duplicate execution for the same occurrence date

alter table public.transactions
  add column if not exists recurring_id uuid references public.recurring_transactions (id) on delete set null;

alter table public.transactions
  add column if not exists recurring_occurrence_date date;

create index if not exists idx_transactions_recurring_id
  on public.transactions (user_id, recurring_id)
  where recurring_id is not null;

create unique index if not exists idx_transactions_recurring_occurrence_unique
  on public.transactions (recurring_id, recurring_occurrence_date)
  where recurring_id is not null and recurring_occurrence_date is not null;

-- Row Level Security policies

alter table public.recurring_transactions enable row level security;

drop policy if exists "recurring_select_own" on public.recurring_transactions;
create policy "recurring_select_own" on public.recurring_transactions
  for select using (auth.uid() = user_id);

drop policy if exists "recurring_insert_own" on public.recurring_transactions;
create policy "recurring_insert_own" on public.recurring_transactions
  for insert with check (auth.uid() = user_id);

drop policy if exists "recurring_update_own" on public.recurring_transactions;
create policy "recurring_update_own" on public.recurring_transactions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "recurring_delete_own" on public.recurring_transactions;
create policy "recurring_delete_own" on public.recurring_transactions
  for delete using (auth.uid() = user_id);
