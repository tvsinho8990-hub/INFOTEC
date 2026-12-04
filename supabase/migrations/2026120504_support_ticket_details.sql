-- Detalhes do chamado de suporte, trazidos da versão SQLite (tabela "chamados"
-- e "historico_chamados" da main) para o Supabase.
-- Idempotente: pode rodar mais de uma vez sem erro. Depende da 2026120503.

-- 1) Dados extras do chamado.
--    Cliente: telefone, ramal, forma de contato, patrimônio relacionado e impacto.
--    Equipe: prazo, observação e quem atendeu.
alter table public.support_requests
  add column if not exists phone text,
  add column if not exists extension text,
  add column if not exists contact_preference text,
  add column if not exists asset_code text,
  add column if not exists impact text,
  add column if not exists due_date date,
  add column if not exists staff_note text,
  add column if not exists assignee_id uuid references public.profiles(id);

do $$ begin
  alter table public.support_requests
    add constraint support_requests_details_check check (
      (phone is null or char_length(phone) <= 20)
      and (extension is null or char_length(extension) <= 10)
      and (contact_preference is null or contact_preference in ('E-mail', 'Telefone', 'WhatsApp'))
      and (asset_code is null or char_length(asset_code) <= 20)
      and (impact is null or impact in (
        'Não impede minhas atividades',
        'Prejudica parcialmente minhas atividades',
        'Impede totalmente minhas atividades'
      ))
      and (staff_note is null or char_length(staff_note) <= 2000)
    );
exception when duplicate_object then null;
end $$;

-- 2) Histórico do atendimento: cada mudança de status, prazo ou observação.
create table if not exists public.support_request_history (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.support_requests(id) on delete cascade,
  status public.request_status not null,
  note text,
  due_date date,
  changed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_support_history_request
  on public.support_request_history(request_id, created_at);

alter table public.support_request_history enable row level security;

-- A equipe vê tudo; o cliente vê só o histórico dos próprios chamados.
drop policy if exists "read support history" on public.support_request_history;
create policy "read support history" on public.support_request_history for select
  using (
    public.is_staff()
    or exists (
      select 1 from public.support_requests s
      where s.id = request_id and s.requester_id = auth.uid()
    )
  );

-- Ninguém grava o histórico direto: só o trigger abaixo.
grant select on public.support_request_history to authenticated;
revoke insert, update, delete on public.support_request_history from authenticated, anon;

-- 3) Quem atualiza o chamado vira o responsável pelo atendimento.
create or replace function public.set_support_assignee()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null and public.is_staff() then
    new.assignee_id := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists support_requests_set_assignee on public.support_requests;
create trigger support_requests_set_assignee
  before update on public.support_requests
  for each row execute function public.set_support_assignee();

-- Prazo, observação e responsável são campos da equipe: o cliente não preenche.
create or replace function public.protect_support_staff_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not public.is_staff() then
    new.due_date := null;
    new.staff_note := null;
    new.assignee_id := null;
  end if;
  return new;
end;
$$;

drop trigger if exists support_requests_protect_staff_fields on public.support_requests;
create trigger support_requests_protect_staff_fields
  before insert on public.support_requests
  for each row execute function public.protect_support_staff_fields();

-- 4) Grava o histórico ao abrir e a cada mudança de status, prazo ou observação.
create or replace function public.log_support_request_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.support_request_history (request_id, status, note, due_date, changed_by)
    values (new.id, new.status, 'Solicitação aberta', new.due_date, auth.uid());
  elsif new.status is distinct from old.status
     or new.staff_note is distinct from old.staff_note
     or new.due_date is distinct from old.due_date then
    insert into public.support_request_history (request_id, status, note, due_date, changed_by)
    values (new.id, new.status, new.staff_note, new.due_date, auth.uid());
  end if;
  return new;
end;
$$;

drop trigger if exists support_requests_history on public.support_requests;
create trigger support_requests_history
  after insert or update on public.support_requests
  for each row execute function public.log_support_request_history();

-- 5) Chamados que já existiam ganham o primeiro registro do histórico.
insert into public.support_request_history (request_id, status, note, created_at)
select s.id, s.status, 'Solicitação aberta', s.created_at
from public.support_requests s
where not exists (
  select 1 from public.support_request_history h where h.request_id = s.id
);

notify pgrst, 'reload schema';
