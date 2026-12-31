-- =============================================================================
-- Deskmate Migration 0009: Allow customers to view their own org invoices
-- Run in Supabase SQL Editor.
-- =============================================================================

drop policy if exists "invoices_customer_read_own" on public.invoices;
create policy "invoices_customer_read_own"
  on public.invoices for select
  using (public.is_org_member(organization_id));
