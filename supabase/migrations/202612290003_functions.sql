-- =============================================================================
-- Deskmate Migration 0003: Transactional SQL Functions & Summaries
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. next_receipt_number: gap-free DM-YYYY-0001 generator
-- -----------------------------------------------------------------------------
create or replace function public.next_receipt_number(p_year integer default extract(year from now())::integer)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
begin
  insert into public.receipt_counters (year, last_number)
  values (p_year, 1)
  on conflict (year)
  do update set
    last_number = public.receipt_counters.last_number + 1,
    updated_at = now()
  returning last_number into v_next;

  return format('DM-%s-%s', p_year, lpad(v_next::text, 4, '0'));
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. record_sale: atomic transaction for sale + stock deduction + receipt
--    Optionally syncs purchased items directly into the customer's inventory.
-- -----------------------------------------------------------------------------
create or replace function public.record_sale(
  p_customer_name text,
  p_organization_id uuid default null,
  p_customer_phone text default null,
  p_items jsonb default '[]'::jsonb, -- [{ "variant_id": uuid, "quantity": int, "unit_price": numeric? }]
  p_discount_amount numeric(12, 2) default 0,
  p_amount_paid numeric(12, 2) default 0,
  p_payment_method text default 'bank_transfer',
  p_payment_reference text default null,
  p_sync_to_customer_inventory boolean default false,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sale_id uuid;
  v_receipt_number text;
  v_receipt_token uuid;
  v_item jsonb;
  v_variant record;
  v_qty integer;
  v_unit_price numeric(12, 2);
  v_subtotal numeric(12, 2) := 0;
  v_total_cogs numeric(12, 2) := 0;
  v_total_amount numeric(12, 2);
  v_payment_status text;
  v_cust_item_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins may record sales';
  end if;

  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one sale item is required';
  end if;

  v_receipt_number := public.next_receipt_number();

  -- Create draft sale header first so line items can reference it
  insert into public.sales (
    receipt_number,
    organization_id,
    customer_name,
    customer_phone,
    discount_amount,
    amount_paid,
    sync_to_customer_inventory,
    note,
    created_by
  )
  values (
    v_receipt_number,
    p_organization_id,
    p_customer_name,
    p_customer_phone,
    greatest(coalesce(p_discount_amount, 0), 0),
    greatest(coalesce(p_amount_paid, 0), 0),
    coalesce(p_sync_to_customer_inventory, false),
    p_note,
    auth.uid()
  )
  returning id, receipt_token into v_sale_id, v_receipt_token;

  -- Process each item with row-level lock to prevent overselling
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty < 1 then
      raise exception 'Invalid item quantity: %', v_item;
    end if;

    select v.*, p.name as product_name, c.name as category_name
    into v_variant
    from public.product_variants v
    join public.products p on p.id = v.product_id
    left join public.categories c on c.id = p.category_id
    where v.id = (v_item ->> 'variant_id')::uuid
    for update of v;

    if not found then
      raise exception 'Product variant not found: %', v_item ->> 'variant_id';
    end if;

    if v_variant.stock_quantity < v_qty then
      raise exception 'Insufficient stock for % (%): % available, % requested',
        v_variant.product_name, v_variant.label, v_variant.stock_quantity, v_qty;
    end if;

    v_unit_price := coalesce((v_item ->> 'unit_price')::numeric(12, 2), v_variant.selling_price);

    insert into public.sale_items (
      sale_id,
      variant_id,
      product_name_snapshot,
      variant_label_snapshot,
      sku_snapshot,
      quantity,
      unit_price_snapshot,
      unit_cost_snapshot
    )
    values (
      v_sale_id,
      v_variant.id,
      v_variant.product_name,
      v_variant.label,
      v_variant.sku,
      v_qty,
      v_unit_price,
      v_variant.cost_price
    );

    -- Deduct stock & log movement
    update public.product_variants
    set stock_quantity = stock_quantity - v_qty
    where id = v_variant.id;

    insert into public.stock_movements (
      variant_id, movement_type, quantity_delta, unit_cost,
      reference_type, reference_id, note, created_by
    )
    values (
      v_variant.id, 'sale', -v_qty, v_variant.cost_price,
      'sale', v_sale_id, format('Sale %s', v_receipt_number), auth.uid()
    );

    -- Optionally push purchased items into customer's inventory
    if p_sync_to_customer_inventory and p_organization_id is not null then
      select id into v_cust_item_id
      from public.customer_items
      where organization_id = p_organization_id
        and variant_id = v_variant.id
      limit 1;

      if v_cust_item_id is null then
        insert into public.customer_items (
          organization_id, variant_id, name, category_name, unit_label,
          quantity, reorder_level, last_unit_cost
        )
        values (
          p_organization_id,
          v_variant.id,
          v_variant.product_name,
          coalesce(v_variant.category_name, 'General'),
          v_variant.label,
          v_qty,
          5,
          v_unit_price
        )
        returning id into v_cust_item_id;
      else
        update public.customer_items
        set quantity = quantity + v_qty,
            last_unit_cost = v_unit_price
        where id = v_cust_item_id;
      end if;

      insert into public.customer_stock_movements (
        organization_id, customer_item_id, movement_type, quantity_delta,
        unit_cost, note, created_by
      )
      values (
        p_organization_id, v_cust_item_id, 'in', v_qty,
        v_unit_price, format('Synced from Deskmate receipt %s', v_receipt_number), auth.uid()
      );
    end if;

    v_subtotal := v_subtotal + (v_qty * v_unit_price);
    v_total_cogs := v_total_cogs + (v_qty * v_variant.cost_price);
  end loop;

  v_total_amount := greatest(v_subtotal - greatest(coalesce(p_discount_amount, 0), 0), 0);

  if p_amount_paid >= v_total_amount and v_total_amount > 0 then
    v_payment_status := 'paid';
  elsif p_amount_paid > 0 then
    v_payment_status := 'partial';
  else
    v_payment_status := 'unpaid';
  end if;

  update public.sales
  set subtotal = v_subtotal,
      total_amount = v_total_amount,
      total_cogs = v_total_cogs,
      payment_status = v_payment_status
  where id = v_sale_id;

  if p_amount_paid > 0 then
    insert into public.sale_payments (
      sale_id, amount, method, reference, recorded_by
    )
    values (
      v_sale_id, p_amount_paid, coalesce(p_payment_method, 'bank_transfer'),
      p_payment_reference, auth.uid()
    );
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, details)
  values (
    auth.uid(),
    'record_sale',
    'sale',
    v_sale_id::text,
    format('Recorded sale %s', v_receipt_number),
    jsonb_build_object(
      'receipt_number', v_receipt_number,
      'customer_name', p_customer_name,
      'total_amount', v_total_amount,
      'amount_paid', p_amount_paid,
      'synced_to_customer', p_sync_to_customer_inventory
    )
  );

  perform public.check_low_stock();

  return jsonb_build_object(
    'sale_id', v_sale_id,
    'receipt_number', v_receipt_number,
    'receipt_token', v_receipt_token,
    'total_amount', v_total_amount,
    'payment_status', v_payment_status
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 3. void_sale: restores stock and marks receipt VOID atomically
-- -----------------------------------------------------------------------------
create or replace function public.void_sale(p_sale_id uuid, p_reason text default 'Voided by admin')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sale record;
  v_line record;
begin
  if not public.is_admin() then
    raise exception 'Only admins may void sales';
  end if;

  select * into v_sale
  from public.sales
  where id = p_sale_id
  for update;

  if not found then
    raise exception 'Sale not found';
  end if;

  if v_sale.status = 'void' then
    raise exception 'Sale % is already void', v_sale.receipt_number;
  end if;

  for v_line in
    select * from public.sale_items where sale_id = p_sale_id
  loop
    update public.product_variants
    set stock_quantity = stock_quantity + v_line.quantity
    where id = v_line.variant_id;

    insert into public.stock_movements (
      variant_id, movement_type, quantity_delta, unit_cost,
      reference_type, reference_id, note, created_by
    )
    values (
      v_line.variant_id, 'void_restore', v_line.quantity, v_line.unit_cost_snapshot,
      'sale', p_sale_id, format('Restored from voided receipt %s', v_sale.receipt_number), auth.uid()
    );
  end loop;

  update public.sales
  set status = 'void',
      void_reason = p_reason,
      voided_at = now()
  where id = p_sale_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, details)
  values (
    auth.uid(),
    'void_sale',
    'sale',
    p_sale_id::text,
    format('Voided receipt %s', v_sale.receipt_number),
    jsonb_build_object('reason', p_reason, 'receipt_number', v_sale.receipt_number)
  );

  return jsonb_build_object('sale_id', p_sale_id, 'status', 'void');
