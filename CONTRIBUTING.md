# Como contribuir com o StockFlow

O repositório é **público**: qualquer pessoa pode ler o código. O banco de dados
(Supabase) **não é público**: só entra quem foi convidado para o projeto.

## Fluxo de trabalho

1. Atualize sua cópia: `git checkout dev` e `git pull`.
2. Crie uma branch a partir da `dev`: `git checkout -b feature/nome-da-tarefa`.
3. Rode os testes antes de enviar:
   `node --test tests/forms.test.cjs tests/regras.test.cjs tests/senha.test.cjs tests/patrimonio-manutencao.test.cjs`
4. Faça o commit, envie a branch e abra um pull request para a **`dev`**.
5. A `dev` vai para a `main` por pull request. A `main` é publicada
   automaticamente na Vercel (https://infotec-delta.vercel.app).

## Banco de dados (Supabase)

- O único banco do sistema é o **Supabase**. A versão antiga em Flask/SQLite
  está guardada na tag `versao-flask-sqlite`, só para consulta.
- **Toda mudança de tabela, coluna, política (RLS), função ou trigger vira uma
  migration** em `supabase/migrations/`, com nome `AAAAMMDDNN_descricao.sql`.
  Não altere o banco só pelo painel: o código dos outros não vai saber da mudança.
- Escreva migrations que possam rodar de novo sem erro (`if not exists`,
  `create or replace`, `drop policy if exists`).
- Para aplicar: SQL Editor do Supabase, arquivos em ordem de nome, e no fim
  `notify pgrst, 'reload schema';`.

## Acesso ao Supabase

- Cada pessoa usa **a própria conta**, convidada pelo dono do projeto em
  *Organization settings → Team → Invite*. Não compartilhe login nem senha.
- Ative a verificação em duas etapas (2FA) na sua conta do Supabase.

## Segurança e LGPD

O sistema guarda dados pessoais (nome, e-mail, matrícula, telefone dos chamados).

- **Nunca** coloque no código, em commits, prints ou mensagens: a chave
  `service_role`/`secret`, a senha do banco, arquivos `.env` ou tokens.
  No código vai **só** a chave pública (publishable), em `supabase-config.js`.
- Use **dados fictícios** em testes e demonstrações. Não copie dados reais de
  pessoas para planilhas, prints ou outros sistemas.
- Quem pode ver o quê é decidido pelas **políticas RLS** no banco. Toda tabela
  nova precisa de `enable row level security` e políticas próprias.
- Cliente só vê os próprios dados; equipe (`admin`/`operator`) vê o necessário
  para o trabalho; só o `admin` gerencia usuários.
- Usuário que sai do projeto é **desativado** (não apagado), para manter o
  histórico (RN10). Para remover dados pessoais a pedido do titular (LGPD),
  fale com o administrador do projeto.
- Encontrou uma falha de segurança? Não abra issue pública: avise o
  administrador do projeto diretamente.
