create extension if not exists pgcrypto;

do $$ begin
  create type app_role as enum ('admin', 'operator', 'client');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type asset_status as enum ('Disponível', 'Cautelado', 'Manutenção', 'Baixado');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type asset_condition as enum ('Bom', 'Regular', 'Necessita manutenção');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type asset_movement_action as enum ('Cautela', 'Transferência', 'Devolução', 'Manutenção', 'Baixa');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type stock_movement_type as enum ('Entrada', 'Saída');
exception when duplicate_object then null;
end $$;
do $$ begin
  create type request_status as enum ('Aberta', 'Em andamento', 'Resolvida', 'Cancelada');
exception when duplicate_object then null;
end $$;

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  registration text,
  role app_role not null default 'client',
  department_id uuid references public.departments(id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(registration)
);

create table if not exists public.asset_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null,
  category_id uuid references public.asset_categories(id),
  responsible_id uuid references public.profiles(id),
  status asset_status not null default 'Disponível',
  condition asset_condition not null default 'Bom',
  registered_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.asset_movements (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id),
  action asset_movement_action not null,
  from_responsible_id uuid references public.profiles(id),
  to_responsible_id uuid references public.profiles(id),
  registered_by uuid references public.profiles(id),
  movement_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.stock_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category_id uuid references public.stock_categories(id),
  quantity integer not null default 0 check (quantity >= 0),
  minimum integer not null default 0 check (minimum >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(name)
);

create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  stock_item_id uuid not null references public.stock_items(id),
  type stock_movement_type not null,
  quantity integer not null check (quantity > 0),
  registered_by uuid references public.profiles(id),
  movement_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  protocol text not null unique,
  name text not null,
  email text not null,
  category text not null,
  priority text not null,
  subject text not null,
  message text not null,
  attachment_name text,
  status request_status not null default 'Aberta',
  requester_id uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  protocol text not null unique,
  name text not null,
  email text not null,
  service text not null,
  budget text not null,
  message text not null,
  terms_accepted boolean not null default true,
  status text not null default 'Registrada',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  entity text not null,
  entity_id uuid,
  action text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and active = true
      and role in ('admin', 'operator')
  );
$$;

alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.asset_categories enable row level security;
alter table public.assets enable row level security;
alter table public.asset_movements enable row level security;
alter table public.stock_categories enable row level security;
alter table public.stock_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.support_requests enable row level security;
alter table public.contact_requests enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "staff read departments" on public.departments;
drop policy if exists "staff manage departments" on public.departments;
drop policy if exists "users read own profile" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "staff manage profiles" on public.profiles;
drop policy if exists "staff read asset categories" on public.asset_categories;
drop policy if exists "staff manage asset categories" on public.asset_categories;
drop policy if exists "staff read assets" on public.assets;
drop policy if exists "staff manage assets" on public.assets;
drop policy if exists "staff read asset movements" on public.asset_movements;
drop policy if exists "staff manage asset movements" on public.asset_movements;
drop policy if exists "staff read stock categories" on public.stock_categories;
drop policy if exists "staff manage stock categories" on public.stock_categories;
drop policy if exists "staff read stock items" on public.stock_items;
drop policy if exists "staff manage stock items" on public.stock_items;
drop policy if exists "staff read stock movements" on public.stock_movements;
drop policy if exists "staff manage stock movements" on public.stock_movements;
drop policy if exists "create support requests" on public.support_requests;
drop policy if exists "read own or staff support requests" on public.support_requests;
drop policy if exists "staff manage support requests" on public.support_requests;
drop policy if exists "create contact requests" on public.contact_requests;
drop policy if exists "staff read contact requests" on public.contact_requests;
drop policy if exists "staff manage contact requests" on public.contact_requests;
drop policy if exists "staff read audit logs" on public.audit_logs;
drop policy if exists "staff create audit logs" on public.audit_logs;

create policy "staff read departments" on public.departments for select using (public.is_staff());
create policy "staff manage departments" on public.departments for all using (public.is_staff()) with check (public.is_staff());

create policy "users read own profile" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "staff manage profiles" on public.profiles for all using (public.is_staff()) with check (public.is_staff());

create policy "staff read asset categories" on public.asset_categories for select using (public.is_staff());
create policy "staff manage asset categories" on public.asset_categories for all using (public.is_staff()) with check (public.is_staff());

create policy "staff read assets" on public.assets for select using (public.is_staff());
create policy "staff manage assets" on public.assets for all using (public.is_staff()) with check (public.is_staff());

create policy "staff read asset movements" on public.asset_movements for select using (public.is_staff());
create policy "staff manage asset movements" on public.asset_movements for all using (public.is_staff()) with check (public.is_staff());

create policy "staff read stock categories" on public.stock_categories for select using (public.is_staff());
create policy "staff manage stock categories" on public.stock_categories for all using (public.is_staff()) with check (public.is_staff());

create policy "staff read stock items" on public.stock_items for select using (public.is_staff());
create policy "staff manage stock items" on public.stock_items for all using (public.is_staff()) with check (public.is_staff());

create policy "staff read stock movements" on public.stock_movements for select using (public.is_staff());
create policy "staff manage stock movements" on public.stock_movements for all using (public.is_staff()) with check (public.is_staff());

create policy "create support requests" on public.support_requests for insert
  with check (auth.uid() is not null or requester_id is null);
create policy "read own or staff support requests" on public.support_requests for select
  using (requester_id = auth.uid() or public.is_staff());
create policy "staff manage support requests" on public.support_requests for update
  using (public.is_staff()) with check (public.is_staff());

create policy "create contact requests" on public.contact_requests for insert
  with check (auth.uid() is not null or true);
