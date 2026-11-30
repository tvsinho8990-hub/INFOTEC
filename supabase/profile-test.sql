-- Modelo seguro para vincular o usuário autenticado ao perfil administrativo.
-- Substitua o UUID e o nome antes de executar.

insert into public.profiles (id, name, role, active)
values (
  '00000000-0000-0000-0000-000000000000',
  'Administrador',
  'admin',
  true
)
on conflict (id) do update set
  name = excluded.name,
  role = excluded.role,
  active = true;

