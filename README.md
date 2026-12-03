# INFOTEC | StockFlow

Sistema web para gerenciamento de patrimônio, estoque e movimentações, desenvolvido no contexto do projeto INFOTEC.

## 1. Sobre o projeto

O StockFlow tem como objetivo facilitar o controle de bens patrimoniais e produtos em estoque, permitindo acompanhar registros, movimentações e informações administrativas.
O projeto inclui uma área do cliente separada em `pages/cliente.html`, com acesso individual aos patrimônios e movimentações associados ao perfil autenticado.

## 2. Tecnologias

- HTML5
- CSS3
- JavaScript
- Supabase (PostgreSQL, Auth e Storage)
- LocalStorage para dados de demonstração/fallback
- Google Fonts

## 3. Estrutura do projeto

```text
INFOTEC-integracao/
├── assets/
│   ├── css/
│   └── js/
├── docs/
│   └── documentacao.html
├── pages/
│   ├── index.html
│   ├── cliente.html
│   ├── infotec.html
│   ├── Indexsup.html
│   └── infotec-contato.html
├── .gitignore
├── index.html
└── README.md
```

## 4. Requisitos para utilização

- Navegador atualizado, como Google Chrome, Microsoft Edge ou Firefox.
- Conexão com a internet para carregar as fontes externas.
- Visual Studio Code é recomendado para edição dos arquivos.

A versão web atual não exige instalação de Node.js ou dependências para sua utilização básica.

## 5. Como executar localmente

1. Baixe ou clone o repositório para seu computador.
2. Abra a pasta INFOTEC-integracao.
3. Execute um servidor local, como o Live Server do Visual Studio Code.
4. Abra a URL local apresentada pelo servidor.

A página inicial redireciona para a apresentação da INFOTEC. Não abra os
arquivos usando `file://`, pois o login e os redirecionamentos dependem de uma
origem HTTP/HTTPS.

### Acessar diretamente as páginas

| Página | Caminho |
|---|---|
| Portal INFOTEC | `pages/infotec.html` |
| Aplicação StockFlow | `pages/index.html` |
| Área do cliente StockFlow | `pages/cliente.html` |
| Suporte | `pages/Indexsup.html` |
| Contato | `pages/infotec-contato.html` |
| Documentação | `docs/documentacao.html` |

### Execução com Visual Studio Code

1. Abra a pasta do projeto no Visual Studio Code.
2. Instale a extensão Live Server, caso ainda não esteja instalada.
3. Clique com o botão direito em `index.html`.
4. Selecione **Open with Live Server**.

## 6. Armazenamento de dados

A integração Supabase configurada é a fonte central dos dados e da autenticação:

- O Supabase Auth valida a sessão e o perfil de cada usuário.
- Patrimônio, estoque, movimentações e solicitações são persistidos no banco.
- Anexos de suporte ficam em bucket privado.

O `localStorage` oferece dados de demonstração/fallback para os módulos que o
suportam; esses dados não são sincronizados entre computadores. O
`sessionStorage` pode guardar informações de apresentação da sessão, mas não
autentica usuários nem substitui as políticas RLS.

Consulte [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) para configurar uma
instância. Sem Supabase, os formulários podem guardar solicitações localmente,
mas o painel autenticado e o portal do cliente não ficam disponíveis.

Evite utilizar informações pessoais ou corporativas reais em ambientes de demonstração.

## 7. Configurações e segurança

- Não compartilhe arquivos `.env` ou credenciais.
- Não publique cópias de bancos de dados ou arquivos com informações privadas.
- Preserve o arquivo `.gitignore`.
- Não apague os dados locais sem verificar previamente sua necessidade.
- Utilize contas e informações de demonstração durante testes.

## 8. Links do projeto

- **Protótipo Figma:** https://www.figma.com/make/IZcm6AmFR2OD0CvWAif1tA/StockFlow-web-interface-design?p=f&fullscreen=1
- **Aplicação Vercel:** https://stockfloww-khe521w9d-yasmingegalvaos-projects.vercel.app/
- **GitHub Pages:** https://gutomedeiross.github.io/StockFlow/

## 9. Manutenção

1. Preserve a estrutura de pastas.
2. Mantenha os caminhos dos arquivos CSS e JavaScript.
3. Faça alterações na branch de desenvolvimento.
4. Revise as modificações antes de criar um commit.
5. Execute `node --test tests/forms.test.cjs` antes de publicar.

## 10. Documentação complementar

Consulte `docs/documentacao.html` para informações institucionais, diretrizes de uso, padrões de engenharia e canais de atendimento da INFOTEC.

## 11. Estado da integração Supabase

A instância Supabase deste projeto foi configurada e validada, incluindo o
esquema, as políticas de acesso, os gatilhos, os dados iniciais e o bucket
privado de anexos. A publicação pessoal também já está ativa no GitHub Pages.

O roteiro abaixo serve para configurar ou revisar outra instância; não representa
pendências da publicação atual.

Checklist para uma nova instância:

- [ ] executar a migração atualizada no SQL Editor;
- [ ] executar o seed atualizado;
- [ ] executar `supabase/verify.sql`;
- [ ] executar `supabase/test.sql`;
- [ ] testar login, patrimônio, estoque, suporte e anexos;
- [ ] confirmar os dados em `Table Editor` e `audit_logs`;
- [ ] configurar backups no projeto Supabase;
- [ ] configurar o domínio público em Authentication;
- [ ] testar novamente após publicar em HTTPS.

## 12. Publicação no GitHub Pages

O repositório inclui o workflow [.github/workflows/pages.yml](.github/workflows/pages.yml).

Após enviar as alterações para a branch `main`:

1. Abra o repositório no GitHub.
2. Vá em **Settings → Pages**.
3. Em **Build and deployment**, selecione **GitHub Actions**.
4. Aguarde a execução do workflow **Deploy GitHub Pages**.
5. Abra a URL exibida pelo ambiente `github-pages`.

O arquivo público [supabase-config.js](assets/js/supabase-config.js) contém apenas
a URL e a chave pública do Supabase. Ele não contém `service_role` ou `secret`.

---

**Projeto INFOTEC | StockFlow**
