-- =============================================================================
-- Deskmate: Clear Dummy Revenue & Expenses Only
-- Run this in Supabase SQL Editor.
--
-- KEPT (untouched):
--   - Inventory & catalog (categories, products, product_variants, price_tiers, product_images)
--   - Bundles (bundles, bundle_items)
--   - Customers (organizations, profiles, locations, customer_items)
--   - Admins & settings (admins, store_settings, expense_categories)
--
-- CLEARED:
--   - sale_payments, sale_items, sales (receipt_counters reset to 0)
--   - expenses
--   - (Optional) uncomment the stock_movements line below if you also want
--     to reset historical inventory restock spend to ₦0.
-- =============================================================================

begin;

delete from public.sale_payments;
delete from public.sale_items;
delete from public.sales;

update public.receipt_counters
set last_number = 0,
    updated_at = now();

delete from public.expenses;

-- Optional: uncomment to clear past restock spend history (keeps current stock_quantity)
-- delete from public.stock_movements where movement_type in ('restock', 'sale', 'void_restore');

commit;

-- Quick check
select 'sales' as table_name, count(*) as row_count from public.sales
union all
select 'sale_items', count(*) from public.sale_items
union all
select 'sale_payments', count(*) from public.sale_payments
union all
select 'expenses', count(*) from public.expenses;
