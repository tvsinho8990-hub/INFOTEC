-- Módulo de manutenções dos patrimônios e proteção de integridade de status.

do $$ begin
  create type maintenance_status as enum ('Em espera', 'Em manutenção', 'Concluído');
exception when duplicate_object then null;
end $$;

create table if not exists public.asset_maintenances (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  previous_status asset_status not null check (previous_status in ('Disponível', 'Cautelado')),
  previous_responsible_id uuid references public.profiles(id),
  problem_description text not null check (char_length(trim(problem_description)) >= 3),
  status maintenance_status not null default 'Em espera',
  opened_at date not null default current_date,
  completed_at date,
  opened_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (completed_at is null or completed_at >= opened_at)
);

-- Garante no máximo uma solicitação aberta (Em espera ou Em manutenção) por patrimônio.
create unique index if not exists idx_asset_maintenances_one_open_per_asset
  on public.asset_maintenances (asset_id)
  where status in ('Em espera', 'Em manutenção');

create index if not exists idx_asset_maintenances_asset
  on public.asset_maintenances (asset_id);

create index if not exists idx_asset_maintenances_status
  on public.asset_maintenances (status);

create index if not exists idx_asset_maintenances_opened
  on public.asset_maintenances (opened_at desc, created_at desc);

alter table public.asset_maintenances enable row level security;

drop policy if exists "staff read asset maintenances" on public.asset_maintenances;
drop policy if exists "staff manage asset maintenances" on public.asset_maintenances;

create policy "staff read asset maintenances"
  on public.asset_maintenances for select
  using (public.is_staff());

create policy "staff manage asset maintenances"
  on public.asset_maintenances for all
  using (public.is_staff())
  with check (public.is_staff());

grant select, insert, update, delete on public.asset_maintenances to authenticated;

drop trigger if exists asset_maintenances_updated_at on public.asset_maintenances;
create trigger asset_maintenances_updated_at
  before update on public.asset_maintenances
  for each row execute function public.handle_updated_at();

drop trigger if exists asset_maintenances_audit on public.asset_maintenances;
create trigger asset_maintenances_audit
  after insert or update or delete on public.asset_maintenances
  for each row execute function public.write_audit_log();

-- Impede alteração manual do status de um patrimônio enquanto houver manutenção aberta.
create or replace function public.protect_asset_maintenance_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('stockflow.maintenance_sync', true) = 'on' then
    return new;
  end if;

  if old.status = 'Manutenção' and new.status is distinct from old.status then
    if exists (
      select 1
      from public.asset_maintenances
      where asset_id = new.id
        and status in ('Em espera', 'Em manutenção')
    ) then
      raise exception 'Não é permitido alterar manualmente o status de um patrimônio com manutenção em aberto.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists assets_protect_maintenance_status on public.assets;
create trigger assets_protect_maintenance_status
  before update on public.assets
  for each row execute function public.protect_asset_maintenance_status();

-- Atualiza apply_asset_movement para impedir movimentações conflitantes com manutenção aberta.
create or replace function public.apply_asset_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_status asset_status;
  has_open_maintenance boolean;
begin
  select status into current_status
  from public.assets
  where id = new.asset_id
  for update;

  if current_status is null then
    raise exception 'Patrimônio não encontrado';
  end if;

  select exists (
    select 1
    from public.asset_maintenances
    where asset_id = new.asset_id
      and status in ('Em espera', 'Em manutenção')
  ) into has_open_maintenance;

  if has_open_maintenance then
    raise exception 'Este patrimônio possui uma solicitação de manutenção em aberto. Conclua a manutenção antes de movimentá-lo.';
  end if;

  if new.action = 'Cautela' then
    if new.to_responsible_id is null then
      raise exception 'Cautela exige um responsável';
    end if;
    if current_status <> 'Disponível' then
      raise exception 'A cautela exige um patrimônio disponível';
    end if;

    update public.assets
    set status = 'Cautelado',
        responsible_id = new.to_responsible_id
    where id = new.asset_id;
  elsif new.action = 'Transferência' then
    if new.to_responsible_id is null then
      raise exception 'Transferência exige um novo responsável';
    end if;
    if current_status <> 'Cautelado' then
      raise exception 'A transferência exige um patrimônio cautelado';
    end if;

    update public.assets
    set status = 'Cautelado',
        responsible_id = new.to_responsible_id
    where id = new.asset_id;
  elsif new.action = 'Devolução' then
    if current_status not in ('Cautelado', 'Manutenção') then
      raise exception 'A devolução exige patrimônio cautelado ou em manutenção';
    end if;

    update public.assets
    set status = 'Disponível',
        responsible_id = null
    where id = new.asset_id;
  elsif new.action = 'Manutenção' then
    if current_status = 'Manutenção' then
      raise exception 'O patrimônio já está em manutenção';
    end if;
    if current_status = 'Baixado' then
      raise exception 'Patrimônio baixado não pode ir para manutenção';
    end if;

    update public.assets
    set status = 'Manutenção'
    where id = new.asset_id;
  elsif new.action = 'Baixa' then
    update public.assets
    set status = 'Baixado',
        responsible_id = null
    where id = new.asset_id;
  end if;

  return new;
