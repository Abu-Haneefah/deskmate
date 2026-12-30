-- =============================================================================
-- Deskmate Seed Data
-- Safe to re-run (uses ON CONFLICT DO NOTHING / DO UPDATE).
-- =============================================================================

-- 1. Store settings singleton
insert into public.store_settings (
  id, business_name, tagline, whatsapp_number, support_email,
  city, default_low_stock_level, receipt_footer_note
)
values (
  1,
  'Deskmate Nigeria',
  'Quietly refined school and office stationery.',
  '2349069115484',
  'hello@deskmate.ng',
  'Lagos, Nigeria',
  5,
  'Thank you for choosing Deskmate. Goods received in good condition.'
)
on conflict (id) do nothing;

-- 2. Initial receipt counter for 2026
insert into public.receipt_counters (year, last_number)
values (2026, 148)
on conflict (year) do nothing;

-- 3. Categories
insert into public.categories (name, slug, description, sort_order, is_published)
values
  ('Paper & exercise books', 'paper-books', 'Double A 80gsm reams, 40 & 60-leaf books, and executive notepads.', 1, true),
  ('Pens, markers & highlighters', 'writing', 'Ballpoint packs, whiteboard markers, fine-liners, and refills.', 2, true),
  ('Staplers, files & desk tools', 'desk-tools', 'Heavy-duty staplers, arch files, binders, erasers, and scissors.', 3, true),
  ('Printers, ink & toner', 'print-ink', 'Original HP & Canon cartridges, laser toners, and photo paper.', 4, true),
  ('Geometry & calculators', 'geometry-math', 'Mathematical sets, scientific calculators, and rulers.', 5, true)
on conflict (slug) do nothing;

