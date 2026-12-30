-- Phase 2A schema: Budget Management (budgets) and Saving Goals (savings_goals, savings_contributions).

-- Budgets

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete restrict,
  period_month text not null check (period_month ~ '^\d{4}-\d{2}$'),
  amount numeric(15, 2) not null check (amount > 0),
  warning_threshold smallint not null default 80 check (warning_threshold between 50 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_user_category_month_unique unique (user_id, category_id, period_month)
);

create index if not exists idx_budgets_user_month on public.budgets (user_id, period_month);

drop trigger if exists trg_budgets_updated_at on public.budgets;
create trigger trg_budgets_updated_at
before update on public.budgets
for each row execute function public.set_updated_at();

create or replace function public.validate_budget_integrity()
returns trigger
language plpgsql
as $$
declare
  v_owner uuid;
  v_type text;
begin
  select user_id, type into v_owner, v_type
  from public.categories
  where id = new.category_id;

  if v_owner is null or v_owner <> new.user_id then
    raise exception 'Kategori anggaran tidak valid atau bukan milik pengguna.';
  end if;

  if v_type <> 'expense' then
    raise exception 'Anggaran hanya dapat dibuat untuk kategori pengeluaran.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_budget_integrity on public.budgets;
create trigger trg_validate_budget_integrity
before insert or update on public.budgets
for each row execute function public.validate_budget_integrity();

-- Saving goals and contributions

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  target_amount numeric(15, 2) not null check (target_amount > 0),
  target_date date,
  icon text not null default 'wallet',
  color text not null default '#8CD1B3',
  note text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_savings_goals_user_id on public.savings_goals (user_id);

drop trigger if exists trg_savings_goals_updated_at on public.savings_goals;
create trigger trg_savings_goals_updated_at
before update on public.savings_goals
for each row execute function public.set_updated_at();

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null references public.savings_goals (id) on delete cascade,
  type text not null check (type in ('deposit', 'withdraw')),
  amount numeric(15, 2) not null check (amount > 0),
  contribution_date date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_savings_contributions_goal_date
  on public.savings_contributions (user_id, goal_id, contribution_date desc, created_at desc);

create or replace function public.validate_savings_contribution_integrity()
returns trigger
language plpgsql
as $$
declare
  v_owner uuid;
begin
  select user_id into v_owner
  from public.savings_goals
  where id = new.goal_id;

  if v_owner is null or v_owner <> new.user_id then
    raise exception 'Target tabungan tidak valid atau bukan milik pengguna.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_savings_contribution_integrity on public.savings_contributions;
create trigger trg_validate_savings_contribution_integrity
before insert or update on public.savings_contributions
for each row execute function public.validate_savings_contribution_integrity();

-- View: single source of truth for saving goal progress (security_invoker)

create or replace view public.savings_goal_progress
with (security_invoker = true)
as
select
  g.id,
  g.user_id,
  g.name,
  g.target_amount,
  g.target_date,
  g.icon,
  g.color,
  g.note,
  g.is_archived,
  g.created_at,
  g.updated_at,
  coalesce(c.total_deposit, 0)::numeric(15, 2) as total_deposit,
  coalesce(c.total_withdraw, 0)::numeric(15, 2) as total_withdraw,
  greatest(0, coalesce(c.total_deposit, 0) - coalesce(c.total_withdraw, 0))::numeric(15, 2) as current_amount,
  greatest(
    0,
    g.target_amount - greatest(0, coalesce(c.total_deposit, 0) - coalesce(c.total_withdraw, 0))
  )::numeric(15, 2) as remaining_amount,
  coalesce(c.contribution_count, 0)::int as contribution_count
from public.savings_goals g
left join (
  select
    goal_id,
    sum(case when type = 'deposit' then amount else 0 end) as total_deposit,
    sum(case when type = 'withdraw' then amount else 0 end) as total_withdraw,
    count(*) as contribution_count
  from public.savings_contributions
  group by goal_id
) c on c.goal_id = g.id;

-- Row Level Security policies

alter table public.budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;

drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own" on public.budgets
  for select using (auth.uid() = user_id);
drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own" on public.budgets
  for insert with check (auth.uid() = user_id);
drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own" on public.budgets
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own" on public.budgets
  for delete using (auth.uid() = user_id);

drop policy if exists "savings_goals_select_own" on public.savings_goals;
create policy "savings_goals_select_own" on public.savings_goals
  for select using (auth.uid() = user_id);
drop policy if exists "savings_goals_insert_own" on public.savings_goals;
create policy "savings_goals_insert_own" on public.savings_goals
  for insert with check (auth.uid() = user_id);
drop policy if exists "savings_goals_update_own" on public.savings_goals;
create policy "savings_goals_update_own" on public.savings_goals
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "savings_goals_delete_own" on public.savings_goals;
create policy "savings_goals_delete_own" on public.savings_goals
  for delete using (auth.uid() = user_id);

drop policy if exists "savings_contributions_select_own" on public.savings_contributions;
create policy "savings_contributions_select_own" on public.savings_contributions
  for select using (auth.uid() = user_id);
drop policy if exists "savings_contributions_insert_own" on public.savings_contributions;
create policy "savings_contributions_insert_own" on public.savings_contributions
  for insert with check (auth.uid() = user_id);
drop policy if exists "savings_contributions_update_own" on public.savings_contributions;
create policy "savings_contributions_update_own" on public.savings_contributions
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "savings_contributions_delete_own" on public.savings_contributions;
create policy "savings_contributions_delete_own" on public.savings_contributions
  for delete using (auth.uid() = user_id);
