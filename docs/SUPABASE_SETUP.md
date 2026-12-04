# Configuração do Supabase

## 1. Criar o projeto

1. Crie uma conta no Supabase.
2. Crie um projeto PostgreSQL.
3. Aguarde a instância ficar disponível.
4. Em **Project Settings > API**, copie a URL do projeto e a chave pública `anon`.

Não copie nem publique a chave `service_role`.

## 2. Aplicar o banco

No SQL Editor do Supabase (**SQL Editor → New query**), execute em ordem de
nome todos os arquivos de `supabase/migrations/`:

| Ordem | Migration | O que faz |
|---|---|---|
| 1 | `2026112801_stockflow_schema.sql` | Tipos, tabelas, RLS, triggers, auditoria, índices e bucket |
| 2 | `2026120201_contact_requests_staff_read.sql` | Caixa comercial lida só pela equipe |
| 3 | `2026120202_client_portal_read.sql` | Regras da área do cliente |
| 4 | `2026120401_handle_new_user.sql` | Perfil criado automaticamente no cadastro |
| 5 | `2026120402_admin_manages_profiles.sql` | Só o admin altera perfis e funções |
| 6 | `2026120403_password_change.sql` | Senha provisória, troca obrigatória e reset pelo admin |
| 7 | `2026120501_asset_maintenances.sql` | Módulo de manutenção |
| 8 | `2026120502_rename_asset_condition_ruim.sql` | Conservação "Necessita manutenção" vira "Ruim" |
| 9 | `2026120503_support_requests_portal.sql` | Status do suporte e vínculo do chamado ao cliente |
| 10 | `2026120504_support_ticket_details.sql` | Detalhes e histórico dos chamados |
| 11 | `2026120601_admin_controle_total.sql` | Admin exclui usuários e patrimônios; libera contas presas na confirmação de e-mail |

No fim, rode `notify pgrst, 'reload schema';`. Todas as migrations podem rodar
de novo sem erro, mas sempre **todas e em ordem**: as primeiras recriam funções
que as seguintes atualizam.

Opcional: `supabase/seed.sql` para dados demonstrativos iniciais.

O seed agora ignora registros que já existem: ele não redefine saldos de
estoque, estados de patrimônio ou alterações feitas depois da instalação. Em
ambientes de produção, revise os dados demonstrativos antes de executá-lo.

## 3. Configurar o navegador

1. Para um novo projeto Supabase, use `assets/js/supabase-config.example.js` como modelo para `assets/js/supabase-config.js`.
2. Preencha a URL e a chave `anon`.
3. Inclua os scripts, nesta ordem, nas páginas que usam a integração:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="../assets/js/supabase-config.js"></script>
<script src="../assets/js/supabase-client.js"></script>
<script src="../assets/js/supabase-service.js"></script>
```

O arquivo `assets/js/supabase-config.js` é acompanhado no Git porque o frontend
estático o carrega diretamente. Ele deve conter somente a URL e a chave pública
`anon`/`publishable`; nunca inclua uma chave `service_role` ou `secret`. Em um
fork ou ambiente novo, use os valores do projeto Supabase correspondente.

## 4. Criar usuários

Antes, em **Authentication → Sign In / Providers → Email**, deixe o cadastro de
contas ativado e desligue *Confirm email*.

Depois que existe um administrador, os usuários são criados **pelo painel**
(tela *Novo usuário*): nome, e-mail, função e senha provisória `123456`. No
primeiro login o sistema obriga a troca da senha, e o admin pode resetá-la
depois na tela de usuários.

O **primeiro** administrador é criado à mão: crie o usuário em
**Authentication → Users** (a migration `2026120401_handle_new_user.sql` cria o
perfil como `client`) e promova o perfil:

```sql
update public.profiles p
set role = 'admin', name = 'Nome do Administrador', active = true
from auth.users u
where u.id = p.id
  and lower(u.email) = lower('admin@exemplo.com');
