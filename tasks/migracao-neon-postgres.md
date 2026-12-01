# Migração de Persistência para Neon PostgreSQL - Plano Técnico de Tarefas

- **Especificação:** `specs/migracao-neon-postgres.md`
- **Status Geral:** `approved`

## Grafo de Dependências

```mermaid
graph TD
    TASK-01["TASK-01: Ambiente Local PostgreSQL e Dependências"] --> TASK-02["TASK-02: Schema Drizzle e Migrations PostgreSQL"]
    TASK-02 --> TASK-03["TASK-03: Camada server/db.ts para PostgreSQL/Neon e Retry"]
    TASK-03 --> TASK-04["TASK-04: Seed e Logs de Inicialização"]
    TASK-04 --> TASK-05["TASK-05: Testes Automatizados e Validação BDD"]
```

---

## Tarefas de Engenharia

### [TASK-01] Ambiente Local PostgreSQL e Dependências
- **Camada:** `config`
- **Status:** `approved`
- **Depende de:** `Nenhuma`
- **Definição de Conclusão (DoD):**
  - Substituir a dependência `mysql2` por `pg` e `@types/pg` em `package.json` (com lockfile atualizado).
  - Atualizar `docker-compose.yml` para substituir o serviço `mysql:8.4` por `postgres:16-alpine` (porta `5432`, usuário/senha/banco configurados, volume `postgres_data` e healthcheck via `pg_isready`), mantendo o serviço `adminer` dependente do healthcheck do Postgres.
  - Atualizar `.env.example` com o formato de `DATABASE_URL` para PostgreSQL local (`postgresql://postgres:postgres@127.0.0.1:5432/controle_financeiro`) e comentário orientando o uso de `sslmode=require` no Neon.
  - Atende parcialmente às regras `[RN-02]` e `[RN-05]`.
- **Notas de Revisão:** Nenhuma

### [TASK-02] Schema Drizzle e Migrations PostgreSQL
- **Camada:** `data_model`
- **Status:** `approved`
- **Depende de:** `TASK-01`
- **Definição de Conclusão (DoD):**
  - Reescrever `drizzle/schema.ts` utilizando `drizzle-orm/pg-core` (`pgTable`, `pgEnum`, `serial`, `integer`, `varchar`, `text`, `timestamp`), definindo os enums `roleEnum` (`["user", "admin"]`) e `transactionTypeEnum` (`["income", "expense"]`) e convertendo integralmente as 5 tabelas: `users`, `transactions`, `savingsGoals`, `savingsDeposits` e `passwordResetTokens`.
  - Preservar os nomes de colunas, valores padrão, nulabilidade, tipos inferidos (`User`, `InsertUser`, `Transaction`, `InsertTransaction`, `SavingsGoal`, `InsertSavingsGoal`, `SavingsDeposit`, `InsertSavingsDeposit`, `PasswordResetToken`, `InsertPasswordResetToken`) e todas as restrições `unique` (`users.openId`, `users.email`, `savingsGoals.userId`, `passwordResetTokens.token`).
  - Atualizar `drizzle.config.ts` para `dialect: "postgresql"`.
  - Remover as migrations SQL e metadados legados de MySQL em `drizzle/` (`0000_*.sql`..`0003_*.sql` e `drizzle/meta/*`) e gerar a nova migration inicial PostgreSQL via `drizzle-kit generate`.
  - Atende às regras `[RN-01]` e `[RN-04]`.
- **Notas de Revisão:** Nenhuma

### [TASK-03] Camada `server/db.ts` para PostgreSQL/Neon e Retry
- **Camada:** `service`
- **Status:** `approved`
- **Depende de:** `TASK-02`
- **Definição de Conclusão (DoD):**
  - Migrar `server/db.ts` de `drizzle-orm/mysql2` para `drizzle-orm/node-postgres` com `Pool` singleton de `pg`, configurado de forma compatível com Docker local (sem SSL obrigatório) e Neon em nuvem (SSL/TLS automático quando `sslmode=require` ou host `.neon.tech`), com limites conservadores de pool adequados a execução serverless.
  - Substituir `.onDuplicateKeyUpdate(...)` em `upsertUser` por `.onConflictDoUpdate({ target: users.openId, set: { ...updateSet, updatedAt: new Date() } })`.
  - Substituir `.$returningId()` por `.returning({ id: ... })` (ou `.returning()`) em `createEmailUser`, `createTransaction` e `addSavingsDeposit`.
  - Garantir atualização explícita de `updatedAt: new Date()` em todas as operações de atualização de `users` e `savingsGoals`.
  - Atualizar `isConnectionError` e `withDbRetry` para detectar erros transitórios de PostgreSQL/Neon (`ECONNREFUSED`, `ETIMEDOUT`, `EHOSTUNREACH`, `ENETUNREACH`, `57P01`, `08006`, `08001`, `08000`, `connection terminated`, `timeout`), realizar backoff exponencial e lançar mensagem amigável de PostgreSQL sem expor `DATABASE_URL` nem credenciais.
  - Confirmar que `pingDatabase()` executa `SELECT 1` corretamente sobre o driver PostgreSQL.
  - Atende às regras `[RN-02]`, `[RN-03]` e `[RN-06]`.
- **Notas de Revisão:** Nenhuma

### [TASK-04] Seed e Logs de Inicialização
- **Camada:** `service`
- **Status:** `approved`
- **Depende de:** `TASK-03`
- **Definição de Conclusão (DoD):**
  - Atualizar `server/seed.ts` para compatibilidade total com PostgreSQL (incluindo encerramento limpo do pool ao final do script e mensagens de log referenciando PostgreSQL em vez de MySQL).
  - Atualizar os logs de inicialização do `pingDatabase()` em `server/_core/index.ts` para referenciar PostgreSQL em vez de MySQL.
  - Validar que `docker compose up -d`, `npm run db:push` e `npm run db:seed` executam sem erros contra o container PostgreSQL local.
  - Atende à regra `[RN-05]` e ao Cenário 1 de BDD de `specs/migracao-neon-postgres.md`.
- **Notas de Revisão:** Nenhuma

### [TASK-05] Testes Automatizados e Validação BDD
- **Camada:** `test`
- **Status:** `approved`
- **Depende de:** `TASK-04`
- **Definição de Conclusão (DoD):**
  - Criar/atualizar testes automatizados em `server/db.retry.test.ts` (ou equivalente) validando `withDbRetry` diante de erros transitórios de PostgreSQL/Neon (recuperação após falha temporária e mensagem amigável sem vazar `DATABASE_URL` após esgotar tentativas).
  - Verificar que todas as suítes existentes (`server/auth.password.test.ts`, `server/auth.logout.test.ts`, `server/auth.reset.test.ts`, `server/finance.auth.test.ts`) passam sem regressões com `npm test`.
  - Executar `npm run check` com 0 erros de TypeScript e `npm run build` sem falhas.
  - Validar os Cenários 1, 2, 3, 4 e 5 de BDD de `specs/migracao-neon-postgres.md` (incluindo restrição de unicidade de e-mail e `pingDatabase()`).
  - Atende às regras `[RN-06]` e `[RN-07]`.
- **Notas de Revisão:** Nenhuma
