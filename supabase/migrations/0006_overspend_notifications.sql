-- ============================================================================
-- DomTrack Migration 0006 — Over-Consumptive Notification Kinds
-- ============================================================================
-- Jalankan script ini di Supabase SQL Editor untuk menambahkan jenis notifikasi
-- over-konsumtif (overspend_deficit & overspend_spike) pada tabel notifications.
-- ============================================================================

alter table public.notifications
  drop constraint if exists notifications_kind_check;

alter table public.notifications
  add constraint notifications_kind_check check (
    kind in (
      'budget_warning',
      'budget_exceeded',
      'overspend_deficit',
      'overspend_spike',
      'recurring_due',
      'debt_due',
      'debt_overdue',
      'saving_goal_reminder',
      'saving_goal_completed'
    )
  );
