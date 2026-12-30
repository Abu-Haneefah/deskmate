-- =============================================================================
-- Deskmate Migration 0005: Explicit Table & Function Grants
-- Ensures Supabase PostgREST roles (anon, authenticated) can reach tables
-- so Row Level Security (RLS) policies govern access cleanly.
-- =============================================================================

grant usage on schema public to anon, authenticated;

-- Authenticated users rely on RLS for exact row permissions
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Anonymous visitors may read public catalog/settings & insert analytics events
grant select on
  public.store_settings,
  public.categories,
  public.products,
  public.product_variants,
  public.price_tiers,
  public.product_images,
  public.bundles,
  public.bundle_items
to anon;

grant insert on public.event_logs to anon;
grant execute on function public.get_receipt_by_token(uuid) to anon;
