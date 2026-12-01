# Migração de Persistência para Neon PostgreSQL - Especificação de Funcionalidade

## 1. História de Usuário Refinada
**Como** mantenedora do Controle Financeiro (Balanço Editorial),  
**Quero** migrar a camada de banco de dados de MySQL para PostgreSQL compatível com Neon Serverless, mantendo PostgreSQL em Docker para desenvolvimento local,  
**Para que** a aplicação execute de forma nativa, resiliente e escalável no ambiente serverless da Vercel com isolamento de bancos entre `dev` e `main`.

## 2. Dependências
- `specs/autenticacao.md`: Estrutura das tabelas `users` e `passwordResetTokens` e contratos de autenticação/sessão.

## 3. Regras de Negócio e Casos de Borda
- **[RN-01] Migração de Schema para PostgreSQL:** Todas as tabelas de domínio em `drizzle/schema.ts` (`users`, `transactions`, `savingsGoals`, `savingsDeposits`, `passwordResetTokens`) devem ser convertidas de `drizzle-orm/mysql-core` para `drizzle-orm/pg-core`, preservando nomes de colunas, chaves primárias autoincrementais (`serial`), tipos numéricos (`integer`), enums (`pgEnum` para `role` e `type`), valores padrão e restrições de unicidade (`users.openId`, `users.email`, `savingsGoals.userId`, `passwordResetTokens.token`).
- **[RN-02] Driver Compatível com Neon Serverless e Docker Local:** A conexão em `server/db.ts` deve ler `DATABASE_URL` e funcionar de forma transparente tanto com bancos Neon em nuvem (TLS/SSL obrigatório) quanto com o PostgreSQL local em Docker (sem exigir SSL local), reutilizando a instância/pool entre invocações para evitar esgotamento de conexões.
- **[RN-03] Adaptação de Queries de Dialeto:** Operações exclusivas de MySQL em `server/db.ts` devem ser convertidas para equivalentes idiomáticos de PostgreSQL:
  - `onDuplicateKeyUpdate` em `upsertUser` → `onConflictDoUpdate` sobre `users.openId`.
  - `.$returningId()` em `createEmailUser`, `createTransaction` e `addSavingsDeposit` → `.returning(...)`.
  - Campos `updatedAt` (antes geridos por `onUpdateNow()` do MySQL) devem ser atualizados explicitamente nas operações de escrita.
- **[RN-04] Migrations PostgreSQL Limpas:** O arquivo `drizzle.config.ts` deve usar `dialect: "postgresql"`. As migrations legadas de MySQL em `drizzle/` devem ser substituídas por migrations PostgreSQL geradas pelo Drizzle Kit, de modo que `npm run db:push` aplique o schema completo de forma determinística em qualquer banco vazio (local, Preview ou Production).
- **[RN-05] Ambiente Local em Docker PostgreSQL:** O arquivo `docker-compose.yml` e `.env.example` devem ser atualizados de MySQL para PostgreSQL 16, mantendo o desenvolvimento local independente de conexão com a nuvem e compatível com `npm run db:push` e `npm run db:seed`.
- **[RN-06] Retry e Tratamento de Erros Transitórios:** As funções `isConnectionError` e `withDbRetry` em `server/db.ts` devem reconhecer códigos e mensagens transitórias de PostgreSQL/Neon (como `ECONNREFUSED`, `ETIMEDOUT`, `57P01`, `08006`, `08001` e cold-start/wake-up do compute Neon), realizando novas tentativas com backoff e retornando erro amigável sem expor credenciais caso a indisponibilidade persista.
- **[RN-07] Paridade Funcional e de Testes:** Todos os fluxos existentes de autenticação, recuperação de senha, lançamentos (criar, listar, editar, excluir) e meta de economia (depositar, editar alvo, zerar) devem manter 100% de paridade funcional, com `npm run check` e `npm test` aprovados.

## 4. Critérios de Aceite (BDD / Gherkin)

- **Cenário 1 (Provisionamento Local com Docker PostgreSQL e Migrations):**
  - **Dado** que o container PostgreSQL definido em `docker-compose.yml` está em execução e `DATABASE_URL` aponta para ele
  - **Quando** forem executados os comandos `npm run db:push` e `npm run db:seed`
  - **Então** todas as 5 tabelas e enums são criados sem erros no PostgreSQL e os dados iniciais são inseridos corretamente.

- **Cenário 2 (Paridade das Operações CRUD e Upsert no PostgreSQL):**
  - **Dado** que a aplicação está conectada a um banco PostgreSQL migrado
  - **Quando** um usuário realiza cadastro (`createEmailUser`), login, upsert OAuth (`upsertUser`), cria/edita/exclui transações e atualiza/zera a meta de economia
  - **Então** todas as operações retornam os registros persistidos com IDs válidos e timestamps atualizados, sem erros de dialeto SQL.

- **Cenário 3 (Conexão com Banco Neon em Nuvem via SSL):**
  - **Dado** que `DATABASE_URL` aponta para uma connection string do Neon com `sslmode=require`
  - **Quando** a função `pingDatabase()` for executada
  - **Então** a consulta `SELECT 1` completa com sucesso e retorna `true`.

- **Cenário 4 (Resiliência a Cold-Start / Erro Transitório):**
  - **Dado** que o banco Neon está em suspensão (*scale-to-zero*) ou o container local acabou de iniciar
  - **Quando** uma consulta via `withDbRetry` receber erro transitório de conexão
  - **Então** o sistema deve tentar novamente automaticamente com backoff exponencial; se todas as tentativas falharem, deve lançar erro legível sem expor a string de conexão.

- **Cenário 5 (Restrições de Unicidade Preservadas):**
  - **Dado** que já existe um usuário cadastrado com o e-mail `ana@exemplo.com`
  - **Quando** uma nova tentativa de cadastro usar o mesmo e-mail
  - **Então** o PostgreSQL impede a duplicação e o endpoint `auth.register` retorna erro de conflito amigável ao usuário.

## 5. Fora de Escopo (Non-goals)
- Migração de dados históricos de uma base MySQL existente para o Neon (os ambientes Neon iniciam limpos via migrations).
- Configuração de projeto, rotas serverless e pipeline de deploy na Vercel (especificados em `specs/deploy-vercel.md`).
