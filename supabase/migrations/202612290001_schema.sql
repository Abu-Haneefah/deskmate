-- =============================================================================
-- Deskmate Migration 0001: Core Schema
-- All monetary values use numeric(12,2) in Nigerian Naira (NGN).
-- UUID primary keys and UTC timestamptz columns everywhere.
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- Utility trigger: keep updated_at current
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. store_settings (singleton operational configuration)
-- -----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'Deskmate Nigeria',
  tagline text not null default 'Quietly refined school and office stationery.',
  whatsapp_number text not null default '2349069115484',
  support_email text not null default 'hello@deskmate.ng',
  city text not null default 'Lagos, Nigeria',
  default_low_stock_level integer not null default 5 check (default_low_stock_level >= 0),
  receipt_footer_note text not null default 'Thank you for choosing Deskmate. Goods received in good condition.',
  tracking_enabled boolean not null default true,
  animations_enabled_default boolean not null default true,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. organizations (schools, offices, individuals)
-- -----------------------------------------------------------------------------
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  account_type text not null check (account_type in ('school', 'office', 'individual')),
  phone text,
  email text,
  address text,
  delivery_area text,
  default_reorder_level integer not null default 5 check (default_reorder_level >= 0),
  allow_admin_health_view boolean not null default true,
  alert_frequency text not null default 'daily' check (alert_frequency in ('daily', 'weekly', 'off')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. profiles (linked 1:1 with auth.users for customers)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete set null,
  full_name text not null,
  email text not null,
  phone text,
  role text not null default 'customer' check (role = 'customer'),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_organization_id on public.profiles (organization_id);

-- -----------------------------------------------------------------------------
-- 4. admins (allow-list of owner/super-admin user IDs; no public sign-up)
-- -----------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'super_admin' check (role in ('super_admin')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. locations (departments / rooms / branches within a customer org)
-- -----------------------------------------------------------------------------
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (organization_id, name)
);

-- -----------------------------------------------------------------------------
-- 6. categories
-- -----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 7. products
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  brand text,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  low_stock_threshold integer check (low_stock_threshold is null or low_stock_threshold >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products (category_id);
create index if not exists idx_products_published on public.products (is_published);

-- -----------------------------------------------------------------------------
-- 8. product_variants (pack size, sku, cost, selling price, live stock)
-- -----------------------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null, -- e.g. "Unit", "Pack of 12", "Ream (500 sheets)"
  sku text not null unique,
  cost_price numeric(12, 2) not null default 0 check (cost_price >= 0),
  selling_price numeric(12, 2) not null default 0 check (selling_price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer check (low_stock_threshold is null or low_stock_threshold >= 0),
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_variants_product on public.product_variants (product_id);
create index if not exists idx_variants_stock on public.product_variants (stock_quantity);

-- -----------------------------------------------------------------------------
-- 9. price_tiers (bulk pricing per variant)
-- -----------------------------------------------------------------------------
create table if not exists public.price_tiers (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  min_quantity integer not null check (min_quantity >= 2),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  created_at timestamptz not null default now(),
  unique (variant_id, min_quantity)
);

-- -----------------------------------------------------------------------------
-- 10. product_images
-- -----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt_text text not null default '',
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_product on public.product_images (product_id);

-- -----------------------------------------------------------------------------
-- 11. bundles (back-to-school & office starter packs)
-- -----------------------------------------------------------------------------
create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  bundle_type text not null default 'office' check (bundle_type in ('school', 'office', 'general')),
  bundle_price numeric(12, 2) not null check (bundle_price >= 0),
  is_published boolean not null default false,
  image_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 12. bundle_items
-- -----------------------------------------------------------------------------
create table if not exists public.bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.bundles (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  quantity integer not null check (quantity >= 1),
  unique (bundle_id, variant_id)
);

-- -----------------------------------------------------------------------------
-- 13. stock_movements (admin inventory ledger)
-- -----------------------------------------------------------------------------
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  movement_type text not null check (movement_type in ('restock', 'sale', 'void_restore', 'adjustment')),
  quantity_delta integer not null, -- positive for in, negative for out
  unit_cost numeric(12, 2),
  reference_type text, -- e.g. 'sale', 'manual'
  reference_id uuid,
  note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_stock_movements_variant on public.stock_movements (variant_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 14. receipt_counters (gap-free DM-YYYY-0001 sequence per year)
-- -----------------------------------------------------------------------------
create table if not exists public.receipt_counters (
  year integer primary key,
  last_number integer not null default 0 check (last_number >= 0),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 15. sales
-- -----------------------------------------------------------------------------
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  receipt_number text not null unique,
  receipt_token uuid not null unique default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete set null,
  customer_name text not null,
  customer_phone text,
  subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(12, 2) not null default 0 check (total_amount >= 0),
  amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
  balance_due numeric(12, 2) generated always as (greatest(total_amount - amount_paid, 0)) stored,
  total_cogs numeric(12, 2) not null default 0 check (total_cogs >= 0),
  status text not null default 'active' check (status in ('active', 'void')),
  payment_status text not null default 'paid' check (payment_status in ('paid', 'partial', 'unpaid')),
  sync_to_customer_inventory boolean not null default false,
  note text,
  void_reason text,
  voided_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  sold_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sales_sold_at on public.sales (sold_at desc);
create index if not exists idx_sales_org on public.sales (organization_id);
create index if not exists idx_sales_status on public.sales (status);

-- -----------------------------------------------------------------------------
-- 16. sale_items (immutable price & cost snapshots at time of sale)
-- -----------------------------------------------------------------------------
create table if not exists public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  product_name_snapshot text not null,
  variant_label_snapshot text not null,
  sku_snapshot text not null,
  quantity integer not null check (quantity >= 1),
  unit_price_snapshot numeric(12, 2) not null check (unit_price_snapshot >= 0),
  unit_cost_snapshot numeric(12, 2) not null check (unit_cost_snapshot >= 0),
  line_total numeric(12, 2) generated always as (quantity * unit_price_snapshot) stored,
  line_cogs numeric(12, 2) generated always as (quantity * unit_cost_snapshot) stored,
  created_at timestamptz not null default now()
);

create index if not exists idx_sale_items_sale on public.sale_items (sale_id);

-- -----------------------------------------------------------------------------
-- 17. sale_payments
-- -----------------------------------------------------------------------------
create table if not exists public.sale_payments (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  method text not null check (method in ('bank_transfer', 'cash', 'pos', 'other')),
  reference text,
  paid_at timestamptz not null default now(),
  recorded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_sale_payments_sale on public.sale_payments (sale_id);

-- -----------------------------------------------------------------------------
-- 18. expense_categories
-- -----------------------------------------------------------------------------
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  monthly_budget numeric(12, 2) not null default 0 check (monthly_budget >= 0),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 19. expenses
-- -----------------------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.expense_categories (id) on delete set null,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  incurred_on date not null default current_date,
  receipt_path text, -- private storage bucket path
  note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_expenses_incurred_on on public.expenses (incurred_on desc);

-- -----------------------------------------------------------------------------
-- 20. customer_items (private inventory watched by each school/office/user)
-- -----------------------------------------------------------------------------
create table if not exists public.customer_items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  location_id uuid references public.locations (id) on delete set null,
  name text not null,
  category_name text not null default 'General',
  unit_label text not null default 'unit',
  quantity integer not null default 0 check (quantity >= 0),
  reorder_level integer not null default 5 check (reorder_level >= 0),
  last_unit_cost numeric(12, 2) not null default 0 check (last_unit_cost >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_customer_items_org on public.customer_items (organization_id);

-- -----------------------------------------------------------------------------
-- 21. customer_stock_movements (in, usage, adjustment)
-- -----------------------------------------------------------------------------
create table if not exists public.customer_stock_movements (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_item_id uuid not null references public.customer_items (id) on delete cascade,
  location_id uuid references public.locations (id) on delete set null,
  movement_type text not null check (movement_type in ('in', 'usage', 'adjustment')),
  quantity_delta integer not null,
  unit_cost numeric(12, 2),
  used_by text,
  note text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_cust_movements_item on public.customer_stock_movements (customer_item_id, created_at desc);
create index if not exists idx_cust_movements_org on public.customer_stock_movements (organization_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 22. alerts (low-stock alerts for admin & customers)
-- -----------------------------------------------------------------------------
create table if not exists public.alerts (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('admin', 'customer')),
  organization_id uuid references public.organizations (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  customer_item_id uuid references public.customer_items (id) on delete cascade,
  message text not null,
  current_quantity integer not null,
  threshold integer not null,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_alerts_status on public.alerts (scope, status);

-- -----------------------------------------------------------------------------
-- 23. event_logs (privacy-safe storefront analytics; NO IP, names, or phones)
-- -----------------------------------------------------------------------------
create table if not exists public.event_logs (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  event_type text not null check (
    event_type in ('page_view', 'product_view', 'whatsapp_click', 'search', 'add_to_order_list')
  ),
  path text,
  product_id uuid references public.products (id) on delete set null,
  search_query text,
  metadata jsonb not null default '{}'::jsonb,
  device_type text check (device_type in ('mobile', 'tablet', 'desktop')),
  referrer_source text,
  created_at timestamptz not null default now()
);

create index if not exists idx_event_logs_type_created on public.event_logs (event_type, created_at desc);

-- -----------------------------------------------------------------------------
-- 24. audit_logs (immutable trail of confirmed admin/owner actions)
-- -----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  actor_role text not null default 'admin',
  action text not null,
  entity_type text not null,
  entity_id text,
  summary text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

-- -----------------------------------------------------------------------------
-- 25. notifications
-- -----------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  scope text not null default 'customer' check (scope in ('admin', 'customer')),
  title text not null,
  body text not null,
  link_url text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read on public.notifications (user_id, is_read, created_at desc);

-- -----------------------------------------------------------------------------
-- Attach updated_at triggers
-- -----------------------------------------------------------------------------
create trigger trg_store_settings_updated before update on public.store_settings for each row execute function public.set_updated_at();
create trigger trg_organizations_updated before update on public.organizations for each row execute function public.set_updated_at();
create trigger trg_profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_categories_updated before update on public.categories for each row execute function public.set_updated_at();
create trigger trg_products_updated before update on public.products for each row execute function public.set_updated_at();
create trigger trg_variants_updated before update on public.product_variants for each row execute function public.set_updated_at();
create trigger trg_bundles_updated before update on public.bundles for each row execute function public.set_updated_at();
create trigger trg_sales_updated before update on public.sales for each row execute function public.set_updated_at();
create trigger trg_expenses_updated before update on public.expenses for each row execute function public.set_updated_at();
create trigger trg_customer_items_updated before update on public.customer_items for each row execute function public.set_updated_at();