end;
$$;

-- Abre uma solicitação de manutenção e muda o status do patrimônio atomicamente.
create or replace function public.open_asset_maintenance(
  p_asset_id uuid,
  p_problem_description text,
  p_opened_at date default current_date
)
returns public.asset_maintenances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_asset public.assets%rowtype;
  v_problem text;
  v_opened date;
  v_created public.asset_maintenances%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Você não tem permissão para encaminhar patrimônios para manutenção.';
  end if;

  v_problem := trim(coalesce(p_problem_description, ''));
  if char_length(v_problem) < 3 then
    raise exception 'Descreva o problema apresentado pelo equipamento (mínimo de 3 caracteres).';
  end if;

  v_opened := coalesce(p_opened_at, current_date);
  if v_opened > (current_date + 1) then
    raise exception 'A data de abertura não pode ser futura.';
  end if;

  select * into v_asset
  from public.assets
  where id = p_asset_id
  for update;

  if v_asset.id is null then
    raise exception 'Patrimônio não encontrado.';
  end if;

  if v_asset.status = 'Manutenção' then
    raise exception 'Este patrimônio já está em manutenção.';
  end if;

  if v_asset.status = 'Baixado' then
    raise exception 'Patrimônio baixado não pode ser encaminhado para manutenção.';
  end if;

  if exists (
    select 1
    from public.asset_maintenances
    where asset_id = p_asset_id
      and status in ('Em espera', 'Em manutenção')
  ) then
    raise exception 'Já existe uma solicitação de manutenção aberta para este patrimônio.';
  end if;

  perform set_config('stockflow.maintenance_sync', 'on', true);

  insert into public.asset_maintenances (
    asset_id,
    previous_status,
    previous_responsible_id,
    problem_description,
    status,
    opened_at,
    opened_by
  )
  values (
    v_asset.id,
    v_asset.status,
    v_asset.responsible_id,
    v_problem,
    'Em espera',
    v_opened,
    auth.uid()
  )
  returning * into v_created;

  update public.assets
  set status = 'Manutenção'
  where id = v_asset.id;

  return v_created;
end;
$$;

-- Atualiza o status da manutenção e restaura o status anterior ao concluir.
create or replace function public.update_asset_maintenance_status(
  p_maintenance_id uuid,
  p_new_status maintenance_status,
  p_completed_at date default current_date
)
returns public.asset_maintenances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_maint public.asset_maintenances%rowtype;
  v_asset public.assets%rowtype;
  v_completed date;
  v_updated public.asset_maintenances%rowtype;
begin
  if not public.is_staff() then
    raise exception 'Você não tem permissão para atualizar manutenções.';
  end if;

  select * into v_maint
  from public.asset_maintenances
  where id = p_maintenance_id
  for update;

  if v_maint.id is null then
    raise exception 'Solicitação de manutenção não encontrada.';
  end if;

  if v_maint.status = 'Concluído' then
    raise exception 'Esta manutenção já foi concluída e permanece somente para consulta no histórico.';
  end if;

  select * into v_asset
  from public.assets
  where id = v_maint.asset_id
  for update;

  if v_asset.id is null then
    raise exception 'Patrimônio vinculado não encontrado.';
  end if;

  perform set_config('stockflow.maintenance_sync', 'on', true);

  if p_new_status = 'Concluído' then
    v_completed := greatest(coalesce(p_completed_at, current_date), v_maint.opened_at);

    update public.asset_maintenances
    set status = 'Concluído',
        completed_at = v_completed
    where id = v_maint.id
    returning * into v_updated;

    update public.assets
    set status = v_maint.previous_status,
        responsible_id = case
          when v_maint.previous_status = 'Cautelado' then coalesce(v_asset.responsible_id, v_maint.previous_responsible_id)
          else null
        end
    where id = v_asset.id;
  else
    update public.asset_maintenances
    set status = p_new_status
    where id = v_maint.id
    returning * into v_updated;
  end if;

  return v_updated;
end;
$$;

grant execute on function public.open_asset_maintenance(uuid, text, date) to authenticated;
grant execute on function public.update_asset_maintenance_status(uuid, maintenance_status, date) to authenticated;

notify pgrst, 'reload schema';
