-- =============================================================================
-- Deskmate: Clear Operational Data (Keep Inventory, Bundles & Admin Account)
-- Run this in Supabase SQL Editor.
--
-- KEPT (untouched):
--   - public.store_settings
--   - public.admins
--   - public.expense_categories
--   - public.categories
--   - public.products
--   - public.product_variants
--   - public.price_tiers
--   - public.product_images
--   - public.bundles
--   - public.bundle_items
--
-- CLEARED:
--   - Sales, payments, line items, and receipt counter reset to 0
--   - Stock movement history (variant stock_quantity stays untouched)
--   - Expenses
--   - Customer organizations, profiles, locations, customer inventory & logs
--   - Alerts, notifications, analytics event logs, and audit logs
--
-- Note: This does NOT delete auth.users. If you also want to remove test
-- customer logins, delete them in Supabase Dashboard > Authentication > Users
-- (keep your admin user email: deskmateinc@gmail.com).
-- =============================================================================

begin;

-- 1. Alerts, notifications, and logs
delete from public.alerts;
delete from public.notifications;
delete from public.event_logs;
delete from public.audit_logs;

-- 2. Sales & receipts
delete from public.sale_payments;
delete from public.sale_items;
delete from public.sales;

-- Reset receipt number counter so next sale starts at DM-YYYY-0001
update public.receipt_counters
set last_number = 0,
    updated_at = now();

-- 3. Inventory movement history (keeps current stock_quantity on variants)
delete from public.stock_movements;

-- 4. Expenses (keeps expense_categories)
delete from public.expenses;

-- 5. Customer accounts, locations & customer-side inventory
delete from public.customer_stock_movements;
delete from public.customer_items;
delete from public.locations;
delete from public.profiles;
delete from public.organizations;

commit;

-- Quick verification: check row counts after clearing
select table_name,
       (xpath('/row/cnt/text()', query_to_xml(format('select count(*) as cnt from %I.%I', table_schema, table_name), false, true, '')))[1]::text::int as row_count
from information_schema.tables
where table_schema = 'public'
  and table_type = 'BASE TABLE'
order by table_name;
