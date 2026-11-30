-- Checklist de homologação: execute no SQL Editor antes da publicação.

select 'total_tables' as check_type,
       count(*)::text as item
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'departments', 'profiles', 'asset_categories', 'assets',
    'asset_movements', 'stock_categories', 'stock_items',
    'stock_movements', 'support_requests', 'contact_requests',
    'audit_logs'
  )

union all
select 'total_policies', count(*)::text
from pg_policies
where schemaname = 'public'

union all
select 'total_audit_logs', count(*)::text
from public.audit_logs

union all
select 'total_assets', count(*)::text
from public.assets

union all
select 'total_stock_items', count(*)::text
from public.stock_items

union all
select 'support_requests', count(*)::text
from public.support_requests

union all
select 'contact_requests', count(*)::text
from public.contact_requests

union all
select 'storage_bucket',
       case when exists (
         select 1
         from storage.buckets
         where id = 'support-attachments' and public = false
       ) then 'configured' else 'missing' end;
