-- Execute no SQL Editor após aplicar a migração e o seed.
-- Resultado consolidado em uma única tabela.

with
tables_check as (
  select count(*)::text as item
  from information_schema.tables
  where table_schema = 'public'
    and table_name in (
      'departments', 'profiles', 'asset_categories', 'assets',
      'asset_movements', 'asset_maintenances', 'stock_categories', 'stock_items',
      'stock_movements', 'support_requests', 'contact_requests',
      'audit_logs'
    )
),
policies_check as (
  select count(*)::text as item
  from pg_policies
  where schemaname = 'public'
),
triggers_check as (
  select count(*)::text as item
  from information_schema.triggers
  where trigger_schema = 'public'
    and trigger_name in (
      'assets_audit', 'asset_movements_audit', 'stock_items_audit',
      'stock_movements_audit', 'support_requests_audit',
      'contact_requests_audit', 'profiles_audit',
      'stock_movement_apply', 'asset_movement_apply'
    )
),
counts_check as (
  select
    (select count(*)::text from public.departments) as departments,
    (select count(*)::text from public.asset_categories) as asset_categories,
    (select count(*)::text from public.assets) as assets,
    (select count(*)::text from public.stock_categories) as stock_categories,
    (select count(*)::text from public.stock_items) as stock_items
),
storage_check as (
  select case when exists (
    select 1
    from storage.buckets
    where id = 'support-attachments' and public = false
  ) then 'configured' else 'missing' end as item
),
contact_access_check as (
  select case when
    has_table_privilege('authenticated', 'public.contact_requests', 'SELECT')
    and not has_table_privilege('anon', 'public.contact_requests', 'SELECT')
  then 'configured' else 'missing' end as item
),
client_portal_policies_check as (
  select count(*)::text as item
  from pg_policies
  where schemaname = 'public'
    and policyname in (
      'clients read related assets',
      'clients read categories for related assets',
      'clients read own asset movements'
    )
)
select 'tables' as check_type, item from tables_check
union all select 'policies', item from policies_check
union all select 'triggers', item from triggers_check
union all select 'seed_departments', departments from counts_check
union all select 'seed_asset_categories', asset_categories from counts_check
union all select 'seed_assets', assets from counts_check
union all select 'seed_stock_categories', stock_categories from counts_check
union all select 'seed_stock_items', stock_items from counts_check
union all select 'storage_bucket', item from storage_check
union all select 'contact_staff_read_access', item from contact_access_check
union all select 'client_portal_read_policies', item from client_portal_policies_check
union all select 'asset_count', assets from counts_check
union all select 'stock_item_count', stock_items from counts_check;