-- 4. Products & Variants
with cat as (
  select slug, id from public.categories
),
inserted_products as (
  insert into public.products (category_id, name, slug, description, brand, is_published, is_featured, low_stock_threshold)
  values
    ((select id from cat where slug = 'paper-books'), 'Double A A4 Copy Paper', 'double-a-a4-paper', 'Premium 80gsm bright white A4 paper engineered for jam-free high-volume copying and laser printing.', 'Double A', true, true, 5),
    ((select id from cat where slug = 'writing'), 'Bic Cristal Office Pens', 'bic-cristal-pens', 'Smooth-writing medium point ballpoint pens trusted across Nigerian classrooms and corporate desks.', 'Bic', true, true, 8),
    ((select id from cat where slug = 'print-ink'), 'HP 85A Black LaserJet Toner', 'hp-85a-black-toner', 'Original CE285A black toner cartridge delivering crisp monochrome prints for HP LaserJet Pro printers.', 'HP', true, true, 3),
    ((select id from cat where slug = 'paper-books'), '40-Leaf Exercise Books', '40-leaf-exercise-books', 'Durable ruled exercise books with thick matte covers designed for primary and secondary schools.', 'Deskmate', true, true, 5),
    ((select id from cat where slug = 'paper-books'), '60-Leaf Exercise Books', '60-leaf-exercise-books', 'Expanded 60-leaf ruled exercise books ideal for senior secondary subjects and note-taking.', 'Deskmate', true, false, 5),
    ((select id from cat where slug = 'writing'), 'Whiteboard Markers Set', 'whiteboard-markers-set', 'Low-odor dry-erase chisel-tip markers in vivid assorted colors for classrooms and boardrooms.', 'Schneider', true, true, 5),
    ((select id from cat where slug = 'desk-tools'), 'Heavy-Duty Desk Stapler', 'heavy-duty-desk-stapler', 'All-metal desktop stapler capable of binding up to 40 sheets cleanly with bundled staples.', 'Kangaro', true, true, 4),
    ((select id from cat where slug = 'desk-tools'), 'Lever Arch Files (A4)', 'lever-arch-files-a4', 'Sturdy laminated A4 spine files with metal compressor bar for neat office archiving.', 'Esselte', true, false, 5)
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.product_variants (product_id, label, sku, cost_price, selling_price, stock_quantity, is_default, is_active)
select p.id, v.label, v.sku, v.cost_price, v.selling_price, v.stock_quantity, v.is_default, true
from public.products p
join (
  values
    ('double-a-a4-paper', 'Ream (500 sheets · 80gsm)', 'DM-PAP-080-RM', 6800.00, 9200.00, 4, true),
    ('double-a-a4-paper', 'Box (5 reams)', 'DM-PAP-080-BX', 32500.00, 43000.00, 12, false),
    ('bic-cristal-pens', 'Pack of 12 · Blue', 'DM-PEN-012-BL', 2300.00, 3600.00, 34, true),
    ('bic-cristal-pens', 'Pack of 12 · Black', 'DM-PEN-012-BK', 2300.00, 3600.00, 28, false),
    ('hp-85a-black-toner', 'Single cartridge · CE285A', 'DM-TON-085-UN', 34000.00, 48500.00, 2, true),
    ('40-leaf-exercise-books', 'Pack of 20 · Ruled', 'DM-EXB-040-PK', 5400.00, 7800.00, 5, true),
    ('60-leaf-exercise-books', 'Pack of 20 · Ruled', 'DM-EXB-060-PK', 7600.00, 10800.00, 19, true),
    ('whiteboard-markers-set', 'Pack of 12 · Assorted', 'DM-MRK-012-AS', 4200.00, 6500.00, 3, true),
    ('heavy-duty-desk-stapler', 'Unit + 1,000 staples', 'DM-STP-010-UN', 3500.00, 5400.00, 16, true),
    ('lever-arch-files-a4', 'Pack of 5 · Ink/Black', 'DM-FIL-005-PK', 11200.00, 16500.00, 11, true)
) as v(slug, label, sku, cost_price, selling_price, stock_quantity, is_default)
  on v.slug = p.slug
on conflict (sku) do nothing;

-- 5. Bulk Price Tiers
insert into public.price_tiers (variant_id, min_quantity, unit_price)
select v.id, t.min_qty, t.unit_price
from public.product_variants v
join (
  values
    ('DM-PAP-080-RM', 5, 8600.00),
    ('DM-PAP-080-RM', 10, 8300.00),
    ('DM-PEN-012-BL', 10, 3200.00),
    ('DM-PEN-012-BK', 10, 3200.00),
    ('DM-TON-085-UN', 3, 45000.00),
    ('DM-EXB-040-PK', 5, 7100.00),
    ('DM-MRK-012-AS', 6, 5900.00)
) as t(sku, min_qty, unit_price)
  on t.sku = v.sku
on conflict (variant_id, min_quantity) do nothing;

-- 6. Starter Bundles
insert into public.bundles (name, slug, description, bundle_type, bundle_price, is_published)
values
  ('Executive Office Starter Pack', 'office-starter-pack', 'Everything a 5–10 person Lagos office needs for a full month: A4 paper box, pens, markers, stapler, and arch files.', 'office', 72500.00, true),
  ('Back-to-School Term Pack', 'back-to-school-term-pack', 'Complete term supply kit with 40 & 60-leaf exercise books, Bic pens, and classroom whiteboard markers.', 'school', 27800.00, true)
on conflict (slug) do nothing;

insert into public.bundle_items (bundle_id, variant_id, quantity)
select b.id, v.id, bi.qty
from public.bundles b
join (
  values
    ('office-starter-pack', 'DM-PAP-080-BX', 1),
    ('office-starter-pack', 'DM-PEN-012-BL', 2),
    ('office-starter-pack', 'DM-MRK-012-AS', 1),
    ('office-starter-pack', 'DM-STP-010-UN', 1),
    ('office-starter-pack', 'DM-FIL-005-PK', 1),
    ('back-to-school-term-pack', 'DM-EXB-040-PK', 1),
    ('back-to-school-term-pack', 'DM-EXB-060-PK', 1),
    ('back-to-school-term-pack', 'DM-PEN-012-BL', 1),
    ('back-to-school-term-pack', 'DM-MRK-012-AS', 1)
) as bi(bundle_slug, sku, qty)
  on bi.bundle_slug = b.slug
join public.product_variants v on v.sku = bi.sku
on conflict (bundle_id, variant_id) do nothing;

-- 7. Expense Categories
insert into public.expense_categories (name, monthly_budget)
values
  ('Logistics & delivery', 180000.00),
  ('Packaging & branding', 65000.00),
  ('Store rent & utilities', 220000.00),
  ('Software & hosting', 45000.00),
  ('Marketing & samples', 80000.00)
on conflict (name) do nothing;
