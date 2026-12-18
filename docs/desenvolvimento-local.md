# Desenvolvimento local

Use dois terminais, com o PostgreSQL local iniciado:

1. Em `api-LoanSystem`, execute `npx nodemon` (API na porta 3333).
2. Em `interface-LoanSystem`, execute `npm run dev` e abra o endereço informado pelo Vite.

O banco local existente precisa das migrações aditivas em `infra/migrations`, na ordem dos nomes. Não execute `infra/init.sql` em um banco com dados: ele apaga e recria tabelas. As migrações do cofre e das inscrições push foram aplicadas ao banco local durante a refatoração.

## Notificações

As variáveis `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` configuram o Web Push. As chaves locais foram geradas no `.env` local e não devem ser publicadas. Para outro ambiente, configure um par estável e próprio no servidor; trocar as chaves exige reinscrever os aparelhos. A inscrição é ativada pelo usuário na tela de notificações. O navegador requer HTTPS, exceto em `localhost`.

O processo da API verifica os avisos enquanto está rodando. Se o servidor estiver desligado ou suspenso no horário configurado, ele não consegue enviar o aviso nesse horário; ao voltar, verifica os avisos ainda pendentes. Antes de depender de notificações em produção, configure uma execução contínua confiável, aplique as migrações com revisão e valide em um Android real.

## Dados em produção

O Supabase não foi alterado. Antes de qualquer atualização, faça backup e revise as migrações incrementais para o esquema real e para o usuário de conexão da API. As novas tabelas têm RLS habilitado e não possuem políticas de acesso direto pela Data API; a conexão usada pela API deve ter os privilégios necessários. Não use `init.sql` no banco de produção.
