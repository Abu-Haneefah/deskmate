-- =============================================================================
-- Deskmate Migration 0002: Row Level Security (RLS)
-- Every table has RLS enabled. Least privilege by default.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Helper Functions (SECURITY DEFINER with stable search_path)
-- -----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where user_id = auth.uid()
  );
$$;

create or replace function public.current_user_org_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id
  from public.profiles
  where id = auth.uid();
$$;

create or replace function public.is_org_member(p_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select p_org_id is not null and p_org_id = public.current_user_org_id();
$$;

-- -----------------------------------------------------------------------------
-- Enable RLS on ALL 25 tables
-- -----------------------------------------------------------------------------
alter table public.store_settings enable row level security;
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.locations enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.price_tiers enable row level security;
alter table public.product_images enable row level security;
alter table public.bundles enable row level security;
alter table public.bundle_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.receipt_counters enable row level security;
alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_payments enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses enable row level security;
alter table public.customer_items enable row level security;
alter table public.customer_stock_movements enable row level security;
alter table public.alerts enable row level security;
alter table public.event_logs enable row level security;
alter table public.audit_logs enable row level security;
alter table public.notifications enable row level security;

-- -----------------------------------------------------------------------------
-- 1. store_settings (public read safe fields; admin write)
-- -----------------------------------------------------------------------------
create policy "store_settings_public_read"
  on public.store_settings for select
  using (true);

create policy "store_settings_admin_write"
  on public.store_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. admins (only admins can view; writes via SQL/service role only)
-- -----------------------------------------------------------------------------
create policy "admins_self_or_admin_read"
  on public.admins for select
  using (user_id = auth.uid());

create policy "admins_self_update"
  on public.admins for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- 3. organizations (customer sees own; admin can see those allowing health view or all for operations)
-- -----------------------------------------------------------------------------
create policy "organizations_member_read"
  on public.organizations for select
  using (public.is_org_member(id) or public.is_admin());

create policy "organizations_member_update"
  on public.organizations for update
  using (public.is_org_member(id) or public.is_admin())
  with check (public.is_org_member(id) or public.is_admin());

create policy "organizations_authenticated_insert"
  on public.organizations for insert
  with check (auth.uid() is not null);

-- -----------------------------------------------------------------------------
-- 4. profiles (users manage own row; admin can read)
-- -----------------------------------------------------------------------------
create policy "profiles_self_select"
  on public.profiles for select
  using (id = auth.uid() or public.is_admin());

create policy "profiles_self_insert"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles_self_update"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- -----------------------------------------------------------------------------
-- 5. locations (strictly scoped to member's org)
-- -----------------------------------------------------------------------------
create policy "locations_member_all"
  on public.locations for all
  using (public.is_org_member(organization_id) or public.is_admin())
  with check (public.is_org_member(organization_id) or public.is_admin());

-- -----------------------------------------------------------------------------
-- 6–12. Catalog tables: public reads ONLY published data; admin full control
-- -----------------------------------------------------------------------------
create policy "categories_public_read"
  on public.categories for select
  using (is_published = true or public.is_admin());

create policy "categories_admin_write"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "products_public_read"
  on public.products for select
  using (is_published = true or public.is_admin());

create policy "products_admin_write"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "variants_public_read"
  on public.product_variants for select
  using (
    public.is_admin() or exists (
      select 1 from public.products p
      where p.id = product_variants.product_id
        and p.is_published = true
        and product_variants.is_active = true
    )
  );

create policy "variants_admin_write"
  on public.product_variants for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "price_tiers_public_read"
  on public.price_tiers for select
  using (
    public.is_admin() or exists (
      select 1
      from public.product_variants v
      join public.products p on p.id = v.product_id
      where v.id = price_tiers.variant_id
        and p.is_published = true
        and v.is_active = true
    )
  );

create policy "price_tiers_admin_write"
  on public.price_tiers for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "product_images_public_read"
  on public.product_images for select
  using (
    public.is_admin() or exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.is_published = true
    )
  );

create policy "product_images_admin_write"
  on public.product_images for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "bundles_public_read"
  on public.bundles for select
  using (is_published = true or public.is_admin());

create policy "bundles_admin_write"
  on public.bundles for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "bundle_items_public_read"
  on public.bundle_items for select
  using (
    public.is_admin() or exists (
      select 1 from public.bundles b
      where b.id = bundle_items.bundle_id
        and b.is_published = true
    )
  );

create policy "bundle_items_admin_write"
  on public.bundle_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 13–19. Admin operational & financial tables
-- Customers can read ONLY their own org's sales/receipts; public receipts go
-- strictly through get_receipt_by_token(uuid).
-- -----------------------------------------------------------------------------
create policy "stock_movements_admin_all"
  on public.stock_movements for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "receipt_counters_admin_all"
  on public.receipt_counters for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "sales_admin_all"
  on public.sales for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "sales_customer_read_own"
  on public.sales for select
  using (public.is_org_member(organization_id));

create policy "sale_items_admin_all"
  on public.sale_items for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "sale_items_customer_read_own"
  on public.sale_items for select
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_items.sale_id
        and public.is_org_member(s.organization_id)
    )
  );

