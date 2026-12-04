-- Cria automaticamente o perfil em public.profiles sempre que um usuário é
-- criado no Supabase Auth. Sem isso, o login encontra 0 linhas em profiles
-- e o PostgREST devolve "Cannot coerce the result to a single JSON object".
--
-- Segurança: o papel é SEMPRE 'client'. raw_user_meta_data pode ser definido
-- pelo próprio usuário no signUp, então nunca é usado para conceder permissão.
-- Promoção para admin/operator é feita manualmente por SQL ou pelo painel.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, role, active)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(new.email, '@', 1),
      'Usuário'
    ),
    'client',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill: cria perfil 'client' para usuários do Auth que ainda não têm um.
insert into public.profiles (id, name, role, active)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    split_part(u.email, '@', 1),
    'Usuário'
  ),
  'client',
  true
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;
