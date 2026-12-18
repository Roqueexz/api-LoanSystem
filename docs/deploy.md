# Deploy do LoanSystem

Os dois repositórios publicam a partir de `deploy`. Faça o rollout na ordem Supabase, Render e Vercel.

## Supabase

1. Confirme que o projeto de produção está ativo e use o SQL Editor do projeto correto.
2. Na janela de deploy, execute as duas migrações de `infra/migrations`, primeiro `20261113_cofre_atividade.sql` e depois `20261113_push.sql`. Rode cada arquivo dentro de uma transação. Elas criam o histórico e as inscrições e preservam as tabelas de usuários e do saldo físico. `infra/init.sql` recria tabelas e é reservado a bancos locais descartáveis.
3. Confirme que `public.cofre_atividade` e `public.push_inscricao` existem com RLS habilitado. A conexão PostgreSQL da API precisa ter acesso a ambas. As tabelas ficam sem política de acesso direto pela Data API.

## Render

1. Configure o serviço existente para `deploy`, com build `npm run build` (o prebuild executa `npm ci --include=dev` no Render), início `npm start` e health check `/api/health`. Preserve as variáveis do banco e o segredo JWT do ambiente. Use o host, porta, usuário e banco mostrados em **Connect** no Supabase.
2. Inclua `https://interface-loan-system.vercel.app` em `FRONTEND_URL` se a variável estiver configurada no painel. Ela sobrescreve o padrão do código. Inclua domínios adicionais ou um endereço específico de preview quando necessário.
3. Para notificações, configure as chaves VAPID no Render e mantenha a API em execução durante o horário dos avisos. Use chaves estáveis para preservar as inscrições dos aparelhos.
4. Após publicar a API, confira `/api/health` e verifique, com uma conta de teste, a agenda e a leitura do histórico do cofre.

## Vercel

1. No projeto `interface-loan-system`, confirme a branch de produção `deploy`, o preset Vite, o build `npm run build` e a saída `dist`. Caso `VITE_API_URL` esteja definida, aponte para `https://api-loansystem.onrender.com`.
2. Publique a interface após a verificação da API. Confira login, cofre e navegação direta para `/calendario`. Verifique que `/sw.js` retorna JavaScript e `/manifest.webmanifest` retorna JSON.
3. No Android, use uma conta de teste para confirmar a instalação e o recebimento de um aviso real com o app fechado.