```

Somente perfis com função `admin` ou `operator` podem acessar o painel.

### Criar uma conta cliente para teste

1. Em **Authentication > Users**, crie um usuário de teste com um e-mail que você controla. Se a confirmação de e-mail estiver habilitada, confirme a conta antes do login.
2. No SQL Editor, localize o UUID pelo mesmo e-mail criado no Auth:

```sql
select id, email
from auth.users
where email = 'EMAIL-DO-USUARIO-DE-TESTE';
```

3. Substitua o e-mail de exemplo pelo e-mail exato e use o resultado para inserir o perfil:

```sql
insert into public.profiles (id, name, role, active)
select id, 'Cliente de teste', 'client', true
from auth.users
where email = 'EMAIL-DO-USUARIO-DE-TESTE';
```

O valor do papel deve ser exatamente `client` (em inglês), conforme o enum `app_role`; `cliente` não é um valor válido. Se a consulta de perfil não inserir uma linha, confira se o e-mail corresponde ao usuário criado no Auth.

4. Entre no painel administrativo com uma conta `admin` ou `operator` e registre uma **Cautela** de um patrimônio de teste para esse cliente.
5. Abra `pages/cliente.html` e entre com a conta de teste. Não compartilhe a senha no chat.

Use um ambiente de homologação e patrimônios de teste. Para verificar o isolamento, crie dois perfis clientes e confirme que cada um só visualiza os próprios dados.

## 5. Integração disponível no frontend

Quando a configuração está preenchida, o frontend usa o Supabase para:

- autenticação, sessão e validação do perfil;
- consulta e gravação de patrimônio, estoque e movimentações;
- portal cliente com leitura limitada aos patrimônios e movimentações associados ao próprio perfil;
- manutenção de patrimônios e tela de filtros;
- gestão de usuários pelo admin (criar, função, reset de senha, desativar);
- central de suporte na área do cliente e atendimento pelo painel (status,
  prazo, observação e histórico);
- contato comercial público e caixa de entrada do painel;
- auditoria das alterações em `audit_logs`.

Sem essa configuração, alguns módulos mantêm um fallback local de demonstração.
Esse fallback não fornece autenticação: o painel administrativo e o portal do
cliente exigem uma sessão Supabase válida.

## 6. Verificar a instalação

No SQL Editor, execute `supabase/verify.sql` após aplicar a migração e o seed.

Os resultados devem mostrar:

- as tabelas públicas principais;
- políticas de segurança;
- gatilhos de movimentação e auditoria;
- dados iniciais de departamentos, categorias, patrimônio e estoque;
- o bucket privado `support-attachments`.

Para vincular um administrador criado em **Authentication**, copie o UUID e use o modelo
`supabase/profile-test.sql`, substituindo o UUID e o nome.

## 7. Teste funcional pelo navegador

1. Abra o projeto por um servidor local, não usando `file://`.
2. Recarregue `pages/index.html`.
3. Faça login com o e-mail e a senha cadastrados no Supabase.
4. Abra `pages/cliente.html` com uma conta de perfil `client` e confirme que só aparecem os patrimônios e as movimentações associados a esse perfil.
5. Cadastre um patrimônio e confirme a linha em `public.assets`.
6. Cadastre um movimento e confirme em `public.asset_movements`.
7. Cadastre ou edite um produto e confirme em `public.stock_items`.
8. Registre entrada ou saída e confira o saldo em `public.stock_items`.
9. Confirme o histórico em `public.stock_movements`.
10. Na área do cliente, abra um chamado em *Central de suporte* e confirme em `public.support_requests`.
11. No painel, atenda o chamado em *Suporte → Atender* e confirme o histórico em `public.support_request_history`.
12. Confira as alterações em `public.audit_logs`.

Se a operação falhar, abra o Console do navegador com `F12` e procure o código
Postgres ou a mensagem exibida pelo Supabase antes de repetir o cadastro.

## 8. Publicação

O arquivo `assets/js/supabase-config.js` contém somente a URL e a chave pública
`publishable`/`anon`. Ele pode ser publicado no frontend estático.

A chave `service_role`/`secret` nunca deve ser adicionada ao projeto.

Ao configurar um novo ambiente ou alterar o domínio:

- confirme o domínio da Vercel (`https://infotec-delta.vercel.app`) em **Supabase > Authentication > URL Configuration**;
- revise as políticas RLS em todas as tabelas;
- confirme que o bucket `support-attachments` continua privado;
- desative usuários temporários e contas de teste;
- habilite backups no plano Supabase contratado;
- publique o frontend em HTTPS;
- faça login, cadastro, movimentação e suporte após o deploy.

