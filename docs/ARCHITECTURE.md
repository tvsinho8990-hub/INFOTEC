# Arquitetura do StockFlow

## Visão geral

O StockFlow é um front-end estático em HTML, CSS e JavaScript, sem framework e
sem etapa de build, publicado na **Vercel**. O back-end é o **Supabase**
(PostgreSQL, Auth, API REST e Storage): não existe servidor próprio.

```text
Navegador ──supabase-js + chave pública──► Supabase
                                            ├── Auth (login, senha provisória, reset)
                                            ├── API REST (PostgREST)
                                            ├── PostgreSQL (tabelas, RLS, triggers PL/pgSQL)
                                            └── Storage (bucket privado)
```

## Páginas

| Página | Função |
|---|---|
| `pages/infotec.html` | Site institucional (porta de entrada; a raiz `index.html` redireciona para ele) |
| `pages/index.html` | Painel StockFlow para `admin` e `operator` |
| `pages/cliente.html` | Área do cliente (`client`): bens, movimentações e central de suporte |
| `pages/infotec-contato.html` | Contato comercial, público e sem login |
| `pages/Indexsup.html` | Endereço antigo do suporte; redireciona para a área do cliente |

## Camadas do front-end

| Camada | Arquivos |
|---|---|
| Telas (view) | `pages/*.html`, `assets/css/*` |
| Lógica das telas (controller) | `app.js` (painel), `client-portal.js` (cliente), `support-admin.js` (chamados), `password-change.js` (troca de senha), `mobile-menu.js` (menu no celular), `infotec-contact.js` (contato) |
| Acesso a dados (model) | `supabase-service.js`, sobre o cliente de `supabase-client.js` e a configuração pública de `supabase-config.js` |

Todas as chamadas ao banco passam por `supabase-service.js`. As mensagens de
erro do Supabase são traduzidas para português ali, inclusive a indicação de
qual migration falta quando o banco está desatualizado.

## Dados, autenticação e permissões

- O Supabase é a fonte única de dados: perfis, patrimônio, manutenções,
  estoque, movimentações, chamados de suporte, contato comercial e auditoria.
- O front-end usa **só a chave pública** (`publishable`/`anon`). A chave
  `service_role`/`secret` nunca entra no código.
- Quem vê e altera o quê é decidido no banco, pelas **políticas RLS**:
  `is_staff()` (admin e operador) e `is_admin()` (só admin).
- Regras de negócio críticas ficam em **triggers PL/pgSQL**: saldo de estoque,
  cautela/transferência/devolução, abertura e conclusão de manutenção,
  histórico de chamados, criação de perfil e auditoria (`audit_logs`).
- `data.js` contém dados de demonstração usados apenas quando o Supabase não
  está configurado. Esse modo não tem autenticação: o painel e a área do
  cliente exigem uma sessão válida no Supabase.
- `sessionStorage` só guarda informações de exibição da sessão; não é usado
  para autorização.

## Banco de dados

- `supabase/migrations/`: 11 migrations versionadas (tabelas, enums, RLS,
  triggers, funções e bucket). Todas podem rodar de novo sem erro.
- `supabase/seed.sql`: dados de demonstração; não sobrescreve dados existentes.
- `supabase/verify.sql` e `supabase/test.sql`: conferência da instalação.

## Execução local

Sirva a pasta por um servidor local (por exemplo, a extensão Live Server do
VS Code). Não abra as páginas por `file://`: o login depende de uma origem
HTTP/HTTPS. O ambiente local usa o mesmo Supabase do site online.
