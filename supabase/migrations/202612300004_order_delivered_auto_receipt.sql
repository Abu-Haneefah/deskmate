-- =============================================================================
-- Deskmate Migration 0011: Auto-receipt columns on customer_orders
-- Run in Supabase SQL Editor.
-- =============================================================================

alter table public.customer_orders
  add column if not exists sale_id uuid references public.sales (id) on delete set null,
  add column if not exists receipt_number text,
  add column if not exists receipt_token uuid;
