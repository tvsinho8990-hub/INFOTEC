# Checklist de produção

## Supabase

- [ ] aplicar todas as migrations de `supabase/migrations/`, em ordem, e rodar
      `notify pgrst, 'reload schema';`;
- [ ] em **Authentication → URL Configuration**, cadastrar
      `https://infotec-delta.vercel.app` em Site URL e Redirect URLs;
- [ ] em **Authentication → Sign In / Providers → Email**, deixar o cadastro
      ativado e desligar *Confirm email* (o admin cria usuários pelo painel);
- [ ] criar o primeiro administrador (SQL no README);
- [ ] convidar a equipe em **Organization settings → Team** (cada um com a
      própria conta e 2FA);
- [ ] confirmar o plano e os backups automáticos;
- [ ] confirmar que o bucket `support-attachments` está privado;
- [ ] revisar as políticas RLS de todas as tabelas;
- [ ] desativar usuários de teste antes de usar dados reais.

## Testes no site publicado

- [ ] login com perfil `admin`, `operator` e `client`;
- [ ] perfil `client` não abre o painel administrativo;
- [ ] criar usuário com senha provisória e trocar a senha no primeiro acesso;
- [ ] resetar a senha de um usuário pelo admin;
- [ ] cadastrar, editar e excluir patrimônio sem histórico;
- [ ] cautela, transferência e devolução;
- [ ] encaminhar para manutenção e concluir (o bem volta ao status anterior);
- [ ] tela Filtros: situação, tombo e usuário;
- [ ] entrada e saída de estoque (saída maior que o saldo é recusada);
- [ ] abrir chamado na área do cliente e atender pelo admin (status, prazo,
      observação e histórico);
- [ ] contato comercial chega na caixa de entrada do painel;
- [ ] sessão continua após recarregar a página; logout funciona;
- [ ] menu em gaveta funciona no celular;
- [ ] nenhum erro no Console do navegador (F12).

## Hospedagem (Vercel)

- [ ] Production Branch = `main`; preset `Other`, sem build e sem variáveis de
      ambiente;
- [ ] `https://infotec-delta.vercel.app` abre o site institucional;
- [ ] `/pages/index.html` e `/pages/cliente.html` abrem diretamente;
- [ ] `supabase-config.js` contém apenas a URL e a chave pública;
- [ ] nenhuma chave `service_role`/`secret` ou arquivo `.env` no repositório;
- [ ] testes do GitHub Actions passando na `main`.
