-- Segurança de perfis e auditoria.
--
-- 1. Antes: a política "staff manage profiles" deixava qualquer staff
--    (admin OU operator) alterar a tabela profiles, inclusive a coluna role.
--    Um operador podia se promover a admin. Agora só o admin altera perfis.
-- 2. Antes: staff podia inserir linhas manualmente em audit_logs.
--    A auditoria é gravada apenas pelo trigger write_audit_log (security definer),
--    então a inserção direta pela API foi removida.

create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Leitura: o próprio usuário ou a equipe (admin/operator), como antes.
drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile" on public.profiles
  for select using (id = auth.uid() or public.is_staff());

-- Escrita: somente administrador (criar, alterar função, ativar/desativar, excluir).
-- O perfil inicial de cada conta é criado pelo trigger handle_new_user
-- (security definer), que não depende desta política.
drop policy if exists "staff manage profiles" on public.profiles;
drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- Auditoria: somente leitura pela equipe; inserções só via trigger.
drop policy if exists "staff create audit logs" on public.audit_logs;
revoke insert, update, delete on public.audit_logs from authenticated;
