-- Autonomia do administrador sobre usuários e patrimônios.
--
-- Desativar (reversível):
--   * usuário: profiles.active = false (já existia);
--   * patrimônio: status 'Baixado' (movimentação "Baixa"); reativar volta
--     para 'Disponível'.
-- Excluir (definitivo, somente admin, com confirmação no painel):
--   * admin_delete_user: apaga o login e o perfil. Os bens com a pessoa voltam
--     para "Disponível" (com registro de devolução) e os registros antigos
--     ficam no histórico sem o nome dela (referência nula).
--   * admin_delete_asset: apaga o patrimônio junto com as movimentações e
--     manutenções dele. Tudo continua registrado em audit_logs.
-- Confirmação de e-mail: o admin cria a conta com senha provisória, então a
--   confirmação por e-mail deve ficar DESLIGADA no painel (Authentication →
--   Sign In / Providers → Email → Confirm email). O e-mail padrão do Supabase
--   só entrega para a equipe do projeto e tem limite de envios por hora.
--
-- Pode rodar mais de uma vez sem erro.

-- 1) Referências a um usuário excluído viram nulas em vez de bloquear.
do $$
declare
  fk record;
begin
  for fk in
    select con.conname,
           con.conrelid::regclass as tabela,
           att.attname as coluna
    from pg_constraint con
    join pg_attribute att
      on att.attrelid = con.conrelid and att.attnum = con.conkey[1]
    where con.contype = 'f'
      and con.confrelid = 'public.profiles'::regclass
      and con.conrelid <> 'public.profiles'::regclass
      and array_length(con.conkey, 1) = 1
      and con.confdeltype <> 'n'
  loop
    execute format('alter table %s drop constraint %I', fk.tabela, fk.conname);
    execute format(
      'alter table %s add constraint %I foreign key (%I) references public.profiles(id) on delete set null',
      fk.tabela, fk.conname, fk.coluna
    );
  end loop;
end;
$$;

-- 2) A limpeza de referências feita pela exclusão não troca o responsável do
--    chamado (o trigger abaixo só age em atualizações feitas pela equipe).
create or replace function public.set_support_assignee()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('stockflow.admin_delete', true) = 'on' then
    return new;
  end if;
  if auth.uid() is not null and public.is_staff() then
    new.assignee_id := auth.uid();
  end if;
  return new;
end;
$$;

-- 3) Excluir usuário.
create or replace function public.admin_delete_user(target_user uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Somente o administrador pode excluir usuários.' using errcode = '42501';
  end if;
  if target_user is null then
    raise exception 'Usuário não informado.';
  end if;
  if target_user = auth.uid() then
    raise exception 'Você não pode excluir a sua própria conta.';
  end if;
  if not exists (select 1 from public.profiles where id = target_user) then
    raise exception 'Usuário não encontrado.';
  end if;

  perform set_config('stockflow.admin_delete', 'on', true);

  -- Bens cautelados com a pessoa: devolução registrada no histórico.
  insert into public.asset_movements (asset_id, action, from_responsible_id, registered_by, notes)
  select id, 'Devolução', target_user, auth.uid(), 'Devolução automática: usuário excluído'
  from public.assets
  where responsible_id = target_user
    and status = 'Cautelado';

  -- Bens em manutenção: ao concluir, voltam como disponíveis.
  update public.asset_maintenances
  set previous_status = 'Disponível',
      previous_responsible_id = null
  where previous_responsible_id = target_user
    and status in ('Em espera', 'Em manutenção');

  update public.assets
  set responsible_id = null
  where responsible_id = target_user;

  -- Apagar em auth.users remove o login e, em cascata, o perfil.
  delete from auth.users where id = target_user;

  perform set_config('stockflow.admin_delete', 'off', true);
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- 4) Excluir patrimônio (com o histórico dele).
create or replace function public.admin_delete_asset(target_asset uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Somente o administrador pode excluir patrimônios com histórico.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.assets where id = target_asset) then
    raise exception 'Patrimônio não encontrado.';
  end if;

  delete from public.asset_maintenances where asset_id = target_asset;
  delete from public.asset_movements where asset_id = target_asset;
  delete from public.assets where id = target_asset;
end;
$$;

revoke all on function public.admin_delete_asset(uuid) from public, anon;
grant execute on function public.admin_delete_asset(uuid) to authenticated;

-- 5) Contas criadas pelo admin (senha provisória) que ficaram presas esperando
--    a confirmação por e-mail passam a poder entrar.
update auth.users u
set email_confirmed_at = now()
from public.profiles p
where p.id = u.id
  and p.must_change_password = true
  and u.email_confirmed_at is null;

notify pgrst, 'reload schema';
