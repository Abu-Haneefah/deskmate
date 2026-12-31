-- =============================================================================
-- Deskmate Migration 0010: End-to-End Customer Orders & Status Tracking
-- Run in Supabase SQL Editor.
-- =============================================================================

create table if not exists public.customer_orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text not null unique,
  organization_id uuid references public.organizations (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  customer_type text not null default 'school',
  customer_phone text,
  delivery_location text,
  items jsonb not null default '[]'::jsonb,
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  note text,
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'processing', 'in_transit', 'delivered', 'cancelled')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_orders_status on public.customer_orders (status);
create index if not exists idx_customer_orders_created_at on public.customer_orders (created_at desc);

alter table public.customer_orders enable row level security;

drop policy if exists "customer_orders_admin_all" on public.customer_orders;
create policy "customer_orders_admin_all"
  on public.customer_orders for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "customer_orders_member_read" on public.customer_orders;
create policy "customer_orders_member_read"
  on public.customer_orders for select
  using (user_id = auth.uid() or public.is_org_member(organization_id));

grant select, insert, update, delete on table public.customer_orders to authenticated;

drop trigger if exists trg_customer_orders_updated on public.customer_orders;
create trigger trg_customer_orders_updated
  before update on public.customer_orders
  for each row execute function public.set_updated_at();

-- RPC: place order + insert admin notification atomically
create or replace function public.place_customer_order(
  p_order_ref text,
  p_customer_name text,
  p_customer_type text,
  p_customer_phone text default null,
  p_delivery_location text default null,
  p_items jsonb default '[]'::jsonb,
  p_total_amount numeric default 0,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_org_id uuid := null;
  v_order_id uuid;
  v_notif_id uuid;
  v_summary text;
begin
  if v_user_id is not null then
    select organization_id into v_org_id
    from public.profiles
    where id = v_user_id;
  end if;

  insert into public.customer_orders (
    order_ref,
    organization_id,
    user_id,
    customer_name,
    customer_type,
    customer_phone,
    delivery_location,
    items,
    total_amount,
    note,
    status
  )
  values (
    p_order_ref,
    v_org_id,
    v_user_id,
    coalesce(nullif(trim(p_customer_name), ''), 'Customer'),
    coalesce(nullif(trim(p_customer_type), ''), 'school'),
    nullif(trim(coalesce(p_customer_phone, '')), ''),
    nullif(trim(coalesce(p_delivery_location, '')), ''),
    coalesce(p_items, '[]'::jsonb),
    coalesce(p_total_amount, 0),
    nullif(trim(coalesce(p_note, '')), ''),
    'pending'
  )
  returning id into v_order_id;

  select string_agg(
    format('%sx %s', coalesce(elem->>'quantity', '1'), coalesce(elem->>'name', 'Item')),
    ', '
  )
  into v_summary
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) as elem;

  insert into public.notifications (
    scope,
    title,
    body,
    link_url,
    is_read
  )
  values (
    'admin',
    format('New order %s from %s', p_order_ref, coalesce(nullif(trim(p_customer_name), ''), 'Customer')),
    format(
      '%s (%s) placed order %s worth ₦%s%s. Items: %s.%s',
      coalesce(nullif(trim(p_customer_name), ''), 'Customer'),
      coalesce(nullif(trim(p_customer_type), ''), 'school'),
      p_order_ref,
      to_char(coalesce(p_total_amount, 0), 'FM999,999,990'),
      case when p_delivery_location is not null and trim(p_delivery_location) <> '' then ' · Location: ' || trim(p_delivery_location) else '' end,
      coalesce(v_summary, 'See order details'),
      case when p_note is not null and trim(p_note) <> '' then ' Note: ' || trim(p_note) else '' end
    ),
    '/admin/orders',
    false
  )
  returning id into v_notif_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_ref', p_order_ref,
    'notification_id', v_notif_id
  );
end;
$$;

grant execute on function public.place_customer_order(text, text, text, text, text, jsonb, numeric, text) to anon, authenticated;
