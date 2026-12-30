-- =============================================================================
-- Deskmate Migration 0006: Allow custom customer types on organizations
-- Run in Supabase SQL Editor if your database is already created.
-- =============================================================================

alter table public.organizations
  drop constraint if exists organizations_account_type_check;

alter table public.organizations
  add constraint organizations_account_type_check
  check (char_length(trim(account_type)) > 0);