end;
$$;

-- -----------------------------------------------------------------------------
-- 4. restock_variant: add stock & record cost in one transaction
-- -----------------------------------------------------------------------------
create or replace function public.restock_variant(
  p_variant_id uuid,
  p_quantity integer,
  p_unit_cost numeric(12, 2) default null,
  p_note text default 'Manual restock'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_variant record;
  v_new_stock integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins may restock inventory';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Restock quantity must be positive';
  end if;

  select v.*, p.name as product_name into v_variant
  from public.product_variants v
  join public.products p on p.id = v.product_id
  where v.id = p_variant_id
  for update of v;

  if not found then
    raise exception 'Variant not found';
  end if;

  update public.product_variants
  set stock_quantity = stock_quantity + p_quantity,
      cost_price = coalesce(p_unit_cost, cost_price)
  where id = p_variant_id
  returning stock_quantity into v_new_stock;

  insert into public.stock_movements (
    variant_id, movement_type, quantity_delta, unit_cost,
    reference_type, note, created_by
  )
  values (
    p_variant_id, 'restock', p_quantity, coalesce(p_unit_cost, v_variant.cost_price),
    'manual', p_note, auth.uid()
  );

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, summary, details)
  values (
    auth.uid(),
    'restock',
    'product_variant',
    p_variant_id::text,
    format('Restocked +%s %s (%s)', p_quantity, v_variant.product_name, v_variant.label),
    jsonb_build_object('quantity', p_quantity, 'new_stock', v_new_stock, 'unit_cost', coalesce(p_unit_cost, v_variant.cost_price))
  );

  perform public.check_low_stock();

  return jsonb_build_object('variant_id', p_variant_id, 'new_stock', v_new_stock);
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. log_customer_usage: customer fast usage logging with low-stock alert
-- -----------------------------------------------------------------------------
create or replace function public.log_customer_usage(
  p_customer_item_id uuid,
  p_quantity integer,
  p_used_by text default null,
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item record;
  v_new_qty integer;
begin
  if p_quantity is null or p_quantity <= 0 then
    raise exception 'Usage quantity must be greater than zero';
  end if;

  select * into v_item
  from public.customer_items
  where id = p_customer_item_id
  for update;

  if not found then
    raise exception 'Inventory item not found';
  end if;

  if not public.is_org_member(v_item.organization_id) then
    raise exception 'Access denied to this organization item';
  end if;

  if v_item.quantity < p_quantity then
    raise exception 'Only % available for %', v_item.quantity, v_item.name;
  end if;

  update public.customer_items
  set quantity = quantity - p_quantity
  where id = p_customer_item_id
  returning quantity into v_new_qty;

  insert into public.customer_stock_movements (
    organization_id, customer_item_id, location_id, movement_type,
    quantity_delta, used_by, note, created_by
  )
  values (
    v_item.organization_id, p_customer_item_id, v_item.location_id, 'usage',
    -p_quantity, p_used_by, p_note, auth.uid()
  );

  if v_new_qty <= v_item.reorder_level then
    insert into public.alerts (
      scope, organization_id, customer_item_id, message,
      current_quantity, threshold, status
    )
    values (
      'customer',
      v_item.organization_id,
      p_customer_item_id,
      format('%s is running low (%s left, reorder at %s).', v_item.name, v_new_qty, v_item.reorder_level),
      v_new_qty,
      v_item.reorder_level,
      'open'
    );
  end if;

  return jsonb_build_object(
    'customer_item_id', p_customer_item_id,
    'new_quantity', v_new_qty,
    'is_low_stock', v_new_qty <= v_item.reorder_level
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. check_low_stock: refresh open admin low-stock alerts
-- -----------------------------------------------------------------------------
create or replace function public.check_low_stock()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_default_threshold integer;
  v_created integer := 0;
  v_row record;
begin
  select default_low_stock_level into v_default_threshold
  from public.store_settings
  where id = 1;

  v_default_threshold := coalesce(v_default_threshold, 5);

  -- Resolve alerts for items that are now back above threshold
  update public.alerts a
  set status = 'resolved', resolved_at = now()
  from public.product_variants v
  join public.products p on p.id = v.product_id
  where a.scope = 'admin'
    and a.status = 'open'
    and a.variant_id = v.id
    and v.stock_quantity > coalesce(v.low_stock_threshold, p.low_stock_threshold, v_default_threshold);

  -- Create open alerts for variants at or below threshold
  for v_row in
    select
      v.id as variant_id,
      p.name as product_name,
      v.label as variant_label,
      v.stock_quantity,
      coalesce(v.low_stock_threshold, p.low_stock_threshold, v_default_threshold) as threshold
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.is_active = true
      and v.stock_quantity <= coalesce(v.low_stock_threshold, p.low_stock_threshold, v_default_threshold)
      and not exists (
        select 1 from public.alerts a
        where a.scope = 'admin'
          and a.status = 'open'
          and a.variant_id = v.id
      )
  loop
    insert into public.alerts (scope, variant_id, message, current_quantity, threshold, status)
    values (
      'admin',
      v_row.variant_id,
      format('%s (%s) is low on stock: %s left (threshold %s).', v_row.product_name, v_row.variant_label, v_row.stock_quantity, v_row.threshold),
      v_row.stock_quantity,
      v_row.threshold,
      'open'
    );
    v_created := v_created + 1;
  end loop;

  return v_created;
end;
$$;

-- -----------------------------------------------------------------------------
-- 7. get_receipt_by_token: safe public read for tokenized receipt links
-- -----------------------------------------------------------------------------
create or replace function public.get_receipt_by_token(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'receipt_number', s.receipt_number,
    'customer_name', s.customer_name,
    'subtotal', s.subtotal,
    'discount_amount', s.discount_amount,
    'total_amount', s.total_amount,
    'amount_paid', s.amount_paid,
    'balance_due', s.balance_due,
    'status', s.status,
    'payment_status', s.payment_status,
    'sold_at', s.sold_at,
    'note', s.note,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', si.product_name_snapshot,
        'variant_label', si.variant_label_snapshot,
        'sku', si.sku_snapshot,
        'quantity', si.quantity,
        'unit_price', si.unit_price_snapshot,
        'line_total', si.line_total
      ))
      from public.sale_items si
      where si.sale_id = s.id
    ), '[]'::jsonb),
    'business', (
      select jsonb_build_object(
        'name', st.business_name,
        'city', st.city,
        'whatsapp_number', st.whatsapp_number,
        'footer_note', st.receipt_footer_note
      )
      from public.store_settings st
      where st.id = 1
    )
  )
  from public.sales s
  where s.receipt_token = p_token;
