-- Phase 2C schema: Debt & Receivables (FR-12) and Wishlist (FR-13).

-- Debts and Receivables

create table if not exists public.debts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('debt', 'receivable')),
  person_name text not null check (char_length(trim(person_name)) between 1 and 100),
  title text not null check (char_length(trim(title)) between 1 and 120),
  total_amount numeric(15, 2) not null check (total_amount > 0),
  transaction_date date not null default current_date,
  due_date date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_debts_user_due
  on public.debts (user_id, due_date, created_at desc);

drop trigger if exists trg_debts_updated_at on public.debts;
create trigger trg_debts_updated_at
before update on public.debts
for each row execute function public.set_updated_at();

create table if not exists public.debt_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  debt_id uuid not null references public.debts (id) on delete cascade,
  amount numeric(15, 2) not null check (amount > 0),
  payment_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_debt_payments_debt_date
  on public.debt_payments (user_id, debt_id, payment_date desc, created_at desc);

create or replace function public.validate_debt_payment_integrity()
returns trigger
language plpgsql
as $$
declare
  v_owner uuid;
begin
  select user_id into v_owner
  from public.debts
  where id = new.debt_id;

  if v_owner is null or v_owner <> new.user_id then
    raise exception 'Catatan utang atau piutang tidak valid atau bukan milik pengguna.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_debt_payment_integrity on public.debt_payments;
create trigger trg_validate_debt_payment_integrity
before insert or update on public.debt_payments
for each row execute function public.validate_debt_payment_integrity();

-- View: single source of truth for debt/receivable payment status (security_invoker)

create or replace view public.debt_progress
with (security_invoker = true)
as
select
  d.id,
  d.user_id,
  d.type,
  d.person_name,
  d.title,
  d.total_amount,
  d.transaction_date,
  d.due_date,
  d.note,
  d.created_at,
  d.updated_at,
  coalesce(p.paid_amount, 0)::numeric(15, 2) as paid_amount,
  greatest(0, d.total_amount - coalesce(p.paid_amount, 0))::numeric(15, 2) as remaining_amount,
  coalesce(p.payment_count, 0)::int as payment_count,
  case
    when coalesce(p.paid_amount, 0) >= d.total_amount then 'paid'
    when coalesce(p.paid_amount, 0) > 0 then 'partial'
    else 'unpaid'
  end as status
from public.debts d
left join (
  select
    debt_id,
    sum(amount) as paid_amount,
    count(*) as payment_count
  from public.debt_payments
  group by debt_id
) p on p.debt_id = d.id;

-- Wishlists

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  estimated_price numeric(15, 2) not null check (estimated_price > 0),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  product_url text,
  target_date date,
  savings_goal_id uuid references public.savings_goals (id) on delete set null,
  is_purchased boolean not null default false,
  purchased_at date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wishlists_user_status
  on public.wishlists (user_id, is_purchased, priority, created_at desc);

drop trigger if exists trg_wishlists_updated_at on public.wishlists;
create trigger trg_wishlists_updated_at
before update on public.wishlists
for each row execute function public.set_updated_at();

create or replace function public.validate_wishlist_integrity()
returns trigger
language plpgsql
as $$
declare
  v_owner uuid;
begin
  if new.savings_goal_id is not null then
    select user_id into v_owner
    from public.savings_goals
    where id = new.savings_goal_id;

    if v_owner is null or v_owner <> new.user_id then
      raise exception 'Target tabungan yang dihubungkan tidak valid atau bukan milik pengguna.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_wishlist_integrity on public.wishlists;
create trigger trg_validate_wishlist_integrity
before insert or update on public.wishlists
for each row execute function public.validate_wishlist_integrity();

-- Row Level Security policies

alter table public.debts enable row level security;
alter table public.debt_payments enable row level security;
alter table public.wishlists enable row level security;

drop policy if exists "debts_select_own" on public.debts;
create policy "debts_select_own" on public.debts
  for select using (auth.uid() = user_id);
drop policy if exists "debts_insert_own" on public.debts;
create policy "debts_insert_own" on public.debts
  for insert with check (auth.uid() = user_id);
drop policy if exists "debts_update_own" on public.debts;
create policy "debts_update_own" on public.debts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "debts_delete_own" on public.debts;
create policy "debts_delete_own" on public.debts
  for delete using (auth.uid() = user_id);

drop policy if exists "debt_payments_select_own" on public.debt_payments;
create policy "debt_payments_select_own" on public.debt_payments
  for select using (auth.uid() = user_id);
drop policy if exists "debt_payments_insert_own" on public.debt_payments;
create policy "debt_payments_insert_own" on public.debt_payments
  for insert with check (auth.uid() = user_id);
drop policy if exists "debt_payments_update_own" on public.debt_payments;
create policy "debt_payments_update_own" on public.debt_payments
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "debt_payments_delete_own" on public.debt_payments;
create policy "debt_payments_delete_own" on public.debt_payments
  for delete using (auth.uid() = user_id);

drop policy if exists "wishlists_select_own" on public.wishlists;
create policy "wishlists_select_own" on public.wishlists
  for select using (auth.uid() = user_id);
drop policy if exists "wishlists_insert_own" on public.wishlists;
create policy "wishlists_insert_own" on public.wishlists
  for insert with check (auth.uid() = user_id);
drop policy if exists "wishlists_update_own" on public.wishlists;
create policy "wishlists_update_own" on public.wishlists
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "wishlists_delete_own" on public.wishlists;
create policy "wishlists_delete_own" on public.wishlists
  for delete using (auth.uid() = user_id);
