-- Senha provisória, troca obrigatória no primeiro acesso e reset pelo administrador.
--
-- Fluxo:
--   1. O administrador cria a conta com uma senha provisória (ex.: 123456).
--      O perfil fica com must_change_password = true.
--   2. No primeiro login, o sistema abre a janela "Criar nova senha" e só libera
--      o acesso depois da troca (auth.updateUser + clear_password_change_flag()).
--   3. Se a pessoa esquecer a senha, o administrador usa "Resetar senha":
--      admin_reset_password() grava uma nova senha provisória e volta a exigir a troca.

alter table public.profiles
  add column if not exists must_change_password boolean not null default false;

-- O próprio usuário marca que já trocou a senha. Não recebe parâmetros:
-- só altera a linha de quem está logado (auth.uid()).
create or replace function public.clear_password_change_flag()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles
  set must_change_password = false
  where id = auth.uid();
$$;

revoke all on function public.clear_password_change_flag() from public, anon;
grant execute on function public.clear_password_change_flag() to authenticated;

-- Reset de senha pelo administrador. Grava o hash bcrypt (pgcrypto) direto no
-- Supabase Auth, sem expor a chave service_role no navegador.
create or replace function public.admin_reset_password(target_user uuid, new_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
begin
  if not public.is_admin() then
    raise exception 'Somente o administrador pode resetar senhas.' using errcode = '42501';
  end if;
  if target_user = auth.uid() then
    raise exception 'Use a troca de senha da sua própria conta.' using errcode = '22023';
  end if;
  if new_password is null or length(new_password) < 6 then
    raise exception 'A senha provisória deve ter pelo menos 6 caracteres.' using errcode = '22023';
  end if;

  update auth.users
  set encrypted_password = crypt(new_password, gen_salt('bf')),
      updated_at = now()
  where id = target_user;

  if not found then
    raise exception 'Usuário não encontrado.' using errcode = 'P0002';
  end if;

  update public.profiles
  set must_change_password = true
  where id = target_user;
end;
$$;

revoke all on function public.admin_reset_password(uuid, text) from public, anon;
grant execute on function public.admin_reset_password(uuid, text) to authenticated;
