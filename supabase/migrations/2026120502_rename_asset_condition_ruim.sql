-- Renomeia o valor 'Necessita manutenção' do enum asset_condition para 'Ruim'.

do $$ begin
  if exists (
    select 1
    from pg_enum e
    join pg_type t on t.oid = e.enumtypid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'asset_condition'
      and e.enumlabel = 'Necessita manutenção'
  ) and not exists (
    select 1
    from pg_enum e
    join pg_type t on t.oid = e.enumtypid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'asset_condition'
      and e.enumlabel = 'Ruim'
  ) then
    alter type public.asset_condition rename value 'Necessita manutenção' to 'Ruim';
  end if;
end $$;

notify pgrst, 'reload schema';
