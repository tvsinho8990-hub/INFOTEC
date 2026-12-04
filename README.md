# INFOTEC
# StockFlow - Software House iPhone-7

**Problema:** Dificuldade no controle de bens patrimoniais, estoque e movimentações.
**Público-alvo:** Empresas que precisam rastrear equipamentos, materiais e responsáveis.

[![Deploy GitHub Pages](https://github.com/tvsinho8990-hub/INFOTEC/actions/workflows/pages.yml/badge.svg?branch=dev)](https://github.com/tvsinho8990-hub/INFOTEC/actions/workflows/pages.yml)

### 🔗 Links do Projeto

* **🌐 Sistema online (GitHub Pages):** https://tvsinho8990-hub.github.io/INFOTEC/
* **Painel StockFlow (admin):** https://tvsinho8990-hub.github.io/INFOTEC/pages/index.html
* **Área do cliente:** https://tvsinho8990-hub.github.io/INFOTEC/pages/cliente.html
* **Suporte:** https://tvsinho8990-hub.github.io/INFOTEC/pages/Indexsup.html
* **Protótipo (Figma):** https://www.figma.com/make/IZcm6AmFR2OD0CvWAif1tA/StockFlow-web-interface-design?p=f&fullscreen=1

## Stack Tecnológica

### Front-end

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

### Back-end (BaaS)

![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Supabase Auth](https://img.shields.io/badge/Supabase_Auth-1F1F1F?style=for-the-badge&logo=supabase&logoColor=3FCF8E)
![Supabase Storage](https://img.shields.io/badge/Supabase_Storage-1F1F1F?style=for-the-badge&logo=supabase&logoColor=3FCF8E)

### Banco de dados

![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Row Level Security](https://img.shields.io/badge/RLS-Row_Level_Security-336791?style=for-the-badge&logo=postgresql&logoColor=white)

### Hospedagem e deploy

![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)

### Versionamento e ferramentas

![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)
![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)
![VS Code](https://img.shields.io/badge/VS_Code-007ACC?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-testes-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Supabase CLI](https://img.shields.io/badge/Supabase_CLI-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)

---

## Sobre o projeto

O StockFlow é um sistema web para controle de bens patrimoniais, estoque e
movimentações, desenvolvido no contexto do projeto INFOTEC.

- **Painel administrativo** (`pages/index.html`): patrimônios, cautelas,
  transferências, devoluções, manutenção, baixa, estoque, auditoria e caixa de
  entrada comercial. Acesso para perfis `admin` e `operator`.
- **Área do cliente** (`pages/cliente.html`): cada cliente vê apenas os
  patrimônios e movimentações ligados ao próprio perfil.
- **Suporte e contato** (`pages/Indexsup.html`, `pages/infotec-contato.html`):
  formulários públicos com protocolo e anexos em bucket privado.

## Arquitetura

```text
Navegador (HTML/CSS/JS estático no GitHub Pages)
        │  supabase-js + chave pública (publishable)
        ▼
Supabase
 ├── Auth ........ login por e-mail e senha
 ├── PostgreSQL .. tabelas + RLS (cada perfil só acessa o que pode)
 ├── Triggers .... estoque, movimentações, auditoria e criação de perfil
 └── Storage ..... bucket privado support-attachments
```

Não existe servidor próprio: as regras de acesso ficam no banco (RLS). O site
usa somente a chave **pública**; a chave `service_role`/`secret` nunca vai para
o código.

### Perfis de acesso

| Papel | Acesso |
|---|---|
| `admin` | Painel completo, gestão de usuários e auditoria |
| `operator` | Painel operacional (patrimônio, estoque, movimentações) |
| `client` | Somente a área do cliente com os próprios dados |

Todo usuário criado no Supabase Auth recebe automaticamente um perfil `client`
(trigger `handle_new_user`). Para promover a admin:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where u.id = p.id and lower(u.email) = lower('email@exemplo.com');
```

## Estrutura do projeto

```text
INFOTEC/
├── .github/workflows/pages.yml   # deploy automático no GitHub Pages
├── assets/
│   ├── css/
│   └── js/
│       ├── supabase-config.js    # URL + chave pública do Supabase
│       ├── supabase-client.js
│       ├── supabase-service.js   # todas as chamadas ao banco
│       ├── app.js                # painel administrativo
│       └── client-portal.js      # área do cliente
├── docs/                         # documentação e guia do Supabase
├── pages/                        # telas do sistema
├── supabase/
│   ├── migrations/               # schema versionado do banco
│   └── seed.sql                  # dados de demonstração
├── tests/forms.test.cjs
└── index.html
```

## Como rodar localmente

1. Clone o repositório e entre na branch `dev`:
   ```bash
   git clone https://github.com/tvsinho8990-hub/INFOTEC.git
   cd INFOTEC
   git checkout dev
   ```
2. Abra a pasta no VS Code e rode `index.html` com a extensão **Live Server**.

Não abra os arquivos por `file://`: o login depende de uma origem HTTP/HTTPS.
O site local já usa o mesmo banco Supabase do ambiente online.

### Testes

```bash
node --test tests/forms.test.cjs
```

## Como subir online (deploy)

O deploy é automático pelo **GitHub Actions**: todo `git push` nas branches
`dev` ou `main` roda os testes e publica o site no GitHub Pages.

```bash
git add .
git commit -m "descrição da mudança"
git push origin dev
```

Em 1 a 2 minutos a nova versão aparece em
https://tvsinho8990-hub.github.io/INFOTEC/. O andamento fica na aba
**Actions** do repositório.

> Configuração única (já feita): **Settings → Pages → Build and deployment →
> Source: GitHub Actions**.

### Mudanças no banco de dados

Alterações de tabelas, políticas e triggers são feitas por migrations em
`supabase/migrations/` e aplicadas com o Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref jnwjhnxvrixhybrnkumb
npx supabase db push --remote
```

Guia completo: [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

## Segurança

- Nunca publique a chave `service_role`/`secret` nem arquivos `.env`.
- O arquivo `supabase-config.js` contém apenas a URL e a chave pública.
- As permissões são garantidas pelas políticas RLS no banco, não pelo front-end.
- Use contas e dados de demonstração em testes e troque senhas fracas antes de
  usar o sistema com dados reais.

## Documentação complementar

- [docs/documentacao.html](docs/documentacao.html): informações institucionais e padrões da INFOTEC.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): arquitetura do sistema.
- [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md): configuração do banco.

---

**Projeto INFOTEC | StockFlow**