create policy "sale_payments_admin_all"
  on public.sale_payments for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "sale_payments_customer_read_own"
  on public.sale_payments for select
  using (
    exists (
      select 1 from public.sales s
      where s.id = sale_payments.sale_id
        and public.is_org_member(s.organization_id)
    )
  );

create policy "expense_categories_admin_all"
  on public.expense_categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "expenses_admin_all"
  on public.expenses for all
  using (public.is_admin())
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 20–21. Customer inventory (strict tenant isolation; admin only if org consents)
-- -----------------------------------------------------------------------------
create policy "customer_items_member_all"
  on public.customer_items for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "customer_items_admin_read_consented"
  on public.customer_items for select
  using (
    public.is_admin() and exists (
      select 1 from public.organizations o
      where o.id = customer_items.organization_id
        and o.allow_admin_health_view = true
    )
  );

create policy "customer_stock_movements_member_all"
  on public.customer_stock_movements for all
  using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

create policy "customer_stock_movements_admin_read_consented"
  on public.customer_stock_movements for select
  using (
    public.is_admin() and exists (
      select 1 from public.organizations o
      where o.id = customer_stock_movements.organization_id
        and o.allow_admin_health_view = true
    )
  );

-- -----------------------------------------------------------------------------
-- 22. alerts
-- -----------------------------------------------------------------------------
create policy "alerts_admin_all"
  on public.alerts for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "alerts_customer_read_update_own"
  on public.alerts for select
  using (scope = 'customer' and public.is_org_member(organization_id));

create policy "alerts_customer_ack_own"
  on public.alerts for update
  using (scope = 'customer' and public.is_org_member(organization_id))
  with check (scope = 'customer' and public.is_org_member(organization_id));

-- -----------------------------------------------------------------------------
-- 23. event_logs (insert allowed via anon/auth for tracking; read admin only)
-- -----------------------------------------------------------------------------
create policy "event_logs_public_insert"
  on public.event_logs for insert
  with check (true);

create policy "event_logs_admin_read"
  on public.event_logs for select
  using (public.is_admin());

-- -----------------------------------------------------------------------------
-- 24. audit_logs (immutable: admin read & insert only)
-- -----------------------------------------------------------------------------
create policy "audit_logs_admin_read"
  on public.audit_logs for select
  using (public.is_admin());

create policy "audit_logs_admin_insert"
  on public.audit_logs for insert
  with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- 25. notifications
-- -----------------------------------------------------------------------------
create policy "notifications_admin_all"
  on public.notifications for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "notifications_customer_own"
  on public.notifications for select
  using (user_id = auth.uid() or public.is_org_member(organization_id));

create policy "notifications_customer_mark_read"
  on public.notifications for update
  using (user_id = auth.uid() or public.is_org_member(organization_id))
  with check (user_id = auth.uid() or public.is_org_member(organization_id));
