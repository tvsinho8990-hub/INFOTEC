# Configuração do Supabase

## 1. Criar o projeto

1. Crie uma conta no Supabase.
2. Crie um projeto PostgreSQL.
3. Aguarde a instância ficar disponível.
4. Em **Project Settings > API**, copie a URL do projeto e a chave pública `anon`.

Não copie nem publique a chave `service_role`.

## 2. Aplicar o banco

No SQL Editor do Supabase, execute em ordem:

1. `supabase/migrations/2026112801_stockflow_schema.sql`
2. `supabase/seed.sql`

## 3. Configurar o navegador

1. Copie `assets/js/supabase-config.example.js` para `assets/js/supabase-config.js`.
2. Preencha a URL e a chave `anon`.
3. Antes da publicação, adicione o script CDN e o cliente na página que utilizar a integração:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="../assets/js/supabase-config.js"></script>
<script src="../assets/js/supabase-client.js"></script>
```

O arquivo `supabase-config.js` está no `.gitignore` e não deve ser enviado ao Git.

## 4. Criar usuários

No Supabase Auth, crie os usuários administradores. Depois, insira o perfil correspondente em `public.profiles` com o mesmo UUID do usuário.

Exemplo:

```sql
insert into public.profiles (id, name, registration, role, active)
values ('UUID-DO-USUARIO-NO-AUTH', 'Nome do Administrador', '001245', 'admin', true);
```

Somente perfis com função `admin` ou `operator` podem acessar o painel.

## 5. Próxima integração

Após esta preparação, substitua gradualmente:

- autenticação local por Supabase Auth;
- estado completo do patrimônio por consultas às tabelas;
- solicitações locais por registros no banco;
- operações críticas por funções SQL transacionais.

Quando `assets/js/supabase-config.js` está configurado, o frontend usa o Supabase para patrimônio, estoque, movimentações e solicitações. Sem essa configuração, o aplicativo mantém apenas o fallback local.

## 6. Verificar a instalação

No SQL Editor, execute `supabase/verify.sql` após aplicar a migração e o seed.

Os resultados devem mostrar:

- as 11 tabelas públicas principais;
- políticas de segurança;
- gatilhos de movimentação e auditoria;
- dados iniciais de departamentos, categorias, patrimônio e estoque;
- o bucket privado `support-attachments`.

Para vincular o usuário criado em **Authentication**, copie o UUID e use o modelo
`supabase/profile-test.sql`, substituindo o UUID e o nome.

## 7. Teste funcional pelo navegador

1. Abra o projeto por um servidor local, não usando `file://`.
2. Recarregue `pages/index.html`.
3. Faça login com o e-mail e a senha cadastrados no Supabase.
4. Cadastre um patrimônio e confirme a linha em `public.assets`.
5. Cadastre um movimento e confirme em `public.asset_movements`.
6. Cadastre ou edite um produto e confirme em `public.stock_items`.
7. Registre entrada ou saída e confira o saldo em `public.stock_items`.
8. Confirme o histórico em `public.stock_movements`.
9. Envie uma solicitação com anexo e confirme em `public.support_requests`.
10. Confirme o arquivo no bucket privado `support-attachments`.
11. Confira as alterações em `public.audit_logs`.

Se a operação falhar, abra o Console do navegador com `F12` e procure o código
Postgres ou a mensagem exibida pelo Supabase antes de repetir o cadastro.

## 8. Publicação

O arquivo `assets/js/supabase-config.js` contém somente a URL e a chave pública
`publishable`/`anon`. Ele pode ser publicado no frontend estático.

Não adicionarei a chave `service_role` ou `secret` ao projeto.

Antes da publicação:

- confirme o domínio permitido em **Supabase > Authentication > URL Configuration**;
- revise as políticas RLS em todas as tabelas;
- confirme que o bucket `support-attachments` continua privado;
- desative usuários temporários e contas de teste;
- habilite backups no plano Supabase contratado;
- publique o frontend em HTTPS;
- faça login, cadastro, movimentação e suporte após o deploy.

