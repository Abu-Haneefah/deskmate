-- =============================================================================
-- Deskmate Migration 0007: Invoices (with conversion to receipts on payment)
-- Run in Supabase SQL Editor.
-- =============================================================================

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  organization_id uuid references public.organizations (id) on delete set null,
  customer_name text not null,
  customer_type text not null default 'school' check (char_length(trim(customer_type)) > 0),
  customer_phone text,
  customer_email text,
  customer_address text,
  due_date date,
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  status text not null default 'sent' check (status in ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  note text,
  sale_id uuid references public.sales (id) on delete set null,
  receipt_number text,
  receipt_token uuid,
  paid_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_invoices_status on public.invoices (status);
create index if not exists idx_invoices_created_at on public.invoices (created_at desc);

alter table public.invoices enable row level security;

drop policy if exists "invoices_admin_all" on public.invoices;
create policy "invoices_admin_all"
  on public.invoices for all
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update, delete on table public.invoices to authenticated;

drop trigger if exists trg_invoices_updated on public.invoices;
create trigger trg_invoices_updated
  before update on public.invoices
  for each row execute function public.set_updated_at();
