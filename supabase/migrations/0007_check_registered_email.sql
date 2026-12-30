-- ============================================================================
-- DomTrack Migration 0007 — Registered Email Verification RPC (Forgot Password)
-- ============================================================================
-- Jalankan script ini di Supabase SQL Editor agar halaman Lupa Kata Sandi
-- dapat memvalidasi apakah email benar-benar terdaftar sebelum mengirim tautan.
-- ============================================================================

create or replace function public.check_registered_email(target_email text)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  normalized text := lower(trim(coalesce(target_email, '')));
begin
  if normalized = '' then
    return false;
  end if;

  return exists (
    select 1
    from auth.users
    where lower(email) = normalized
  );
end;
$$;

revoke all on function public.check_registered_email(text) from public;
grant execute on function public.check_registered_email(text) to anon, authenticated;