$$;

-- -----------------------------------------------------------------------------
-- 8. get_admin_dashboard_summary: core financial formulas
--    revenue = amounts paid on active sales
--    gross_profit = revenue - cost of items sold
--    net_profit = gross_profit - expenses
--    cash_flow = money in - stock purchases - expenses
-- -----------------------------------------------------------------------------
create or replace function public.get_admin_dashboard_summary(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_since timestamptz := now() - make_interval(days => greatest(p_days, 1));
  v_revenue numeric(12, 2);
  v_cogs numeric(12, 2);
  v_balance_due numeric(12, 2);
  v_active_sales integer;
  v_expenses numeric(12, 2);
  v_restock_spend numeric(12, 2);
  v_stock_value numeric(12, 2);
  v_low_stock_count integer;
  v_visitors integer;
  v_whatsapp_clicks integer;
  v_default_threshold integer;
begin
  if not public.is_admin() then
    raise exception 'Only admins may view dashboard summaries';
  end if;

  select coalesce(default_low_stock_level, 5) into v_default_threshold
  from public.store_settings where id = 1;

  select
    coalesce(sum(amount_paid), 0),
    coalesce(sum(total_cogs), 0),
    coalesce(sum(balance_due), 0),
    count(*)
  into v_revenue, v_cogs, v_balance_due, v_active_sales
  from public.sales
  where status = 'active' and sold_at >= v_since;

  select coalesce(sum(amount), 0) into v_expenses
  from public.expenses
  where incurred_on >= v_since::date;

  select coalesce(sum(quantity_delta * coalesce(unit_cost, 0)), 0) into v_restock_spend
  from public.stock_movements
  where movement_type = 'restock' and created_at >= v_since;

  select coalesce(sum(stock_quantity * cost_price), 0) into v_stock_value
  from public.product_variants
  where is_active = true;

  select count(*) into v_low_stock_count
  from public.product_variants v
  join public.products p on p.id = v.product_id
  where v.is_active = true
    and v.stock_quantity <= coalesce(v.low_stock_threshold, p.low_stock_threshold, v_default_threshold);

  select count(distinct session_id) into v_visitors
  from public.event_logs
  where event_type = 'page_view' and created_at >= v_since;

  select count(*) into v_whatsapp_clicks
  from public.event_logs
  where event_type = 'whatsapp_click' and created_at >= v_since;

  return jsonb_build_object(
    'revenue', v_revenue,
    'cogs', v_cogs,
    'gross_profit', v_revenue - v_cogs,
    'expenses', v_expenses,
    'net_profit', (v_revenue - v_cogs) - v_expenses,
    'restock_spend', v_restock_spend,
    'cash_flow', v_revenue - v_restock_spend - v_expenses,
    'balance_due', v_balance_due,
    'active_sales', v_active_sales,
    'stock_value', v_stock_value,
    'low_stock_count', v_low_stock_count,
    'visitors', v_visitors,
    'whatsapp_clicks', v_whatsapp_clicks
  );
end;
$$;

-- -----------------------------------------------------------------------------
-- 9. get_customer_dashboard_summary
-- -----------------------------------------------------------------------------
create or replace function public.get_customer_dashboard_summary(p_org_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total_items integer;
  v_low_stock_count integer;
  v_month_spend numeric(12, 2);
begin
  if not (public.is_org_member(p_org_id) or public.is_admin()) then
    raise exception 'Access denied';
  end if;

  select
    count(*),
    count(*) filter (where quantity <= reorder_level)
  into v_total_items, v_low_stock_count
  from public.customer_items
  where organization_id = p_org_id;

  select coalesce(sum(quantity_delta * coalesce(unit_cost, 0)), 0) into v_month_spend
  from public.customer_stock_movements
  where organization_id = p_org_id
    and movement_type = 'in'
    and created_at >= date_trunc('month', now());

  return jsonb_build_object(
    'total_items', v_total_items,
    'low_stock_count', v_low_stock_count,
    'month_spend', v_month_spend
  );
end;
$$;
