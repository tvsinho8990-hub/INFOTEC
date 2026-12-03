# Arquitetura do StockFlow

## Visão geral

O StockFlow é um frontend estático em HTML, CSS e JavaScript, sem etapa de
compilação. As páginas publicadas ficam em `pages/`; os estilos e scripts
compartilhados ficam em `assets/`.

## Páginas e responsabilidades

- `pages/index.html`: interface administrativa e operacional.
- `pages/cliente.html`: portal autenticado, com acesso aos patrimônios e
  movimentações associados ao perfil do cliente.
- `pages/Indexsup.html`: formulário público de suporte e envio opcional de
  anexos.
- `pages/infotec-contato.html`: formulário público de contato comercial.
- `pages/infotec.html`: página institucional.

## Dados e autenticação

Com `assets/js/supabase-config.js` configurado, o Supabase é a fonte central
para autenticação, perfis, patrimônio, estoque, movimentações, solicitações e
auditoria. A chave usada no frontend deve ser pública (`anon`/`publishable`);
uma chave `service_role` ou `secret` nunca deve ser publicada.

O `localStorage` mantém dados de demonstração e fallback para módulos que o
suportam. Esse fallback não fornece autenticação: o painel e o portal de cliente
exigem uma conta autenticada no Supabase. `sessionStorage` é usado apenas para
exibir informações da sessão no frontend e não é mecanismo de autorização.

## Banco de dados

- `supabase/migrations/` define o esquema, políticas RLS, gatilhos e bucket
  privado de anexos.
- `supabase/seed.sql` insere dados demonstrativos que ainda não existam; não
  deve redefinir saldos ou alterações existentes.
- `supabase/verify.sql` e `supabase/test.sql` ajudam a verificar a instalação.

## Execução local

Sirva a pasta por um servidor local, por exemplo com a extensão Live Server no
Visual Studio Code. Não abra as páginas por `file://`, pois a autenticação e os
redirecionamentos dependem de uma origem HTTP/HTTPS.

Usuários são criados no Supabase Auth e precisam de um perfil correspondente em
`public.profiles`. Não há credenciais administrativas demo embutidas no
frontend.
