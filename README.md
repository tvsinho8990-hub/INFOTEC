# StockFlow · INFOTEC

> Sistema web de controle de patrimônio, estoque e movimentações, desenvolvido
> pela **Software House iPhone-7** no projeto INFOTEC.

[![Testes automatizados](https://github.com/tvsinho8990-hub/INFOTEC/actions/workflows/tests.yml/badge.svg?branch=dev)](https://github.com/tvsinho8990-hub/INFOTEC/actions/workflows/tests.yml)
[![Vercel](https://img.shields.io/badge/online-infotec--delta.vercel.app-000000?logo=vercel)](https://infotec-delta.vercel.app)

**Problema:** empresas têm dificuldade em saber onde estão seus bens, quem é o
responsável por cada um e quanto há em estoque.
**Público-alvo:** empresas que precisam rastrear equipamentos, materiais e
responsáveis.

## Sumário

- [Links do projeto](#links-do-projeto)
- [Stack tecnológica](#stack-tecnológica)
- [Como o sistema funciona](#como-o-sistema-funciona)
- [Arquitetura](#arquitetura)
- [Perfis de acesso](#perfis-de-acesso)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como rodar localmente](#como-rodar-localmente)
- [Como subir online (deploy)](#como-subir-online-deploy)
- [Banco de dados e migrations](#banco-de-dados-e-migrations)
- [Como contribuir](#como-contribuir)
- [Segurança](#segurança)
- [Documentação complementar](#documentação-complementar)

## Links do projeto

**🚀 Sistema online (Vercel):** https://infotec-delta.vercel.app

| Página | Link |
|---|---|
| 🌐 Site institucional INFOTEC | [infotec-delta.vercel.app](https://infotec-delta.vercel.app/) |
| 🔑 StockFlow: login único (botão "Explorar sistema") | [pages/index.html#login](https://infotec-delta.vercel.app/pages/index.html#login) |
| 🛠️ StockFlow: painel (admin e operador) | [pages/index.html](https://infotec-delta.vercel.app/pages/index.html) |
| 👤 StockFlow: área do usuário (cliente) | [pages/cliente.html](https://infotec-delta.vercel.app/pages/cliente.html) |
| 🎧 Central de suporte (dentro da área do cliente, com login) | [pages/cliente.html](https://infotec-delta.vercel.app/pages/cliente.html) |
| 💼 Contato comercial | [pages/infotec-contato.html](https://infotec-delta.vercel.app/pages/infotec-contato.html) |
| 🎨 Protótipo (Figma) | [StockFlow web interface](https://www.figma.com/make/IZcm6AmFR2OD0CvWAif1tA/StockFlow-web-interface-design?p=f&fullscreen=1) |

Navegação: **StockFlow → "Explorar sistema" → e-mail e senha**. O login é
um só: o sistema lê a função da conta e abre o painel (admin e operador) ou a
área do usuário (cliente).

## Stack tecnológica

### Front-end

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![supabase-js](https://img.shields.io/badge/supabase--js_v2-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![jsDelivr](https://img.shields.io/badge/jsDelivr_CDN-E84D3D?style=for-the-badge&logo=jsdelivr&logoColor=white)
![Google Fonts](https://img.shields.io/badge/Google_Fonts-4285F4?style=for-the-badge&logo=googlefonts&logoColor=white)

HTML, CSS e JavaScript puros (sem framework), com o cliente `supabase-js` carregado
pela CDN jsDelivr e as fontes DM Sans e Manrope do Google Fonts.

### Back-end (BaaS)

![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Supabase Auth](https://img.shields.io/badge/Supabase_Auth-1F1F1F?style=for-the-badge&logo=supabase&logoColor=3FCF8E)
![Supabase Storage](https://img.shields.io/badge/Supabase_Storage-1F1F1F?style=for-the-badge&logo=supabase&logoColor=3FCF8E)
![PostgREST](https://img.shields.io/badge/API_REST-PostgREST-0B5394?style=for-the-badge)

O Supabase gera a **API REST** (PostgREST) sobre as tabelas; o **Auth** cuida do
login e o **Storage** guarda os anexos do suporte. Não há servidor próprio.

### Banco de dados

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Row Level Security](https://img.shields.io/badge/RLS-Row_Level_Security-336791?style=for-the-badge&logo=postgresql&logoColor=white)
![PL/pgSQL](https://img.shields.io/badge/PL%2FpgSQL-triggers-336791?style=for-the-badge&logo=postgresql&logoColor=white)

Regras de negócio em **triggers e funções PL/pgSQL** (estoque, cautelas,
manutenção, histórico de chamados, auditoria) e permissões por **RLS**.

### Hospedagem e deploy

![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

### Versionamento e ferramentas

![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![VS Code](https://img.shields.io/badge/VS_Code-007ACC?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Supabase CLI](https://img.shields.io/badge/Supabase_CLI-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

### Testes, design e documentação

![node:test](https://img.shields.io/badge/node%3Atest-testes_unitários_e_integração-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Figma](https://img.shields.io/badge/Figma-protótipo-F24E1E?style=for-the-badge&logo=figma&logoColor=white)
![Mermaid](https://img.shields.io/badge/Mermaid-diagramas-FF3670?style=for-the-badge&logo=mermaid&logoColor=white)
![Markdown](https://img.shields.io/badge/Markdown-documentação-000000?style=for-the-badge&logo=markdown&logoColor=white)

## Como o sistema funciona

O sistema tem quatro frentes, todas ligadas ao mesmo banco no Supabase:

1. **Site institucional** (`pages/infotec.html`): é a porta de entrada. A raiz
   do site (`index.html`) redireciona para ele.
2. **Painel StockFlow** (`pages/index.html`): o funcionário faz login e gerencia
   o dia a dia:
   - **Patrimônio:** cadastro, edição, exclusão (só de bens sem histórico) e pesquisa.
   - **Filtros:** tela que separa equipamentos disponíveis, cautelados e em
     manutenção, com busca por tombo, por usuário responsável (nome ou
     matrícula) e por categoria. Os cards do dashboard abrem essa tela.
   - **Cautela, transferência e devolução:** registra quem está com cada bem.
   - **Manutenção:** encaminha o bem, acompanha o andamento (Em espera → Em
     manutenção → Concluído) e, ao concluir, devolve o bem ao status e ao
     responsável anteriores. Uma só manutenção aberta por bem.
   - **Baixa:** retira bens de uso sem apagar o histórico.
   - **Estoque:** entradas, saídas, histórico e alerta de estoque mínimo.
   - **Auditoria:** cada operação importante fica registrada em `audit_logs`.
   - **Caixa de entrada comercial:** pedidos recebidos pelo formulário de contato.
   - **Suporte:** o administrador atende os chamados dos clientes: status
     (Aceita, Recusada, Em andamento, Concluída), prazo e observação, com
     histórico de cada mudança.
   - **Usuários:** o administrador cria contas com senha provisória, define a
     função, reseta senhas e desativa, reativa ou exclui usuários.
   - **Patrimônios:** além de editar, o bem pode ser **desativado** (baixa,
     reversível pelo botão Reativar) ou **excluído** de vez pelo admin.
3. **Área do cliente** (`pages/cliente.html`): o cliente faz login e vê apenas
   os patrimônios e movimentações ligados a ele. Também abre chamados de
   suporte (com telefone, patrimônio relacionado e impacto) e acompanha o
   status, o prazo e o retorno da equipe.
4. **Contato comercial** (`pages/infotec-contato.html`): formulário público,
   sem login, que gera um número de protocolo e cai na caixa de entrada
   comercial do painel. O suporte técnico fica na área do cliente: o link
   antigo `pages/Indexsup.html` redireciona para lá.

### Fluxo de um usuário novo

```text
Admin cria a conta no painel (Novo usuário)
  nome, e-mail, função e senha provisória 123456
        │  trigger handle_new_user cria o perfil
        ▼
Primeiro login  ──►  o sistema obriga a trocar a senha provisória
        ▼
"client"             ──►  acessa só a Área do cliente
"operator" ou "admin" ──►  acessa o Painel StockFlow
```

Se o usuário esquecer a senha, o admin usa **Resetar senha** na tela de
usuários: a conta volta a ter uma senha provisória e a troca é exigida de novo.

## Arquitetura

```text
Navegador (HTML/CSS/JS estático hospedado na Vercel)
        │  supabase-js + chave pública (publishable)
        ▼
Supabase
 ├── Auth ........ login por e-mail e senha, senha provisória e reset
 ├── API REST .... gerada pelo PostgREST sobre as tabelas
 ├── PostgreSQL .. tabelas + RLS (cada perfil só acessa o que pode)
 ├── Triggers .... estoque, cautelas, manutenção, histórico de chamados,
 │                 auditoria e criação de perfil (PL/pgSQL)
 └── Storage ..... bucket privado support-attachments
```

Não existe servidor próprio: as regras de acesso ficam no banco (RLS). O site
usa somente a chave **pública**; a chave `service_role`/`secret` nunca vai para
o código.

## Perfis de acesso

| Papel | Acesso |
|---|---|
| `admin` | Painel completo, incluindo a gestão de usuários: criar contas, definir função, resetar senha e desativar |
| `operator` | Painel operacional: patrimônio, filtros, manutenção, estoque, movimentações, suporte e caixa comercial. Vê os usuários, mas não os altera |
| `client` | Somente a área do cliente: os próprios bens, movimentações e chamados de suporte |

Toda alteração importante fica registrada pelo banco em `audit_logs`.

O **primeiro** administrador é criado assim: cadastre o usuário em
**Authentication → Users** e rode no SQL Editor do Supabase:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where u.id = p.id and lower(u.email) = lower('email@exemplo.com');
```

## Estrutura do projeto

```text
INFOTEC/
├── .github/workflows/tests.yml   # testes automáticos a cada push e pull request
├── assets/
│   ├── css/                      # estilos compartilhados
│   └── js/
│       ├── supabase-config.js    # URL + chave pública do Supabase
│       ├── supabase-client.js    # cria o cliente do Supabase
│       ├── supabase-service.js   # todas as chamadas ao banco
│       ├── data.js               # dados de demonstração (sem Supabase)
│       ├── app.js                # painel administrativo
│       ├── client-portal.js      # área do cliente
│       ├── password-change.js    # troca de senha obrigatória no primeiro acesso
│       ├── support-admin.js      # tela de chamados de suporte do administrador
│       ├── mobile-menu.js        # menu lateral em gaveta no celular
│       ├── support.js            # formulário público de suporte antigo (sem uso; o suporte está na área do cliente)
│       └── infotec-contact.js    # formulário de contato comercial
├── docs/                         # documentação completa (MD e PDF), arquitetura e guia do Supabase
├── pages/
│   ├── infotec.html              # site institucional
│   ├── index.html                # painel StockFlow (admin/operador)
│   ├── cliente.html              # área do cliente
│   ├── infotec-contato.html      # contato comercial
│   └── Indexsup.html             # redireciona para a área do cliente
├── supabase/
│   ├── migrations/               # schema versionado do banco (11 migrations)
│   ├── seed.sql                  # dados de demonstração
│   └── verify.sql                # conferência da instalação
├── tests/
│   ├── forms.test.cjs            # testes unitários dos formulários
│   ├── regras.test.cjs           # testes unitários das regras de negócio
│   ├── senha.test.cjs            # testes unitários da troca de senha
│   ├── patrimonio-manutencao.test.cjs # edição de patrimônios e manutenção
│   └── integration/              # testes de integração com o Supabase real
├── CONTRIBUTING.md               # como contribuir: branches, migrations, segurança e LGPD
└── index.html                    # redireciona para o site institucional
```

## Como rodar localmente

1. Clone o repositório e entre na branch `dev`:
   ```bash
   git clone https://github.com/tvsinho8990-hub/INFOTEC.git
   cd INFOTEC
   git checkout dev
   ```
2. Abra a pasta no VS Code e rode `index.html` com a extensão **Live Server**.

> Não abra os arquivos por `file://`: o login depende de uma origem HTTP/HTTPS.
> O site local usa o mesmo banco Supabase do ambiente online.

### Testes

```bash
# Unitários (32 testes, rodam também no GitHub Actions)
node --test tests/forms.test.cjs tests/regras.test.cjs tests/senha.test.cjs tests/patrimonio-manutencao.test.cjs

# Integração com o Supabase real (contas de teste nas variáveis de ambiente)
node --test tests/integration/supabase.integration.test.cjs
```

Detalhes e roteiros de integração e usabilidade:
[docs/DOCUMENTACAO_COMPLETA.md, seção 21](docs/DOCUMENTACAO_COMPLETA.md#21-testes).

## Como subir online (deploy)

O site oficial roda na **Vercel**, ligada a este repositório. A Vercel publica
automaticamente a branch `main` em https://infotec-delta.vercel.app.

Fluxo de trabalho da equipe:

1. Commit e push na `dev`:
   ```bash
   git status                      # confira o que mudou
   git add <arquivos alterados>    # nunca adicione .env ou chaves
   git commit -m "descrição da mudança"
   git push origin dev
   ```
2. Abrir um pull request `dev → main` no GitHub e fazer o merge.
3. A Vercel detecta a mudança na `main` e publica a nova versão em cerca de
   1 minuto.

A cada push e pull request, o **GitHub Actions** roda os testes automatizados
(aba **Actions**).

**Configuração da Vercel (já feita):** Application Preset `Other`, Root
Directory `./`, sem build command, sem install command e sem variáveis de
ambiente. O projeto é estático, e a conexão com o Supabase usa só a chave
pública de `assets/js/supabase-config.js`.

**Configuração necessária no Supabase (uma vez):**

- **Authentication → URL Configuration:** cadastrar
  `https://infotec-delta.vercel.app` em *Site URL* e em *Redirect URLs*.
- **Authentication → Sign In / Providers → Email:** deixar o cadastro de
  contas ativado e desligar *Confirm email*, para o admin criar usuários pelo
  painel.

## Banco de dados e migrations

Alterações de tabelas, políticas e triggers são feitas por migrations em
`supabase/migrations/` e aplicadas com o Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref jnwjhnxvrixhybrnkumb
npx supabase db push --remote
```

Sem a CLI, abra o **SQL Editor** do Supabase e rode cada arquivo de
`supabase/migrations/` **em ordem de nome** (de `2026112801_...` até
`2026120601_...`). No fim, rode `notify pgrst, 'reload schema';`. Todas podem
rodar de novo sem erro. Se faltar alguma, o próprio sistema mostra uma mensagem
dizendo qual migration aplicar.

Guia completo: [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

## Como contribuir

Fluxo de branches, regras do banco (migrations) e cuidados de segurança e LGPD
estão em [CONTRIBUTING.md](CONTRIBUTING.md).

## Segurança

- Nunca publique a chave `service_role`/`secret` nem arquivos `.env`.
- O arquivo `supabase-config.js` contém apenas a URL e a chave pública.
- As permissões são garantidas pelas políticas RLS no banco, não pelo front-end.
- Use contas e dados de demonstração em testes e troque senhas fracas antes de
  usar o sistema com dados reais.
- O sistema guarda dados pessoais (nome, e-mail, matrícula, telefone): siga as
  regras de LGPD do [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentação complementar

- 📘 **[docs/DOCUMENTACAO_COMPLETA.md](docs/DOCUMENTACAO_COMPLETA.md)**: documentação completa da N1 e da N2 (identidade, equipe, Scrum, backlog, requisitos, histórias, MER, API, autenticação, manutenção, filtros, suporte, segurança, testes e deploy). Versão em PDF: [docs/Documentacao_StockFlow_INFOTEC.pdf](docs/Documentacao_StockFlow_INFOTEC.pdf).
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): arquitetura do sistema.
- [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md): configuração do banco.
- [docs/documentacao.html](docs/documentacao.html): informações institucionais e padrões da INFOTEC.
- [CONTRIBUTING.md](CONTRIBUTING.md): como contribuir, migrations, segurança e LGPD.
- [production-checklist.md](production-checklist.md): checklist antes de ir para produção.

---

**Projeto INFOTEC · StockFlow** · Software House iPhone-7
