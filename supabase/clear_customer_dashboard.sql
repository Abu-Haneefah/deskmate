-- =============================================================================
-- Deskmate: Clear Customer Dashboard & Order Data (Keep Inventory, Bundles & Admin)
-- Run this in Supabase SQL Editor.
--
-- KEPT (untouched):
--   - public.store_settings
--   - public.admins
--   - public.categories, products, product_variants, price_tiers, product_images
--   - public.bundles, bundle_items
--   - public.expense_categories
--
-- CLEARED (gives every customer dashboard a completely clean slate):
--   - public.customer_orders
--   - public.invoices
--   - public.sale_payments, sale_items, sales (receipt_counters reset to 0)
--   - public.customer_stock_movements, customer_items, locations
--   - public.alerts, notifications
-- =============================================================================

begin;

delete from public.alerts;
delete from public.notifications;

delete from public.customer_orders;
delete from public.invoices;

delete from public.sale_payments;
delete from public.sale_items;
delete from public.sales;

update public.receipt_counters
set last_number = 0,
    updated_at = now();

delete from public.customer_stock_movements;
delete from public.customer_items;
delete from public.locations;

commit;

-- Quick verification
select 'customer_orders' as table_name, count(*) as row_count from public.customer_orders
union all
select 'invoices', count(*) from public.invoices
union all
select 'sales', count(*) from public.sales
union all
select 'customer_items', count(*) from public.customer_items
union all
select 'customer_stock_movements', count(*) from public.customer_stock_movements
union all
select 'locations', count(*) from public.locations
union all
select 'notifications', count(*) from public.notifications
union all
select 'alerts', count(*) from public.alerts;
