-- =============================================================================
-- Deskmate Migration 0008: Allow customer orders to notify admins
-- Run in Supabase SQL Editor.
-- =============================================================================

create or replace function public.notify_admin_of_order(
  p_order_ref text,
  p_customer_name text,
  p_customer_type text,
  p_total_amount numeric,
  p_items_summary text,
  p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_body text;
begin
  v_body := format(
    '%s (%s) placed order %s worth ₦%s. Items: %s.%s',
    coalesce(nullif(trim(p_customer_name), ''), 'Customer'),
    coalesce(nullif(trim(p_customer_type), ''), 'customer'),
    p_order_ref,
    to_char(coalesce(p_total_amount, 0), 'FM999,999,990'),
    coalesce(nullif(trim(p_items_summary), ''), 'See order list'),
    case when p_note is not null and trim(p_note) <> '' then ' Note: ' || trim(p_note) else '' end
  );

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
    v_body,
    '/admin/invoices',
    false
  )
  returning id into v_id;

  return v_id;
end;
$$;

grant execute on function public.notify_admin_of_order(text, text, text, numeric, text, text) to anon, authenticated;
