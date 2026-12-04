-- Testes manuais em ambiente de homologação.
-- Execute separadamente em uma cópia/teste do banco, nunca em dados reais sem backup.

begin;

do $$
begin
  raise notice 'Teste 1: quantidade de seed';
  if (select count(*) from public.assets) < 12 then
    raise exception 'Seed de patrimônios incompleto';
  end if;

  raise notice 'Teste 2: saldo mínimo não negativo';
  if exists (select 1 from public.stock_items where quantity < 0 or minimum < 0) then
    raise exception 'Saldo ou mínimo negativo encontrado';
  end if;

  raise notice 'Estrutura básica válida';
end;
$$;

rollback;
