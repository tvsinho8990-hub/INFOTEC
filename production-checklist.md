# Checklist de produção

## Supabase

- [ ] confirmar o plano e habilitar backups automáticos;
- [ ] configurar Site URL e Redirect URLs no Authentication;
- [ ] confirmar que nenhum usuário de teste permanece ativo;
- [ ] testar login com perfil `admin`;
- [ ] testar login com perfil `operator`;
- [ ] confirmar que perfil `client` não acessa o painel administrativo;
- [ ] confirmar que o bucket `support-attachments` está privado;
- [ ] revisar as políticas RLS das tabelas públicas;
- [ ] confirmar os registros em `audit_logs`;
- [ ] confirmar os índices e o volume final dos dados.

## Frontend

- [ ] publicar por HTTPS;
- [ ] confirmar que `supabase-config.js` contém apenas URL e chave pública;
- [ ] confirmar que nenhuma chave `service_role` ou `secret` existe no repositório;
- [ ] testar login após o deploy;
- [ ] testar cadastro de patrimônio;
- [ ] testar cautela e devolução;
- [ ] testar entrada e saída de estoque;
- [ ] testar suporte e anexo;
- [ ] testar contato comercial;
- [ ] testar sessão após recarregar a página;
- [ ] testar logout;
- [ ] verificar o Console do navegador após todas as operações.

## Hospedagem

- [ ] confirmar se o deploy será feito no GitHub Pages ou na Vercel;
- [ ] publicar a raiz do repositório na hospedagem escolhida;
- [ ] confirmar que `/assets/js/supabase-config.js` está acessível;
- [ ] confirmar que `/pages/index.html` abre diretamente;
- [ ] confirmar que as rotas relativas CSS e JavaScript continuam válidas;
- [ ] testar a aplicação em HTTPS;
- [ ] configurar o domínio público no Supabase.
