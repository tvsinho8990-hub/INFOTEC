# Documentação Completa · INFOTEC / StockFlow

> Documento único do projeto, com a **N1** (fundação e MVP visual) e a **N2**
> (produto funcional com banco de dados, autenticação, testes e deploy).

| | |
|---|---|
| **Software House** | iPhone-7 |
| **Empresa (marca institucional)** | INFOTEC — Soluções Tecnológicas |
| **Produto** | StockFlow — Sistema de Controle de Estoque e Bens Patrimoniais |
| **Disciplina** | INFOTEC |
| **Repositório** | https://github.com/tvsinho8990-hub/INFOTEC |
| **Sistema online** | https://infotec-delta.vercel.app |
| **Protótipo (Figma)** | [StockFlow web interface](https://www.figma.com/make/IZcm6AmFR2OD0CvWAif1tA/StockFlow-web-interface-design?p=f&fullscreen=1) |

## Sumário

**Parte 1 · N1: Fundação e MVP visual**

1. [Identidade da Software House](#1-identidade-da-software-house)
2. [Equipe, funções e comunicação](#2-equipe-funções-e-comunicação)
3. [Problema, solução e público-alvo](#3-problema-solução-e-público-alvo)
4. [Metodologia ágil: Scrum e Kanban](#4-metodologia-ágil-scrum-e-kanban)
5. [Product Backlog](#5-product-backlog)
6. [Sprint Backlog e evolução](#6-sprint-backlog-e-evolução)
7. [Requisitos funcionais](#7-requisitos-funcionais)
8. [Requisitos não funcionais](#8-requisitos-não-funcionais)
9. [Regras de negócio](#9-regras-de-negócio)
10. [Histórias de usuário e critérios de aceitação](#10-histórias-de-usuário-e-critérios-de-aceitação)
11. [Protótipo e telas](#11-protótipo-e-telas)
12. [Arquitetura inicial (N1)](#12-arquitetura-inicial-n1)

**Parte 2 · N2: Produto funcional**

13. [Stack tecnológica](#13-stack-tecnológica)
14. [Arquitetura final (N2)](#14-arquitetura-final-n2)
15. [Modelagem do banco de dados](#15-modelagem-do-banco-de-dados)
16. [API REST](#16-api-rest)
17. [CRUD por entidade](#17-crud-por-entidade)
18. [Autenticação e controle de acesso](#18-autenticação-e-controle-de-acesso)
19. [Validações e tratamento de erros](#19-validações-e-tratamento-de-erros)
20. [Segurança](#20-segurança)
21. [Testes](#21-testes)
22. [Deploy e execução](#22-deploy-e-execução)
23. [Rastreabilidade dos requisitos](#23-rastreabilidade-dos-requisitos)
24. [Decisões de projeto e evolução futura](#24-decisões-de-projeto-e-evolução-futura)

---

# PARTE 1 · N1: FUNDAÇÃO E MVP VISUAL

## 1. Identidade da Software House

| Item | Definição |
|---|---|
| **Software House** | iPhone-7 |
| **Marca institucional** | INFOTEC — Soluções Tecnológicas |
| **Produto** | StockFlow Tecnologia |
| **Slogan** | Controle inteligente para decisões melhores. |
| **Área de atuação** | Desenvolvimento e implantação de sistemas de gestão e controle de estoques e bens patrimoniais: organização, registro, rastreamento e gerenciamento de ativos. |
| **Missão** | Oferecer soluções tecnológicas simples, seguras e eficientes para melhorar o controle de estoques e bens patrimoniais. |
| **Visão** | Ser reconhecida pela qualidade e confiabilidade de seus sistemas de controle de ativos. |
| **Valores** | Organização e eficiência · Segurança das informações · Transparência · Inovação · Responsabilidade · Qualidade no atendimento. |

**Identidade visual:** tema escuro com destaque em azul, tipografia sem serifa e
logotipo unificado em todas as páginas. Os estilos estão em
[`assets/css/theme.css`](../assets/css/theme.css) e
[`assets/css/stockflow-theme.css`](../assets/css/stockflow-theme.css).

## 2. Equipe, funções e comunicação

| # | Integrante | Função no projeto |
|---|---|---|
| 01 | Guto Medeiros | Front-end e Back-end · Administrador do sistema |
| 02 | Yasmin Galvão | Front-end |
| 03 | Thiago Vieira | Back-end · Administrador do sistema · Banco de dados, autenticação e testes |
| 04 | Macsuel Silveira | Líder do projeto · Front-end |

**Papéis ágeis:**

| Papel | Responsabilidade |
|---|---|
| Product Owner | Define e prioriza o Product Backlog. |
| Scrum Master | Conduz as cerimônias e remove impedimentos. |
| Analista de requisitos | Levanta e documenta RF, RNF, RN e histórias. |
| Desenvolvedores | Implementam telas, regras e integração com o banco. |
| Designer | Protótipo no Figma e experiência do usuário. |
| Testador | Executa testes automatizados, de integração e de usabilidade. |

**Estratégia de comunicação:**

| Canal | Uso |
|---|---|
| Grupo de mensagens da equipe | Avisos rápidos, dúvidas e combinados do dia a dia. |
| Reuniões de sprint | Planejamento, revisão e retrospectiva. |
| GitHub (commits, branches e pull requests) | Registro técnico de tudo o que foi desenvolvido. Branch `dev` para desenvolvimento e `main` para produção. |
| Quadro Kanban | Acompanhamento das tarefas (seção 4). |

## 3. Problema, solução e público-alvo

**Problema.** Muitas organizações usam planilhas, cadernos ou controles
separados para registrar produtos e bens. Isso dificulta saber a quantidade
disponível, onde estão os bens e quem é o responsável por cada um, o que causa
perdas, extravios, erros de registro e inventários demorados.

**Solução.** O StockFlow centraliza essas informações numa aplicação web que
permite:

- cadastrar produtos e bens patrimoniais;
- registrar entradas e saídas de estoque;
- cautelar, transferir e devolver bens, enviá-los para manutenção ou dar baixa;
- consultar os bens que estão no nome de cada usuário;
- acompanhar o histórico de movimentações;
- identificar produtos com estoque baixo;
- oferecer ao cliente uma área própria para consultar os seus bens.

**Público-alvo:** empresas de pequeno, médio e grande porte, órgãos públicos,
escolas e instituições, almoxarifados e departamentos administrativos.

## 4. Metodologia ágil: Scrum e Kanban

- **Scrum** organiza o trabalho em sprints e define as prioridades a partir do
  Product Backlog.
- **Kanban** mostra o andamento das tarefas nas colunas:
  **Backlog → A fazer → Em desenvolvimento → Em testes → Concluído**.
- **Git flow simplificado:** cada entrega é feita na branch `dev`. Depois de
  revisada, entra na `main` por pull request e é publicada na Vercel.

## 5. Product Backlog

| Código | Funcionalidade | Prioridade | Situação |
|---|---|---|---|
| PB01 | Criar identidade da Software House | Alta | ✅ Concluído |
| PB02 | Criar protótipo do sistema | Alta | ✅ Concluído |
| PB03 | Cadastrar usuários | Alta | ✅ Concluído: o administrador cria a conta, define a função e ativa ou desativa usuários pelo painel |
| PB04 | Cadastrar produtos e bens | Alta | ✅ Concluído |
| PB05 | Registrar entradas e saídas | Alta | ✅ Concluído |
| PB06 | Cautelar bem para usuário | Alta | ✅ Concluído |
| PB07 | Registrar devolução de bem | Alta | ✅ Concluído |
| PB08 | Consultar bens por usuário | Alta | ✅ Concluído (painel e área do cliente) |
| PB09 | Exibir estoque baixo | Média | ✅ Concluído |
| PB10 | Consultar histórico de movimentações | Média | ✅ Concluído |
| PB11 | Criar dashboard | Média | ✅ Concluído |
| PB12 | Realizar testes e documentar | Alta | ✅ Concluído (seções 21 e 22) |
| PB13 | Modelar banco de dados | Alta | ✅ Concluído (seção 15) |
| PB14 | Desenvolver autenticação | Crítica | ✅ Concluído (seção 18) |
| PB15 | Testes de integração | Crítica | ✅ Automatizados contra o Supabase real + roteiro manual (seção 21.2) |
| PB16 | Testes de usabilidade | Crítica | ✅ Roteiro, métricas e questionário SUS (seção 21.3) |
| PB18 | Pesquisar patrimônios | Média | ✅ Concluído |
| PB19 | Gestão de usuários e permissões | Alta | ✅ Concluído |
| PB20 | Senha provisória, troca no primeiro acesso e reset pelo admin | Crítica | ✅ Concluído |
| PB17 | Publicar online | Alta | ✅ Concluído (Vercel) |

## 6. Sprint Backlog e evolução

O histórico do Git comprova cada etapa.

| Sprint | Período | Objetivo | Entregas |
|---|---|---|---|
| **Sprint 1 · Planejamento** | set/2026 (02 a 18) | Fundação | Identidade, problema, público-alvo, requisitos, protótipo no Figma, criação do repositório. |
| **Sprint 2 · MVP visual (N1)** | set/2026 (25) | Aplicação navegável | Código estrutural do StockFlow, páginas INFOTEC, contato, suporte, documentação institucional, portal do cliente com dados simulados (LocalStorage). |
| **Sprint 3 · Módulos** | nov/2026 (27) | Funcionalidades | Gestão de produtos, entradas e saídas, alertas de estoque mínimo, histórico, indicadores no dashboard, validação, acessibilidade e responsividade. |
| **Sprint 4 · Produto funcional (N2)** | 30/nov a 04/dez/2026 | Banco, autenticação e deploy | Integração com Supabase (PostgreSQL, Auth, Storage), RLS, triggers, caixa de entrada comercial, perfil automático no cadastro, erros em português, gestão de usuários e funções, pesquisa de patrimônios, segurança de perfis, senha provisória com troca obrigatória, **módulo de manutenção e edição/exclusão de patrimônios** (Macsuel), **central de suporte na área do cliente e painel de chamados do administrador** (Yasmin), **tela de filtros de equipamentos** e **chamados completos** (telefone, patrimônio, impacto, prazo, observação e histórico) trazidos da versão SQLite da `main`, testes de regras e de integração, deploy na Vercel. |

## 7. Requisitos funcionais

| Código | Requisito |
|---|---|
| RF01 | O sistema deverá permitir cadastrar usuários. |
| RF02 | O sistema deverá permitir cadastrar produtos e bens patrimoniais. |
| RF03 | O sistema deverá permitir registrar entradas e saídas de produtos. |
| RF04 | O sistema deverá permitir cautelar um bem para um usuário cadastrado. |
| RF05 | O sistema deverá registrar a data e o responsável pela cautela. |
| RF06 | O sistema deverá permitir registrar a devolução de um bem. |
| RF07 | O sistema deverá permitir transferir um bem para outro usuário autorizado. |
| RF08 | O sistema deverá permitir consultar todos os bens vinculados a um usuário. |
| RF09 | O sistema deverá exibir a situação atual de cada bem. |
| RF10 | O sistema deverá registrar o histórico de cautelas, devoluções e transferências. |
| RF11 | O sistema deverá permitir pesquisar bens por número de patrimônio ou descrição. |
| RF12 | O sistema deverá exibir produtos com estoque abaixo do mínimo. |
| RF13 | O sistema deverá apresentar um painel com informações do estoque e dos bens. |

## 8. Requisitos não funcionais

| Código | Requisito |
|---|---|
| RNF01 | O sistema deverá funcionar em navegadores web. |
| RNF02 | A aplicação deverá possuir interface responsiva. |
| RNF03 | O sistema deverá apresentar linguagem simples e telas organizadas. |
| RNF04 | O acesso às funções internas deverá exigir autenticação. |
| RNF05 | Os dados deverão ser validados antes do cadastro. |
| RNF06 | O sistema deverá preservar o histórico das movimentações. |
| RNF07 | O projeto deverá utilizar controle de versão no GitHub. |
| RNF08 | A aplicação deverá ser organizada para facilitar manutenção e expansão. |

## 9. Regras de negócio

| Código | Regra |
|---|---|
| RN01 | Cada usuário deverá possuir um cadastro único. |
| RN02 | Cada bem patrimonial deverá possuir um número de patrimônio único. |
| RN03 | Um bem poderá estar cautelado para apenas um usuário por vez. |
| RN04 | Somente usuários cadastrados e ativos poderão receber bens cautelados. |
| RN05 | Um bem indisponível, baixado ou em manutenção não poderá ser cautelado. |
| RN06 | Toda cautela deverá registrar usuário, bem, data e responsável pelo lançamento. |
| RN07 | Um bem somente poderá ser cautelado novamente após ser devolvido ou transferido. |
| RN08 | A devolução deverá alterar a situação do bem para "Disponível", salvo quando houver necessidade de manutenção. |
| RN09 | Toda transferência deverá registrar o usuário anterior e o novo usuário responsável. |
| RN10 | O sistema não deverá apagar o histórico de cautelas, devoluções e transferências. |
| RN11 | A saída de produtos não poderá ser maior que a quantidade disponível. |
| RN12 | Itens abaixo ou iguais ao estoque mínimo deverão ser classificados como estoque baixo. |

## 10. Histórias de usuário e critérios de aceitação

**HU01 · Cautelar um bem**
> Como responsável pelo patrimônio, quero cautelar um bem para um usuário
> cadastrado, para controlar quem está responsável por cada item.

Critérios de aceitação:
- [x] O usuário consegue selecionar um bem disponível.
- [x] O usuário consegue selecionar um usuário cadastrado.
- [x] O sistema registra a data da cautela.
- [x] O sistema altera a situação do bem para "Cautelado".
- [x] O bem aparece na lista de bens do usuário.
- [x] O sistema impede a cautela de um bem já cautelado.

**HU02 · Consultar bens de um usuário**
> Como responsável pelo patrimônio, quero consultar os bens vinculados a um
> usuário, para saber quais itens estão em seu nome.

Critérios de aceitação:
- [x] O sistema exibe os bens vinculados a cada pessoa.
- [x] A consulta mostra número de patrimônio, descrição, data e situação.
- [x] O sistema informa quando o usuário não possui bens cautelados.
- [x] É possível pesquisar pelo nome do responsável na lista de patrimônios.

**HU03 · Área do cliente**
> Como cliente, quero entrar com meu login e ver só os meus patrimônios e
> movimentações, para acompanhar o que está sob minha responsabilidade.

Critérios de aceitação:
- [x] O cliente entra com e-mail e senha.
- [x] O cliente vê apenas os bens e movimentações ligados a ele (garantido no banco por RLS).
- [x] Um administrador que entra pela área do cliente é levado ao painel.

**HU04 · Controle de estoque**
> Como operador, quero registrar entradas e saídas, para manter o saldo de
> produtos correto.

Critérios de aceitação:
- [x] Uma entrada soma ao saldo, e uma saída subtrai.
- [x] Uma saída maior que o saldo é recusada.
- [x] Produtos com saldo abaixo ou igual ao mínimo aparecem como "Estoque baixo".

**HU05 · Gestão de usuários**
> Como administrador, quero cadastrar contas e definir a função de cada pessoa,
> para controlar quem acessa o quê.

Critérios de aceitação:
- [x] O administrador cadastra nome, departamento, matrícula, e-mail, senha inicial e função.
- [x] O administrador troca a função (cliente, operador, administrador) de outra conta.
- [x] O administrador desativa e reativa contas. Uma conta desativada não entra no sistema e não recebe bens.
- [x] O administrador exclui contas de vez; os bens da pessoa voltam a ficar disponíveis e o histórico antigo é mantido.
- [x] O operador não consegue cadastrar usuários nem alterar funções (bloqueado na tela e no banco).
- [x] O administrador não consegue rebaixar nem desativar a própria conta.

**HU06 · Senha provisória e troca no primeiro acesso**
> Como administrador, quero criar a conta com uma senha provisória e resetá-la
> quando a pessoa esquecer, e como usuário, quero criar minha própria senha no
> primeiro acesso, para que só eu conheça a minha senha.

Critérios de aceitação:
- [x] A conta nova é criada com a senha provisória (padrão `123456`).
- [x] No primeiro login com a senha provisória, abre a janela "Crie sua senha", e o sistema só é liberado depois da troca.
- [x] A nova senha precisa ter 6 caracteres ou mais, ser confirmada e ser diferente de `123456`.
- [x] Quem clica em "Sair" na janela tem a sessão encerrada.
- [x] O administrador usa "Resetar senha" para definir uma nova senha provisória, e a troca volta a ser exigida no próximo acesso.
- [x] Só o administrador consegue resetar senhas (verificado no banco).

## 11. Protótipo e telas

O protótipo foi feito no **Figma**:
[StockFlow web interface](https://www.figma.com/make/IZcm6AmFR2OD0CvWAif1tA/StockFlow-web-interface-design?p=f&fullscreen=1).

Telas implementadas:

| Tela | Arquivo |
|---|---|
| Site institucional INFOTEC | [`pages/infotec.html`](../pages/infotec.html) |
| Apresentação do StockFlow + login do administrador | [`pages/index.html`](../pages/index.html) |
| Dashboard, patrimônios (com pesquisa, edição e exclusão), cadastro de patrimônio, manutenção, filtros de equipamentos, usuários (com gestão de funções e reset de senha), cadastro de usuário, estoque, movimentações, caixa de entrada comercial, suporte (atendimento de chamados) | [`pages/index.html`](../pages/index.html) (telas internas) |
| Área do cliente (login, visão geral, meus patrimônios, minhas movimentações, central de suporte) | [`pages/cliente.html`](../pages/cliente.html) |
| Endereço antigo do suporte (redireciona para a área do cliente) | [`pages/Indexsup.html`](../pages/Indexsup.html) |
| Contato e contratação | [`pages/infotec-contato.html`](../pages/infotec-contato.html) |
| Portal de documentação institucional | [`docs/documentacao.html`](documentacao.html) |

## 12. Arquitetura inicial (N1)

Na N1, a aplicação era um MVP com **dados simulados**:

```text
Usuário → Navegador → Interface (HTML/CSS) → Regras (JavaScript) → Dados simulados (LocalStorage / data.js)
```

O arquivo [`assets/js/data.js`](../assets/js/data.js) ainda guarda os dados de
demonstração, usados como reserva quando o banco não está configurado.

---

# PARTE 2 · N2: PRODUTO FUNCIONAL

## 13. Stack tecnológica

| Camada | Tecnologia | Uso no projeto |
|---|---|---|
| Front-end | **HTML5, CSS3, JavaScript** (sem framework) + Google Fonts (DM Sans, Manrope) | Telas, responsividade (menu em gaveta no celular), validação e lógica de interface |
| Cliente do banco | **supabase-js v2** (pela CDN jsDelivr) | Chamadas à API REST e à autenticação |
| Back-end (BaaS) | **Supabase** (API REST via **PostgREST**) | API REST automática, autenticação e armazenamento de arquivos |
| Banco de dados | **PostgreSQL** (no Supabase) | Tabelas, chaves, *constraints*, RLS e triggers em PL/pgSQL |
| Autenticação | **Supabase Auth** | Login com e-mail e senha, token JWT e sessão |
| Arquivos | **Supabase Storage** | Bucket privado `support-attachments` |
| Testes | **Node.js** (`node:test`) | 32 testes unitários (formulários, regras, senha, filtros, manutenção, desativar e excluir) e testes de integração com o Supabase real |
| CI | **GitHub Actions** | Roda os testes a cada push |
| Hospedagem | **Vercel** | Publicação do site estático a partir da branch `main` |
| Ferramentas | Git, GitHub, VS Code, Figma, Supabase CLI, Mermaid, Markdown | Versionamento, edição, protótipo, migrations e diagramas da documentação |

**Comparação com a lista da disciplina:**

| Lista da disciplina | No projeto | Justificativa |
|---|---|---|
| HTML5, CSS3, JavaScript | ✅ usados | Base de todo o front-end. |
| Bootstrap | Não usado | CSS próprio, responsivo, com identidade visual única e sem dependência extra. |
| PHP Laravel, Next.js, C#, Streamlit | Não usados | O **Supabase** fornece um back-end pronto (BaaS) com API REST e autenticação. As regras ficam no banco (triggers e RLS), o que dispensa um servidor próprio. |
| MVC | Separação em camadas equivalente | *View* = `pages/*.html`; *Controller* = `app.js` e `client-portal.js`; *Model* e acesso a dados = `supabase-service.js` + banco. |
| APIs REST | ✅ consumidas | API REST do Supabase (PostgREST) e API de autenticação. |
| Supabase | ✅ banco oficial | PostgreSQL, Auth e Storage. |
| Firebase, SQLite | Não usados | O Supabase substitui os dois. Uma versão anterior com Flask e SQLite foi substituída na Sprint 4. |
| Git, GitHub, Figma | ✅ usados | Versionamento e protótipo. |
| Docker | Não usado | Não há servidor próprio para empacotar. |

## 14. Arquitetura final (N2)

```text
                 ┌──────────────────────────────────────┐
 Navegador ────► │ Vercel (site estático)               │
                 │ pages/*.html + assets/css + assets/js│
                 └──────────────────┬───────────────────┘
                                    │ supabase-js (HTTPS + JSON)
                                    │ chave pública + token JWT do usuário
                                    ▼
                 ┌──────────────────────────────────────┐
                 │ Supabase                             │
                 │  ├─ Auth ......... login e sessão    │
                 │  ├─ PostgREST .... API REST          │
                 │  ├─ PostgreSQL ... tabelas + RLS     │
                 │  │                 + triggers        │
                 │  └─ Storage ...... anexos (privado)  │
                 └──────────────────────────────────────┘
```

**Camadas no código:**

| Camada | Arquivos | Responsabilidade |
|---|---|---|
| Apresentação (*View*) | `pages/*.html`, `assets/css/*` | Telas e estilos |
| Controle (*Controller*) | `assets/js/app.js`, `client-portal.js`, `support-admin.js`, `password-change.js`, `mobile-menu.js`, `infotec-contact.js` | Eventos, validação de formulário, navegação e renderização |
| Acesso a dados (*Model/Service*) | `assets/js/supabase-service.js`, `supabase-client.js` | Todas as chamadas ao banco e à autenticação, com tradução de erros |
| Regras de negócio e segurança | `supabase/migrations/*.sql` | Constraints, triggers, RLS e auditoria |

## 15. Modelagem do banco de dados

O banco está versionado em migrations:

| Migration | Conteúdo |
|---|---|
| [`2026112801_stockflow_schema.sql`](../supabase/migrations/2026112801_stockflow_schema.sql) | Tipos, 11 tabelas, RLS, triggers, auditoria, índices e bucket |
| [`2026120201_contact_requests_staff_read.sql`](../supabase/migrations/2026120201_contact_requests_staff_read.sql) | Leitura da caixa comercial só pela equipe |
| [`2026120202_client_portal_read.sql`](../supabase/migrations/2026120202_client_portal_read.sql) | Regras da área do cliente |
| [`2026120401_handle_new_user.sql`](../supabase/migrations/2026120401_handle_new_user.sql) | Criação automática de perfil no cadastro |
| [`2026120402_admin_manages_profiles.sql`](../supabase/migrations/2026120402_admin_manages_profiles.sql) | Função `is_admin()`: só o administrador altera perfis e funções; auditoria gravada apenas pelo trigger |
| [`2026120403_password_change.sql`](../supabase/migrations/2026120403_password_change.sql) | Coluna `must_change_password`, função `clear_password_change_flag()` (o próprio usuário) e `admin_reset_password()` (só o admin, com hash bcrypt) |
| [`2026120501_asset_maintenances.sql`](../supabase/migrations/2026120501_asset_maintenances.sql) | Tabela `asset_maintenances`, enum `maintenance_status`, funções `open_asset_maintenance()` e `update_asset_maintenance_status()`, proteção do status "Manutenção" e uma única manutenção aberta por patrimônio |
| [`2026120502_rename_asset_condition_ruim.sql`](../supabase/migrations/2026120502_rename_asset_condition_ruim.sql) | Estado de conservação "Necessita manutenção" passa a se chamar "Ruim" |
| [`2026120503_support_requests_portal.sql`](../supabase/migrations/2026120503_support_requests_portal.sql) | Status do painel de suporte (Aceita, Recusada, Concluída) e trigger que vincula o chamado ao cliente logado (`requester_id`) |
| [`2026120504_support_ticket_details.sql`](../supabase/migrations/2026120504_support_ticket_details.sql) | Detalhes do chamado (telefone, ramal, forma de contato, patrimônio, impacto, prazo, observação, responsável), tabela `support_request_history` e triggers do histórico |
| [`2026120601_admin_controle_total.sql`](../supabase/migrations/2026120601_admin_controle_total.sql) | Funções `admin_delete_user()` e `admin_delete_asset()` (só admin); referências a usuário excluído passam a `on delete set null`; libera contas criadas pelo admin que ficaram presas na confirmação de e-mail |

Os dados de demonstração estão em [`supabase/seed.sql`](../supabase/seed.sql).
Os scripts de verificação são [`verify.sql`](../supabase/verify.sql),
[`final-check.sql`](../supabase/final-check.sql) e [`test.sql`](../supabase/test.sql).

### 15.1 Diagrama entidade-relacionamento (MER)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 (id)"
    DEPARTMENTS ||--o{ PROFILES : "lota"
    ASSET_CATEGORIES ||--o{ ASSETS : "classifica"
    PROFILES ||--o{ ASSETS : "responsável"
    ASSETS ||--o{ ASSET_MOVEMENTS : "histórico"
    ASSETS ||--o{ ASSET_MAINTENANCES : "manutenções"
    PROFILES ||--o{ ASSET_MAINTENANCES : "aberta por / responsável anterior"
    PROFILES ||--o{ ASSET_MOVEMENTS : "de / para / registrado por"
    STOCK_CATEGORIES ||--o{ STOCK_ITEMS : "classifica"
    STOCK_ITEMS ||--o{ STOCK_MOVEMENTS : "histórico"
    PROFILES ||--o{ STOCK_MOVEMENTS : "registrado por"
    PROFILES ||--o{ SUPPORT_REQUESTS : "solicitante (opcional) / atendente"
    SUPPORT_REQUESTS ||--o{ SUPPORT_REQUEST_HISTORY : "histórico"
    PROFILES ||--o{ SUPPORT_REQUEST_HISTORY : "alterado por"
    PROFILES ||--o{ AUDIT_LOGS : "autor"

    PROFILES {
        uuid id PK "= auth.users.id"
        text name
        text registration UK "matrícula"
        app_role role "admin | operator | client"
        uuid department_id FK
        boolean active
        boolean must_change_password "senha provisória"
    }
    DEPARTMENTS {
        uuid id PK
        text name UK
    }
    ASSET_CATEGORIES {
        uuid id PK
        text name UK
    }
    ASSETS {
        uuid id PK
        text code UK "número de patrimônio"
        text description
        uuid category_id FK
        uuid responsible_id FK
        asset_status status
        asset_condition condition
        date registered_at
    }
    ASSET_MOVEMENTS {
        uuid id PK
        uuid asset_id FK
        asset_movement_action action
        uuid from_responsible_id FK
        uuid to_responsible_id FK
        uuid registered_by FK
        date movement_date
        text notes
    }
    ASSET_MAINTENANCES {
        uuid id PK
        uuid asset_id FK
        asset_status previous_status "Disponível | Cautelado"
        uuid previous_responsible_id FK
        text problem_description
        maintenance_status status
        date opened_at
        date completed_at
        uuid opened_by FK
    }
    STOCK_CATEGORIES {
        uuid id PK
        text name UK
    }
    STOCK_ITEMS {
        uuid id PK
        text name UK
        uuid category_id FK
        int quantity "CHECK >= 0"
        int minimum "CHECK >= 0"
    }
    STOCK_MOVEMENTS {
        uuid id PK
        uuid stock_item_id FK
        stock_movement_type type "Entrada | Saída"
        int quantity "CHECK > 0"
        uuid registered_by FK
        date movement_date
    }
    SUPPORT_REQUESTS {
        uuid id PK
        text protocol UK
        text name
        text email
        text category
        text priority
        text subject
        text message
        text attachment_name
        request_status status
        uuid requester_id FK
        text phone
        text asset_code "tombo relacionado"
        text impact
        date due_date "prazo"
        text staff_note "observação da equipe"
        uuid assignee_id FK
    }
    SUPPORT_REQUEST_HISTORY {
        uuid id PK
        uuid request_id FK
        request_status status
        text note
        date due_date
        uuid changed_by FK
    }
    CONTACT_REQUESTS {
        uuid id PK
        text protocol UK
        text name
        text email
        text service
        text budget
        text message
        boolean terms_accepted
    }
    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        text entity
        uuid entity_id
        text action "INSERT | UPDATE | DELETE"
        jsonb old_value
        jsonb new_value
    }
```

### 15.2 Tipos enumerados

| Tipo | Valores |
|---|---|
| `app_role` | `admin`, `operator`, `client` |
| `asset_status` | Disponível, Cautelado, Manutenção, Baixado |
| `asset_condition` | Bom, Regular, Ruim |
| `asset_movement_action` | Cautela, Transferência, Devolução, Manutenção, Baixa |
| `stock_movement_type` | Entrada, Saída |
| `request_status` | Aberta, Aceita, Recusada, Em andamento, Concluída, Resolvida, Cancelada |
| `maintenance_status` | Em espera, Em manutenção, Concluído |

### 15.3 Triggers (regras de negócio no banco)

| Trigger | Quando | O que faz | Regras |
|---|---|---|---|
| `asset_movement_apply` → `apply_asset_movement()` | antes de inserir em `asset_movements` | Valida a ação e atualiza status e responsável do bem. Trava a linha com `FOR UPDATE`. | RN03, RN05, RN07, RN08, RN09 |
| `stock_movement_apply` → `apply_stock_movement()` | antes de inserir em `stock_movements` | Soma ou subtrai do saldo e recusa saída maior que o saldo. Trava a linha com `FOR UPDATE`. | RN11 |
| `*_audit` → `write_audit_log()` | depois de inserir, alterar ou excluir em 7 tabelas | Grava autor, ação, valor antigo e novo (JSONB) em `audit_logs`. | RN10, RNF06 |
| `*_updated_at` → `handle_updated_at()` | antes de alterar | Atualiza `updated_at` | — |
| `on_auth_user_created` → `handle_new_user()` | depois de criar usuário no Auth | Cria o perfil, sempre com papel `client` | RN01 |
| `open_asset_maintenance()` (RPC) | ao encaminhar um bem | Abre a manutenção, guarda status e responsável anteriores e muda o bem para "Manutenção" | RN05 |
| `update_asset_maintenance_status()` (RPC) | ao mudar o andamento | Ao concluir, devolve o bem ao status e responsável anteriores, preservando o histórico | RN08, RN10 |
| `assets_protect_maintenance_status` | antes de alterar `assets` | Impede mudar à mão o status de um bem em manutenção | RN05 |
| `support_requests_set_requester` | antes de inserir em `support_requests` | Grava `requester_id = auth.uid()` para o cliente ver o próprio chamado | RNF04 |
| `support_requests_protect_staff_fields` | antes de inserir em `support_requests` | Cliente não consegue preencher prazo, observação nem atendente | RNF04 |
| `support_requests_set_assignee` | antes de alterar `support_requests` | Quem da equipe atualiza o chamado vira o atendente | — |
| `support_requests_history` → `log_support_request_history()` | depois de inserir ou alterar | Grava no histórico a abertura e cada mudança de status, prazo ou observação | RN10 |

### 15.4 Integridade

- **Chaves únicas:** `assets.code` (RN02), `profiles.registration` (RN01), `stock_items.name`, protocolos.
- **CHECK:** `quantity >= 0`, `minimum >= 0` e `stock_movements.quantity > 0`.
- **Chaves estrangeiras** em todas as relações. `profiles` é apagado junto com o usuário do Auth (`on delete cascade`).
- **13 índices** para as consultas mais usadas: código, status, responsável, datas e auditoria.

## 16. API REST

O projeto **consome a API REST** gerada automaticamente pelo Supabase
(PostgREST) sobre as tabelas do PostgreSQL, além da API de autenticação. Toda
chamada passa por [`assets/js/supabase-service.js`](../assets/js/supabase-service.js).

| Operação no serviço | Método HTTP e rota equivalentes |
|---|---|
| `signIn` | `POST /auth/v1/token?grant_type=password` |
| `signOut` | `POST /auth/v1/logout` |
| `listAssets` | `GET /rest/v1/assets?select=...` |
| `createAsset` | `POST /rest/v1/assets` |
| `updateAsset` / `deleteAsset` | `PATCH` / `DELETE /rest/v1/assets?id=eq...` |
| `listMaintenances` | `GET /rest/v1/asset_maintenances` |
| `openAssetMaintenance` | `POST /rest/v1/rpc/open_asset_maintenance` |
| `updateAssetMaintenanceStatus` | `POST /rest/v1/rpc/update_asset_maintenance_status` |
| `createAssetMovement` | `POST /rest/v1/asset_movements` |
| `listStockItems` / `createStockItem` | `GET` / `POST /rest/v1/stock_items` |
| `updateStockItem` | `PATCH /rest/v1/stock_items?name=eq...` |
| `deleteStockItem` | `DELETE /rest/v1/stock_items?name=eq...` |
| `createStockMovement` | `POST /rest/v1/stock_movements` |
| `listProfiles` / `updateProfile` | `GET` / `PATCH /rest/v1/profiles` |
| `createUserAccount` | `POST /auth/v1/signup` + `PATCH /rest/v1/profiles` |
| `changeOwnPassword` | `PUT /auth/v1/user` + `POST /rest/v1/rpc/clear_password_change_flag` |
| `adminResetPassword` | `POST /rest/v1/rpc/admin_reset_password` |
| `listAuditLogs` | `GET /rest/v1/audit_logs` |
| `createSupportRequest` / `createContactRequest` | `POST /rest/v1/support_requests` / `contact_requests` |
| `uploadSupportAttachment` | `POST /storage/v1/object/support-attachments/...` |
| `listMySupportRequests` / `listSupportRequestsForStaff` | `GET /rest/v1/support_requests` (a RLS filtra o que cada um vê) |
| `updateSupportRequest` (status, prazo, observação) | `PATCH /rest/v1/support_requests?id=eq...` |
| Histórico do chamado | `GET /rest/v1/support_requests?select=...,support_request_history(...)` (embutido) |

Toda requisição leva a chave pública (`apikey`) e, quando há login, o token
JWT do usuário (`Authorization: Bearer ...`). O PostgreSQL aplica a RLS com
base nesse token.

## 17. CRUD por entidade

| Entidade | Criar | Consultar | Atualizar | Excluir |
|---|---|---|---|---|
| Produtos de estoque (`stock_items`) | ✅ | ✅ | ✅ | ✅ |
| Movimentações de estoque | ✅ | ✅ | — (histórico imutável, RN10) | — (histórico imutável, RN10) |
| Patrimônios (`assets`) | ✅ | ✅ | ✅ edição dos dados (modal "Editar") e status/responsável por movimentação | ✅ **Desativar** (baixa, reversível com Reativar) ou **Excluir**: o operador só exclui bem sem histórico; o admin exclui qualquer bem, junto com as movimentações e manutenções dele (fica registrado em `audit_logs`) |
| Manutenções (`asset_maintenances`) | ✅ encaminhar | ✅ tela "Manutenção" com filtros e histórico | ✅ andamento: Em espera → Em manutenção → Concluído | — (histórico preservado, RN10) |
| Movimentações de patrimônio | ✅ | ✅ | — (RN10) | — (RN10) |
| Usuários e perfis (`profiles`) | ✅ pelo painel (admin) | ✅ | ✅ função e status, pelo painel (admin) | ✅ **Desativar** (`active = false`, reversível) ou **Excluir** (admin): apaga login e perfil, devolve os bens da pessoa e mantém o histórico antigo sem o nome |
| Suporte (`support_requests`) | ✅ cliente logado, com telefone, patrimônio relacionado e impacto | ✅ cliente vê os próprios, com prazo, retorno da equipe e histórico; equipe vê todos, com filtro por status | ✅ equipe: status (Aceita, Recusada, Em andamento, Concluída), prazo e observação; histórico gravado pelo banco | — (histórico preservado, RN10) |
| Contato comercial (`contact_requests`) | ✅ (público) | ✅ (equipe) | ✅ status (equipe) | — |

O CRUD completo, com as quatro operações na interface e no banco, está no
**estoque**, nos **patrimônios** e nos **usuários**. Para patrimônios e usuários
há duas opções: **Desativar** (reversível, preserva tudo, recomendada pela
RN10) e **Excluir** (definitiva, só o admin, com aviso do que será apagado).
As movimentações continuam imutáveis.

## 18. Autenticação e controle de acesso

### 18.1 Fluxo

```mermaid
sequenceDiagram
    actor U as Usuário
    participant F as Front-end
    participant A as Supabase Auth
    participant DB as PostgreSQL (RLS)
    U->>F: e-mail e senha
    F->>A: signInWithPassword
    A-->>F: sessão + token JWT
    F->>DB: SELECT profiles WHERE id = auth.uid()
    DB-->>F: perfil (role, active)
    alt sem perfil, inativo ou papel inválido
        F->>A: signOut
        F-->>U: mensagem clara em português
    else admin ou operator
        F-->>U: painel StockFlow
    else client
        F-->>U: área do cliente
    end
```

### 18.2 Componentes

| Parte | Implementação | Arquivo |
|---|---|---|
| Login | `signInWithPassword` + carga do perfil | `supabase-service.js` (`signIn`) |
| Logout | `auth.signOut()` e limpeza do estado | `supabase-service.js`, `app.js` (`logoutCliente`) |
| Sessão | `persistSession` e `autoRefreshToken`. A sessão sobrevive ao recarregar a página. | `supabase-client.js` |
| Restauração da sessão | `getSessionProfile` ao abrir a página | `app.js`, `client-portal.js` |
| Rotas protegidas | O painel só abre para `admin` e `operator`. O cliente é levado a `cliente.html`, e o admin que entra lá volta ao painel. | `app.js` (`openApp`, `loginCliente`), `client-portal.js` (`openPortal`) |
| Cadastro | O administrador cria a conta no painel (`createUserAccount`). Um segundo cliente do Supabase, sem sessão, faz o `signUp`, para não derrubar a sessão do administrador. O trigger `handle_new_user` cria o perfil sempre como `client`. Depois, o administrador aplica a função escolhida, e a RLS só aceita essa alteração vinda de um admin. | `supabase-service.js`, `app.js` (`cadastrarUsuario`), migrations `2026120401` e `2026120402` |
| Gestão de acesso | Tela de usuários: trocar função, resetar senha, desativar ou reativar e excluir. Só aparece para o admin, que não pode alterar a própria conta. | `app.js` (`ligarGestaoUsuarios`) |
| Senha provisória | A conta é criada com senha provisória (padrão `123456`) e `must_change_password = true` | `supabase-service.js` (`createUserAccount`) |
| Troca obrigatória no primeiro acesso | Depois do login, se `must_change_password` estiver ligado, abre a janela "Crie sua senha" e o sistema só libera após a troca (`auth.updateUser` + `clear_password_change_flag()`). Vale para o painel e para a área do cliente. | `password-change.js`, `app.js` (`garantirSenhaDefinitiva`), `client-portal.js` |
| Reset pelo administrador | "Resetar senha" grava uma nova senha provisória com hash bcrypt direto no Supabase Auth, pela função `admin_reset_password()`, que só aceita chamadas de admin. A chave secreta nunca vai para o navegador. | migration `2026120403` |
| Autorização real | RLS no PostgreSQL com `auth.uid()` e as funções `is_staff()` e `is_admin()` | migrations |

### 18.3 Ciclo de vida da senha

```mermaid
flowchart LR
    A[Admin cria a conta<br/>senha provisória 123456] --> B[Pessoa faz login<br/>com a senha provisória]
    B --> C{must_change_password?}
    C -- sim --> D[Janela Crie sua senha]
    D -- salva --> E[Senha pessoal<br/>sistema liberado]
    D -- Sair --> F[Sessão encerrada]
    C -- não --> E
    E -. esqueceu a senha .-> G[Admin: Resetar senha<br/>nova senha provisória]
    G --> B
```

### 18.4 Perfis de acesso

| Papel | Acesso |
|---|---|
| `admin` | Painel completo, cadastro de usuários, troca de funções, ativação, desativação e exclusão (de usuários e patrimônios), auditoria e caixa de entrada |
| `operator` | Painel operacional: patrimônio, estoque e movimentações |
| `client` | Só a área do cliente, com os próprios bens e movimentações |

A função de cada conta é trocada pelo próprio painel, na tela **Usuários**. O
**primeiro administrador** precisa ser promovido uma vez no SQL Editor do Supabase:

```sql
update public.profiles p set role = 'admin'
from auth.users u
where u.id = p.id and lower(u.email) = lower('email@exemplo.com');
```

## 19. Validações e tratamento de erros

**No front-end:**
- campos obrigatórios, formatos e limites com HTML5 (`required`, `type`, `maxlength`) e `checkValidity()`;
- validação de regras antes de enviar: cautela só de bem disponível, transferência só de bem cautelado, saída menor ou igual ao saldo;
- código de patrimônio convertido para maiúsculas;
- confirmação antes de excluir.

**No banco:** enums, `CHECK`, `UNIQUE`, `NOT NULL`, chaves estrangeiras e as
exceções dos triggers ("Quantidade insuficiente em estoque", "A cautela exige
um patrimônio disponível").

**Tradução de erros** (`translateError` em `supabase-service.js`):

| Erro técnico | Mensagem ao usuário |
|---|---|
| `invalid_credentials` | E-mail ou senha inválidos. |
| `email_not_confirmed` | Confirme seu e-mail pelo link enviado antes de entrar. |
| `429` | Muitas tentativas em sequência. Aguarde alguns minutos. |
| `23505` (duplicado) | Já existe um registro com esses dados. |
| `23503` (vínculo) | Este registro está vinculado a outros dados e não pode ser alterado ou excluído. |
| `42501` / RLS | Você não tem permissão para realizar esta operação. |
| JWT expirado | Sua sessão expirou. Entre novamente. |
| Falha de rede | Sem conexão com o servidor. Verifique sua internet. |

Erros inesperados são capturados globalmente (`error` e
`unhandledrejection`), mostram um alerta amigável e são registrados no console.

## 20. Segurança

- **Só a chave pública** (*publishable*) fica no front-end, em `assets/js/supabase-config.js`. A chave `service_role` nunca entra no repositório. O `.gitignore` bloqueia `.env` e `.env.*`.
- **RLS ativa em todas as 13 tabelas.** Mesmo alterando o JavaScript no navegador, o banco recusa o que o perfil não pode fazer.
- **O papel nunca vem do cliente:** todo cadastro nasce como `client`.
- **Só o administrador altera perfis e funções** (`is_admin()`). O operador não consegue se promover. Ao bloquear uma alteração, a RLS não altera nenhuma linha, e o sistema avisa "Você não tem permissão".
- **A auditoria não pode ser forjada:** só o trigger grava em `audit_logs`, e a API só permite leitura.
- **Senhas:** quem conhece a senha definitiva é só o próprio usuário. A senha provisória é obrigatoriamente trocada no primeiro acesso, e o reset grava hash bcrypt pelo banco, sem chave secreta no navegador.
- **Contas desativadas** (`active = false`) são desconectadas no login.
- **Chamados de suporte:** o cliente só vê os próprios (RLS por `requester_id`) e não consegue preencher prazo nem observação da equipe (trigger). O bucket de anexos `support-attachments` é **privado**, com limite de 10 MB e só JPG, PNG, PDF ou DOC/DOCX.
- **Auditoria automática** de alterações em `audit_logs`.
- **Escape de HTML** (`esc()`) em tudo o que é renderizado, contra XSS.
- Funções `security definer` com `search_path` fixo.

## 21. Testes

### 21.1 Testes automatizados (unitários): 32 testes

Usam o test runner nativo do Node.js (`node:test`) e rodam automaticamente no
**GitHub Actions** a cada push
([`.github/workflows/tests.yml`](../.github/workflows/tests.yml)).

[`tests/forms.test.cjs`](../tests/forms.test.cjs), formulários públicos (contato comercial e o formulário antigo de suporte, `support.js`, hoje substituído pela central de suporte da área do cliente):

| Teste | O que verifica |
|---|---|
| Suporte envia ao Supabase | Envio remoto sem usar LocalStorage, com protocolos distintos |
| Suporte sem Supabase | Mantém o envio local como reserva |
| Contato envia ao Supabase | Envio remoto sem ler LocalStorage |
| Contato sem Supabase | Mantém o envio local como reserva |

[`tests/regras.test.cjs`](../tests/regras.test.cjs), regras de negócio do painel:

| Teste | Regra |
|---|---|
| Saldo abaixo do mínimo é estoque baixo | RN12 |
| Saldo igual ao mínimo é estoque baixo | RN12 |
| Saldo acima do mínimo é normal | RN12 |
| Pesquisa por número de patrimônio | RF11 |
| Pesquisa por descrição, sem diferenciar maiúsculas e acentos | RF11 |
| Pesquisa por responsável | RF11 |
| Pesquisa vazia devolve todos | RF11 |
| Saída maior que o saldo é recusada | RN11 |
| Só é possível cautelar patrimônio disponível | RN05 |
| Filtros: separa disponíveis, cautelados e em manutenção | Tela de filtros |
| Filtros: sem filtro devolve todos, inclusive baixados | Tela de filtros |
| Filtros: tombo completo, só os números ou sem hífen | Tela de filtros / RF11 |
| Filtros: usuário por nome (sem acento) ou matrícula | Tela de filtros / RF08 |
| Filtros: critérios combinados | Tela de filtros |

[`tests/senha.test.cjs`](../tests/senha.test.cjs), troca de senha obrigatória:

| Teste | O que verifica |
|---|---|
| Menos de 6 caracteres | Recusada |
| `123456` como senha definitiva | Recusada ("muito fácil") |
| Confirmação diferente | Recusada |
| Mais de 72 caracteres | Recusada |
| Senha válida e confirmada | Aceita |

[`tests/patrimonio-manutencao.test.cjs`](../tests/patrimonio-manutencao.test.cjs), edição de patrimônios e manutenção:

| Teste | O que verifica |
|---|---|
| Teste 1 | Edição de patrimônio grava as alterações e preserva o identificador |
| Teste 2 | Bem disponível vai para "Manutenção" e, ao concluir, volta para "Disponível" |
| Teste 3 | Ao concluir, bem cautelado volta para "Cautelado" com o mesmo responsável |
| Teste 4 | Histórico preservado ao concluir e reabrir manutenção do mesmo bem |
| Teste 5 | Impede segunda manutenção aberta e edição manual do status "Manutenção" |
| Teste 6 | Desativar bem disponível registra a baixa; Reativar volta para "Disponível" |
| Teste 7 | Não desativa bem cautelado nem reativa bem que já está ativo |
| Teste 8 | Excluir usuário devolve os bens dele (com registro de devolução) |
| Teste 9 | O admin não exclui a própria conta |

```bash
node --test tests/forms.test.cjs tests/regras.test.cjs tests/senha.test.cjs tests/patrimonio-manutencao.test.cjs
```

Resultado em 04/12/2026: **32 aprovados, 0 falhas.**

### 21.2 Testes de integração (front-end + API + banco)

**Automatizados:** [`tests/integration/supabase.integration.test.cjs`](../tests/integration/supabase.integration.test.cjs)
fala com o **Supabase real**: Auth, API REST e PostgreSQL com RLS e triggers,
pelo mesmo caminho que o navegador usa. Os dados de teste são apagados no
final.

| Teste | O que prova | Conta |
|---|---|---|
| Configuração encontrada | O site aponta para o projeto Supabase | — |
| Visitante não lê patrimônios | RLS bloqueia acesso sem login | — |
| Visitante não lê a caixa comercial | RLS bloqueia acesso sem login | — |
| Senha errada é recusada | Auth retorna 400 | — |
| Admin: perfil com função admin | Login + leitura do perfil | admin |
| Admin: estoque completo | CRUD + trigger soma a entrada + RN11 recusa a saída acima do saldo | admin |
| Cliente: perfil com função client | Login + leitura do perfil | cliente |
| Cliente não lê o estoque | RLS | cliente |
| Cliente só vê os próprios bens | RLS da área do cliente | cliente |
| Cliente não se promove a admin | RLS de perfis | cliente |
| Cliente não cadastra patrimônio | RLS de escrita | cliente |

```powershell
$env:TEST_ADMIN_EMAIL="..."; $env:TEST_ADMIN_PASSWORD="..."
$env:TEST_CLIENT_EMAIL="..."; $env:TEST_CLIENT_PASSWORD="..."
node --test tests/integration/supabase.integration.test.cjs
```

Resultado em 04/12/2026, sem contas de teste configuradas: **4 aprovados,
0 falhas e 7 pulados**. Os 7 testes com login rodam quando as variáveis
acima são definidas.

**Roteiro manual (pela interface):** exercita o caminho completo tela →
supabase-js → API REST → PostgreSQL. Roda no sistema online com uma conta
`admin` e uma conta `client`.

| ID | Cenário | Passos | Resultado esperado | Resultado |
|---|---|---|---|---|
| CT01 | Login do admin | "Explorar sistema" → e-mail e senha do admin | Abre o painel com o nome do admin | |
| CT02 | Senha errada | Login com senha inválida | "E-mail ou senha inválidos." e continua na tela de login | |
| CT03 | Login único com conta de cliente | Conta `client` em "Explorar sistema" | É levado à área do cliente | |
| CT04 | Admin na área do cliente | Conta `admin` em `cliente.html` | É levado ao painel | |
| CT05 | Sessão persistente | Login → recarregar a página (F5) | Continua logado | |
| CT06 | Logout | "Sair da conta" → recarregar | Volta para o login | |
| CT07 | Cadastrar patrimônio | Admin cadastra `PT-9001` | Aparece na lista e no Table Editor do Supabase | |
| CT08 | Código duplicado | Cadastrar `PT-9001` de novo | "Já existe um registro com esses dados." (RN02) | |
| CT09 | Cautela | Cautelar `PT-9001` para o cliente | Status "Cautelado". Registro em `asset_movements` e `audit_logs` | |
| CT10 | Cautela inválida | Cautelar de novo o mesmo bem | Recusado: "A cautela exige um patrimônio disponível." (RN05) | |
| CT11 | Cliente vê o bem | Cliente entra → "Meus patrimônios" | `PT-9001` aparece; bens de outros não aparecem | |
| CT12 | Devolução | Admin registra a devolução | Status "Disponível", e o bem some da área do cliente (RN08) | |
| CT13 | Entrada de estoque | Entrada de 10 unidades num produto | Saldo aumenta em 10 (trigger) | |
| CT14 | Saída acima do saldo | Saída maior que o saldo | Recusado: "Quantidade insuficiente em estoque" (RN11) | |
| CT15 | Editar e excluir produto | Editar o nome → excluir | Alterações refletidas no banco | |
| CT16 | Abrir chamado | Cliente → Central de suporte → preencher telefone, patrimônio e impacto → Enviar | Protocolo exibido; chamado em "Minhas solicitações" | |
| CT17 | Contato comercial | Enviar formulário de contato | Aparece na caixa de entrada do admin | |
| CT18 | Pesquisa de patrimônio | Digitar parte do código ou da descrição | A lista filtra na hora (RF11) | |
| CT19 | Cadastrar usuário | Admin → Usuários → Novo usuário (e-mail, senha, função) | Conta criada; aparece na lista com a função escolhida | |
| CT20 | Trocar função | Admin muda um usuário de Cliente para Operador | Função atualizada; no próximo login, o usuário entra no painel | |
| CT21 | Desativar usuário | Admin desativa uma conta → a conta tenta entrar | Login recusado: "Esta conta está desativada." | |
| CT22 | Operador sem permissão | Operador tenta cadastrar usuário | "Somente o administrador pode cadastrar usuários." | |
| CT23 | Primeiro acesso | Conta nova entra com `123456` | Abre "Crie sua senha"; o sistema só libera depois da troca | |
| CT24 | Nova senha fraca | Tentar salvar `123456` como nova senha | "Essa senha é muito fácil" | |
| CT25 | Login com a senha nova | Sair → entrar com a senha pessoal | Entra direto, sem pedir troca | |
| CT26 | Reset pelo admin | Admin → Resetar senha → a pessoa entra com a provisória | A troca de senha é pedida de novo | |
| CT27 | Encaminhar para manutenção | Patrimônios → Manutenção em `PT-9001` cautelado → concluir na tela Manutenção | Status vai para "Manutenção" e, ao concluir, volta para "Cautelado" com o mesmo responsável | |
| CT28 | Tela de filtros | Filtros → "Cautelados" → digitar o nome do cliente → digitar `9001` | Mostra só os bens cautelados do cliente; depois só o `PT-9001` | |
| CT29 | Atender chamado | Admin → Suporte → Atender → status "Em andamento", prazo e observação → Salvar | Cliente vê o novo status, o prazo, o retorno e o histórico | |
| CT30 | Menu no celular | Abrir o painel no celular → "☰ Menu" → escolher uma tela | A gaveta abre, a tela muda e a gaveta fecha | |
| CT31 | Desativar e reativar patrimônio | Patrimônios → Desativar em um bem disponível → Reativar | Fica "Baixado" com "Baixa" no histórico; ao reativar volta para "Disponível" | |
| CT32 | Excluir patrimônio com histórico | Admin → Patrimônios → Excluir em um bem com movimentações | Aviso com a quantidade de registros que serão apagados; após confirmar, o bem some da lista | |
| CT33 | Excluir usuário | Admin → Usuários → Excluir em um cliente com bem cautelado | Conta apagada (não entra mais); o bem volta para "Disponível" com registro de devolução | |
| CT34 | Cadastrar usuário com Gmail | Admin cadastra `nome@gmail.com` com senha provisória → a pessoa entra | Conta criada sem pedir confirmação por e-mail; troca de senha pedida no primeiro acesso | |

Para conferir no banco depois dos testes, rode
[`supabase/final-check.sql`](../supabase/final-check.sql) no SQL Editor.

### 21.3 Testes de usabilidade

**Objetivo:** verificar se usuários novos conseguem usar o sistema sem ajuda
(RNF03).

**Participantes:** 3 a 5 pessoas que não participaram do desenvolvimento.

**Roteiro de tarefas:**

| ID | Tarefa | Perfil | Sucesso quando |
|---|---|---|---|
| T1 | A partir do site INFOTEC, chegar ao login do StockFlow | admin | Chega à tela de login sem ajuda |
| T2 | Cadastrar um patrimônio novo | admin | Patrimônio aparece na lista |
| T3 | Cautelar esse patrimônio para um cliente | admin | Status "Cautelado" |
| T4 | Registrar a entrada de 5 unidades de um produto | admin | Saldo atualizado |
| T5 | Descobrir quais produtos estão com estoque baixo | admin | Aponta os itens corretos |
| T6 | Entrar como cliente e listar os próprios patrimônios | client | Vê o bem cautelado em T3 |
| T7 | Abrir um chamado de suporte | visitante | Recebe o número de protocolo |

**Métricas por tarefa:** concluiu (sim/não), tempo em segundos, número de erros
e se pediu ajuda.

**Questionário SUS** (System Usability Scale), aplicado ao final. São 10
afirmações com notas de 1 (discordo totalmente) a 5 (concordo totalmente):

1. Eu usaria este sistema com frequência.
2. Achei o sistema desnecessariamente complexo.
3. Achei o sistema fácil de usar.
4. Precisaria de ajuda técnica para usar o sistema.
5. As funções do sistema estão bem integradas.
6. O sistema tem muitas inconsistências.
7. A maioria das pessoas aprenderia a usar rapidamente.
8. Achei o sistema complicado de usar.
9. Me senti confiante usando o sistema.
10. Precisei aprender muita coisa antes de usar.

**Cálculo:** nos itens ímpares, nota − 1; nos pares, 5 − nota. Some tudo e
multiplique por 2,5. O resultado vai de 0 a 100; acima de 68 é considerado bom.

**Registro dos resultados:**

| Participante | T1 | T2 | T3 | T4 | T5 | T6 | T7 | SUS | Observações |
|---|---|---|---|---|---|---|---|---|---|
| P1 | | | | | | | | | |
| P2 | | | | | | | | | |
| P3 | | | | | | | | | |

**Problemas encontrados e melhorias:**

| Problema observado | Gravidade | Melhoria proposta |
|---|---|---|
| | | |

## 22. Deploy e execução

### 22.1 Online

- **Sistema:** https://infotec-delta.vercel.app
- **Login único:** https://infotec-delta.vercel.app/pages/index.html → "Explorar sistema". A
  função da conta decide a área: admin e operador vão para o painel; cliente
  vai para a área do usuário (`pages/cliente.html`).

A **Vercel** publica automaticamente a branch `main`, com preset `Other`, sem
build e sem variáveis de ambiente. Fluxo da equipe: commit e push na `dev` →
pull request da `dev` para a `main` → deploy automático na Vercel. O GitHub
Actions roda os testes a cada push e pull request.

### 22.2 Local

1. `git clone https://github.com/tvsinho8990-hub/INFOTEC.git` e `git checkout dev`.
2. Abrir a pasta no VS Code e iniciar `index.html` com a extensão **Live Server**. Não abra por `file://`.
3. Testes unitários: `node --test tests/forms.test.cjs tests/regras.test.cjs tests/senha.test.cjs tests/patrimonio-manutencao.test.cjs`.
4. Testes de integração: ver seção 21.2.

### 22.3 Banco

```bash
npx supabase login
npx supabase link --project-ref jnwjhnxvrixhybrnkumb
npx supabase db push --remote
```

Sem a CLI, rode as migrations **em ordem** no SQL Editor do Supabase (da `2026112801` até a `2026120601`) e finalize com `notify pgrst, 'reload schema';`.

O guia completo está em [`SUPABASE_SETUP.md`](SUPABASE_SETUP.md).

## 23. Rastreabilidade dos requisitos

| Requisito | Situação | Onde está |
|---|---|---|
| RF01 Cadastrar usuários | ✅ | `createUserAccount` + tela "Novo usuário" (admin) |
| RF02 Cadastrar produtos e bens | ✅ | `createStockItem`, `createAsset` |
| RF03 Entradas e saídas | ✅ | `createStockMovement` + trigger `apply_stock_movement` |
| RF04 Cautelar bem | ✅ | `createAssetMovement` + trigger `apply_asset_movement` |
| RF05 Data e responsável da cautela | ✅ | `movement_date`, `registered_by` |
| RF06 Devolução | ✅ | Ação "Devolução" |
| RF07 Transferência | ✅ | Ação "Transferência" |
| RF08 Bens por usuário | ✅ | Tela Filtros (campo "Usuário responsável"), tela de usuários (contagem) e área do cliente |
| RF09 Situação do bem | ✅ | `assets.status` |
| RF10 Histórico | ✅ | `asset_movements`, `stock_movements`, `audit_logs` |
| RF11 Pesquisar bens | ✅ | Pesquisa em Patrimônios (`filtrarPatrimonios`) e tela **Filtros** por situação, tombo, usuário e categoria (`filtrarEquipamentos`) |
| RF12 Estoque baixo | ✅ | Indicador "Estoque baixo" no estoque e no dashboard |
| RF13 Painel | ✅ | Dashboard |
| RNF01 Navegadores | ✅ | Aplicação web padrão |
| RNF02 Responsivo | ✅ | Media queries em `assets/css` e menu lateral em gaveta no celular (`mobile-menu.js`) |
| RNF03 Linguagem simples | ✅ | Mensagens em português; teste de usabilidade (21.3) |
| RNF04 Autenticação | ✅ | Seção 18 |
| RNF05 Validação | ✅ | Seção 19 |
| RNF06 Histórico preservado | ✅ | Movimentações sem exclusão + auditoria |
| RNF07 GitHub | ✅ | Repositório e histórico de commits |
| RNF08 Manutenção | ✅ | Camadas separadas + migrations versionadas |
| RN01 a RN11 | ✅ | Constraints e triggers (seção 15) |
| RN12 Estoque baixo (abaixo ou igual ao mínimo) | ✅ | `estaComEstoqueBaixo` (`<=`), testado em `regras.test.cjs` |
| Manutenção de patrimônios | ✅ | Tela "Manutenção", `asset_maintenances`, testado em `patrimonio-manutencao.test.cjs` |
| Central de suporte | ✅ | Área do cliente (abrir e acompanhar chamados, com histórico) + tela "Suporte" do administrador com modal "Atender" (`support-admin.js`) |
| Tela de filtros de equipamentos | ✅ | Menu Patrimônio → Filtros; cards do dashboard abrem a tela já filtrada |

## 24. Decisões de projeto e evolução futura

**Decisões tomadas** em relação ao documento da N1:

| Tema | Decisão | Motivo |
|---|---|---|
| Situação "Devolvido" | A devolução volta o bem para **"Disponível"**, e o evento fica registrado como "Devolução" no histórico | É o que manda a RN08; um status "Devolvido" separado duplicaria "Disponível" |
| Situação "Extraviado" | Registrado como **"Baixa"**, com o motivo na observação | Mantém um ciclo de vida simples: Disponível → Cautelado → Manutenção → Baixado |
| Excluir usuário ou patrimônio | Duas opções: **Desativar** (padrão, reversível) e **Excluir** (só admin) | Desativar preserva o histórico (RN10); excluir dá autonomia ao admin para remover cadastros de teste ou feitos por engano |
| Back-end | **Supabase (BaaS)** no lugar de servidor próprio (Flask/SQLite da versão anterior) | Banco gerenciado, API REST, autenticação e RLS prontos e seguros |

**Evolução futura (fora do escopo da N2):**

| Item | Como seria feito |
|---|---|
| Recuperação de senha por e-mail, sem o administrador | `resetPasswordForEmail` do Supabase Auth (hoje o reset é feito pelo administrador) |
| Situação "Extraviado" própria | Novo valor no enum `asset_status` e ação no trigger |
| Relatórios de inventário em PDF/planilha | Exportação a partir das telas de patrimônio e estoque |

---

**INFOTEC · StockFlow** · Software House iPhone-7 · 2026
