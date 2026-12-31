-- ============================================================
-- DomTrack — Monthly Easy Quests, Points & Gamification Toggle
-- Safe, idempotent migration (no existing data modified/deleted)
-- ============================================================

-- 1. Optional toggle on user_preferences (default ON)
ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS gamification_enabled BOOLEAN NOT NULL DEFAULT true;

-- 2. Monthly quest claims ledger (anti-farming via UNIQUE user_id + quest_key)
CREATE TABLE IF NOT EXISTS public.user_quest_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_key TEXT NOT NULL,
  month_key TEXT NOT NULL CHECK (month_key ~ '^\d{4}-\d{2}$'),
  quest_id TEXT NOT NULL CHECK (
    quest_id IN (
      'log_5_tx',
      'active_budget',
      'savings_deposit',
      'no_spend_3_days',
      'budget_safe'
    )
  ),
  points INTEGER NOT NULL CHECK (points > 0 AND points <= 100),
  claimed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_quest_claims_user_key_unique UNIQUE (user_id, quest_key)
);

CREATE INDEX IF NOT EXISTS idx_user_quest_claims_user_month
  ON public.user_quest_claims (user_id, month_key);

ALTER TABLE public.user_quest_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_quest_claims_select_own" ON public.user_quest_claims;
CREATE POLICY "user_quest_claims_select_own"
  ON public.user_quest_claims
  FOR SELECT
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_quest_claims_insert_own" ON public.user_quest_claims;
CREATE POLICY "user_quest_claims_insert_own"
  ON public.user_quest_claims
  FOR INSERT
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_quest_claims_delete_own" ON public.user_quest_claims;
CREATE POLICY "user_quest_claims_delete_own"
  ON public.user_quest_claims
  FOR DELETE
  USING ((select auth.uid()) = user_id);
