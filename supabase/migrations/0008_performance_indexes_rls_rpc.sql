-- ============================================================================
-- DomTrack Performance Migration 0008
-- 1. Composite indexes for common user + date/type/account/category filters
-- 2. RLS policy InitPlan optimization: (select auth.uid()) instead of auth.uid()
-- 3. SQL aggregation RPCs (security invoker, exact NUMERIC math, RLS-enforced)
-- ============================================================================

-- 1. Composite Indexes

create index if not exists idx_transactions_user_type_date
  on public.transactions (user_id, type, transaction_date desc);

create index if not exists idx_transactions_user_account_date
  on public.transactions (user_id, account_id, transaction_date desc, created_at desc);

create index if not exists idx_transactions_user_category_date
  on public.transactions (user_id, category_id, transaction_date desc);

create index if not exists idx_savings_goals_user_active_target
  on public.savings_goals (user_id, is_archived, target_date);

create index if not exists idx_wishlists_user_goal
  on public.wishlists (user_id, savings_goal_id)
  where savings_goal_id is not null;

-- 2. RLS Policy InitPlan Optimization (same security guarantees, evaluated once per query)

-- Profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using ((select auth.uid()) = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check ((select auth.uid()) = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Accounts
drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own" on public.accounts
  for select using ((select auth.uid()) = user_id);
drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own" on public.accounts
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own" on public.accounts
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own" on public.accounts
  for delete using ((select auth.uid()) = user_id);

-- Categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select using ((select auth.uid()) = user_id);
drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete using ((select auth.uid()) = user_id);

-- Transactions
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select using ((select auth.uid()) = user_id);
drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own" on public.transactions
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own" on public.transactions
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own" on public.transactions
  for delete using ((select auth.uid()) = user_id);

-- Transfers
drop policy if exists "transfers_select_own" on public.transfers;
create policy "transfers_select_own" on public.transfers
  for select using ((select auth.uid()) = user_id);
drop policy if exists "transfers_insert_own" on public.transfers;
create policy "transfers_insert_own" on public.transfers
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "transfers_update_own" on public.transfers;
create policy "transfers_update_own" on public.transfers
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "transfers_delete_own" on public.transfers;
create policy "transfers_delete_own" on public.transfers
  for delete using ((select auth.uid()) = user_id);

-- Budgets
drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own" on public.budgets
  for select using ((select auth.uid()) = user_id);
drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own" on public.budgets
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own" on public.budgets
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own" on public.budgets
  for delete using ((select auth.uid()) = user_id);

-- Savings goals & contributions
drop policy if exists "savings_goals_select_own" on public.savings_goals;
create policy "savings_goals_select_own" on public.savings_goals
  for select using ((select auth.uid()) = user_id);
drop policy if exists "savings_goals_insert_own" on public.savings_goals;
create policy "savings_goals_insert_own" on public.savings_goals
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "savings_goals_update_own" on public.savings_goals;
create policy "savings_goals_update_own" on public.savings_goals
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "savings_goals_delete_own" on public.savings_goals;
create policy "savings_goals_delete_own" on public.savings_goals
  for delete using ((select auth.uid()) = user_id);

drop policy if exists "savings_contributions_select_own" on public.savings_contributions;
create policy "savings_contributions_select_own" on public.savings_contributions
  for select using ((select auth.uid()) = user_id);
drop policy if exists "savings_contributions_insert_own" on public.savings_contributions;
create policy "savings_contributions_insert_own" on public.savings_contributions
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "savings_contributions_update_own" on public.savings_contributions;
create policy "savings_contributions_update_own" on public.savings_contributions
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "savings_contributions_delete_own" on public.savings_contributions;
create policy "savings_contributions_delete_own" on public.savings_contributions
  for delete using ((select auth.uid()) = user_id);

-- Recurring transactions
drop policy if exists "recurring_select_own" on public.recurring_transactions;
create policy "recurring_select_own" on public.recurring_transactions
  for select using ((select auth.uid()) = user_id);
drop policy if exists "recurring_insert_own" on public.recurring_transactions;
create policy "recurring_insert_own" on public.recurring_transactions
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "recurring_update_own" on public.recurring_transactions;
create policy "recurring_update_own" on public.recurring_transactions
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "recurring_delete_own" on public.recurring_transactions;
create policy "recurring_delete_own" on public.recurring_transactions
  for delete using ((select auth.uid()) = user_id);

-- Debts & payments
drop policy if exists "debts_select_own" on public.debts;
create policy "debts_select_own" on public.debts
  for select using ((select auth.uid()) = user_id);
drop policy if exists "debts_insert_own" on public.debts;
create policy "debts_insert_own" on public.debts
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "debts_update_own" on public.debts;
create policy "debts_update_own" on public.debts
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "debts_delete_own" on public.debts;
create policy "debts_delete_own" on public.debts
  for delete using ((select auth.uid()) = user_id);

drop policy if exists "debt_payments_select_own" on public.debt_payments;
create policy "debt_payments_select_own" on public.debt_payments
  for select using ((select auth.uid()) = user_id);
drop policy if exists "debt_payments_insert_own" on public.debt_payments;
create policy "debt_payments_insert_own" on public.debt_payments
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "debt_payments_update_own" on public.debt_payments;
create policy "debt_payments_update_own" on public.debt_payments
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "debt_payments_delete_own" on public.debt_payments;
create policy "debt_payments_delete_own" on public.debt_payments
  for delete using ((select auth.uid()) = user_id);

-- Wishlists
drop policy if exists "wishlists_select_own" on public.wishlists;
create policy "wishlists_select_own" on public.wishlists
  for select using ((select auth.uid()) = user_id);
drop policy if exists "wishlists_insert_own" on public.wishlists;
create policy "wishlists_insert_own" on public.wishlists
  for insert with check ((select auth.uid()) = user_id);
drop policy if exists "wishlists_update_own" on public.wishlists;
create policy "wishlists_update_own" on public.wishlists
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "wishlists_delete_own" on public.wishlists;
create policy "wishlists_delete_own" on public.wishlists
  for delete using ((select auth.uid()) = user_id);

-- Notifications
drop policy if exists "Users can view own notifications" on public.notifications;
create policy "Users can view own notifications"
  on public.notifications for select
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own notifications" on public.notifications;
create policy "Users can insert own notifications"
  on public.notifications for insert
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own notifications" on public.notifications;
create policy "Users can update own notifications"
  on public.notifications for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete own notifications" on public.notifications;
create policy "Users can delete own notifications"
  on public.notifications for delete
  using ((select auth.uid()) = user_id);

-- User preferences
drop policy if exists "Users can view own preferences" on public.user_preferences;
create policy "Users can view own preferences"
  on public.user_preferences for select
  using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert own preferences" on public.user_preferences;
create policy "Users can insert own preferences"
  on public.user_preferences for insert
  with check ((select auth.uid()) = user_id);
drop policy if exists "Users can update own preferences" on public.user_preferences;
create policy "Users can update own preferences"
  on public.user_preferences for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- 3. SQL Aggregation RPCs (security invoker = strictly enforces RLS per user)

create or replace function public.get_dashboard_monthly_trend(
  p_start date,
  p_end date
)
returns table (
  ym text,
  total_income numeric(15, 2),
  total_expense numeric(15, 2),
  income_count int,
  expense_count int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    to_char(t.transaction_date, 'YYYY-MM') as ym,
    coalesce(sum(case when t.type = 'income' then t.amount else 0 end), 0)::numeric(15, 2) as total_income,
    coalesce(sum(case when t.type = 'expense' then t.amount else 0 end), 0)::numeric(15, 2) as total_expense,
    count(*) filter (where t.type = 'income')::int as income_count,
    count(*) filter (where t.type = 'expense')::int as expense_count
  from public.transactions t
  where t.user_id = (select auth.uid())
    and t.transaction_date >= p_start
    and t.transaction_date <= p_end
  group by 1
  order by 1;
$$;

create or replace function public.get_period_category_breakdown(
  p_start date,
  p_end date,
  p_type text
)
returns table (
  category_id uuid,
  category_name text,
  category_icon text,
  category_color text,
  total numeric(15, 2),
  tx_count int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    t.category_id,
    coalesce(c.name, 'Lainnya') as category_name,
    coalesce(c.icon, 'tag') as category_icon,
    coalesce(c.color, '#D4CFC4') as category_color,
    coalesce(sum(t.amount), 0)::numeric(15, 2) as total,
    count(*)::int as tx_count
  from public.transactions t
  left join public.categories c on c.id = t.category_id
  where t.user_id = (select auth.uid())
    and t.type = p_type
    and t.transaction_date >= p_start
    and t.transaction_date <= p_end
  group by t.category_id, c.name, c.icon, c.color
  order by total desc;
$$;

create or replace function public.get_period_totals(
  p_start date,
  p_end date
)
returns table (
  total_income numeric(15, 2),
  total_expense numeric(15, 2),
  income_count int,
  expense_count int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    coalesce(sum(case when t.type = 'income' then t.amount else 0 end), 0)::numeric(15, 2) as total_income,
    coalesce(sum(case when t.type = 'expense' then t.amount else 0 end), 0)::numeric(15, 2) as total_expense,
    count(*) filter (where t.type = 'income')::int as income_count,
    count(*) filter (where t.type = 'expense')::int as expense_count
  from public.transactions t
  where t.user_id = (select auth.uid())
    and t.transaction_date >= p_start
    and t.transaction_date <= p_end;
$$;

create or replace function public.get_category_usage_counts()
returns table (
  category_id uuid,
  usage_count int
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    t.category_id,
    count(*)::int as usage_count
  from public.transactions t
  where t.user_id = (select auth.uid())
  group by t.category_id;
$$;

create or replace function public.get_user_record_counts()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'accounts', (select count(*)::int from public.accounts where user_id = (select auth.uid())),
    'categories', (select count(*)::int from public.categories where user_id = (select auth.uid())),
    'transactions', (select count(*)::int from public.transactions where user_id = (select auth.uid())),
    'transfers', (select count(*)::int from public.transfers where user_id = (select auth.uid())),
    'budgets', (select count(*)::int from public.budgets where user_id = (select auth.uid())),
    'savings_goals', (select count(*)::int from public.savings_goals where user_id = (select auth.uid())),
    'recurring_transactions', (select count(*)::int from public.recurring_transactions where user_id = (select auth.uid())),
    'debts', (select count(*)::int from public.debts where user_id = (select auth.uid())),
    'wishlists', (select count(*)::int from public.wishlists where user_id = (select auth.uid()))
  );
$$;

grant execute on function public.get_dashboard_monthly_trend(date, date) to authenticated;
grant execute on function public.get_period_category_breakdown(date, date, text) to authenticated;
grant execute on function public.get_period_totals(date, date) to authenticated;
grant execute on function public.get_category_usage_counts() to authenticated;
grant execute on function public.get_user_record_counts() to authenticated;