create policy "staff read contact requests" on public.contact_requests for select
  using (public.is_staff());
create policy "staff manage contact requests" on public.contact_requests for update
  using (public.is_staff()) with check (public.is_staff());

create policy "staff read audit logs" on public.audit_logs for select using (public.is_staff());
create policy "staff create audit logs" on public.audit_logs for insert with check (public.is_staff());

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
drop trigger if exists assets_updated_at on public.assets;
drop trigger if exists stock_items_updated_at on public.stock_items;
drop trigger if exists support_requests_updated_at on public.support_requests;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.handle_updated_at();
create trigger assets_updated_at before update on public.assets
  for each row execute function public.handle_updated_at();
create trigger stock_items_updated_at before update on public.stock_items
  for each row execute function public.handle_updated_at();
create trigger support_requests_updated_at before update on public.support_requests
  for each row execute function public.handle_updated_at();

create or replace function public.apply_stock_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_quantity integer;
begin
  select quantity into current_quantity
  from public.stock_items
  where id = new.stock_item_id
  for update;

  if current_quantity is null then
    raise exception 'Item de estoque não encontrado';
  end if;

  if new.type = 'Entrada' then
    update public.stock_items
    set quantity = quantity + new.quantity
    where id = new.stock_item_id;
  else
    if current_quantity < new.quantity then
      raise exception 'Quantidade insuficiente em estoque';
    end if;

    update public.stock_items
    set quantity = quantity - new.quantity
    where id = new.stock_item_id;
  end if;

  return new;
end;
$$;

drop trigger if exists stock_movement_apply on public.stock_movements;
create trigger stock_movement_apply before insert on public.stock_movements
  for each row execute function public.apply_stock_movement();

create or replace function public.apply_asset_movement()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  current_status asset_status;
begin
  select status into current_status
  from public.assets
  where id = new.asset_id
  for update;

  if current_status is null then
    raise exception 'Patrimônio não encontrado';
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
    set status = 'Baixado'
    where id = new.asset_id;
  end if;

  return new;
end;
$$;

drop trigger if exists asset_movement_apply on public.asset_movements;
create trigger asset_movement_apply before insert on public.asset_movements
  for each row execute function public.apply_asset_movement();

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on
  public.departments,
  public.asset_categories,
  public.assets,
  public.asset_movements,
  public.stock_categories,
  public.stock_items,
  public.stock_movements,
  public.support_requests,
  public.audit_logs
to authenticated;
grant insert on public.support_requests to anon;
grant insert on public.contact_requests to anon;

create or replace function public.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor uuid;
  target_id uuid;
begin
  actor := auth.uid();
  if tg_op = 'DELETE' then
    target_id := old.id;
  else
    target_id := new.id;
  end if;

  insert into public.audit_logs (actor_id, entity, entity_id, action, old_value, new_value)
  values (
    actor,
    tg_table_name,
    target_id,
    tg_op,
    case when tg_op = 'DELETE' or tg_op = 'UPDATE' then to_jsonb(old) else null end,
    case when tg_op = 'INSERT' or tg_op = 'UPDATE' then to_jsonb(new) else null end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists assets_audit on public.assets;
create trigger assets_audit after insert or update or delete on public.assets
  for each row execute function public.write_audit_log();

drop trigger if exists asset_movements_audit on public.asset_movements;
create trigger asset_movements_audit after insert or update or delete on public.asset_movements
  for each row execute function public.write_audit_log();

drop trigger if exists stock_items_audit on public.stock_items;
create trigger stock_items_audit after insert or update or delete on public.stock_items
  for each row execute function public.write_audit_log();

drop trigger if exists stock_movements_audit on public.stock_movements;
create trigger stock_movements_audit after insert or update or delete on public.stock_movements
  for each row execute function public.write_audit_log();

drop trigger if exists support_requests_audit on public.support_requests;
create trigger support_requests_audit after insert or update or delete on public.support_requests
  for each row execute function public.write_audit_log();

drop trigger if exists contact_requests_audit on public.contact_requests;
create trigger contact_requests_audit after insert or update or delete on public.contact_requests
  for each row execute function public.write_audit_log();

drop trigger if exists profiles_audit on public.profiles;
create trigger profiles_audit after insert or update or delete on public.profiles
  for each row execute function public.write_audit_log();

create index if not exists idx_assets_code on public.assets(code);
create index if not exists idx_assets_status on public.assets(status);
create index if not exists idx_assets_responsible on public.assets(responsible_id);
create index if not exists idx_asset_movements_asset on public.asset_movements(asset_id);
create index if not exists idx_asset_movements_date on public.asset_movements(movement_date desc);
create index if not exists idx_stock_items_name on public.stock_items(name);
create index if not exists idx_stock_movements_item on public.stock_movements(stock_item_id);
create index if not exists idx_stock_movements_date on public.stock_movements(movement_date desc);
create index if not exists idx_support_requests_status on public.support_requests(status);
create index if not exists idx_support_requests_created on public.support_requests(created_at desc);
create index if not exists idx_contact_requests_created on public.contact_requests(created_at desc);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_entity on public.audit_logs(entity, entity_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'support-attachments',
  'support-attachments',
  false,
  10485760,
  array[
    'image/jpeg',
    'image/png',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload support attachments" on storage.objects;
create policy "upload support attachments"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'support-attachments');

drop policy if exists "staff read support attachments" on storage.objects;
create policy "staff read support attachments"
on storage.objects for select
to authenticated
using (bucket_id = 'support-attachments' and public.is_staff());

drop policy if exists "staff delete support attachments" on storage.objects;
create policy "staff delete support attachments"
on storage.objects for delete
to authenticated
using (bucket_id = 'support-attachments' and public.is_staff());


