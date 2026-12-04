-- Ajustes no banco para a Central de Suporte (área do cliente + painel admin).
-- Idempotente: pode rodar mais de uma vez sem erro.

-- 1) Status usados pelo painel de suporte do administrador.
--    O enum original só tinha: Aberta, Em andamento, Resolvida, Cancelada.
alter type public.request_status add value if not exists 'Aceita';
alter type public.request_status add value if not exists 'Recusada';
alter type public.request_status add value if not exists 'Concluída';

-- 2) Toda solicitação aberta por um usuário logado fica vinculada a ele.
--    Sem isso a política "read own or staff support requests"
--    (requester_id = auth.uid()) impede o cliente de ver o próprio chamado.
create or replace function public.set_support_requester()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is not null then
    new.requester_id := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists support_requests_set_requester on public.support_requests;
create trigger support_requests_set_requester
  before insert on public.support_requests
  for each row execute function public.set_support_requester();

-- 3) Vincula chamados antigos (sem requester_id) ao perfil com o mesmo e-mail.
update public.support_requests s
set requester_id = u.id
from auth.users u
join public.profiles p on p.id = u.id
where s.requester_id is null
  and lower(s.email) = lower(u.email);

notify pgrst, 'reload schema';
