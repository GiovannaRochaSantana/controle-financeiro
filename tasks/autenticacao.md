# Autenticação e Gestão de Sessões - Plano Técnico de Tarefas

- **Especificação:** `specs/autenticacao.md`
- **Status Geral:** `approved`

## Grafo de Dependências

```mermaid
graph TD
    TASK-01["TASK-01: Modelagem no Banco e Criptografia com Scrypt"] --> TASK-02["TASK-02: Procedimentos tRPC de Autenticação e Sessão"]
    TASK-02 --> TASK-03["TASK-03: Interface do Usuário — Login e Registro Editorial"]
    TASK-03 --> TASK-04["TASK-04: Roteamento Dedicado e Fluxo de Recuperação de Senha"]
```

---

## Tarefas de Engenharia

### [TASK-01] Modelagem no Banco e Criptografia com Scrypt
- **Camada:** `data_model`
- **Status:** `approved`
- **Depende de:** `Nenhuma`
- **Definição de Conclusão (DoD):**
  - Tabela `users` configurada em `drizzle/schema.ts` com colunas `id`, `openId`, `name`, `email`, `passwordHash`, `loginMethod`, `role`, `createdAt`, `updatedAt`, `lastSignedIn`.
  - Funções `hashPassword` e `verifyPassword` implementadas usando `node:crypto.scryptSync` (salt criptográfico de 16 bytes e chave derivada de 64 bytes) e `crypto.timingSafeEqual`.
  - Atende às regras `[RN-01]`, `[RN-02]`, `[RN-03]` e `[RN-04]`.
  - Testes unitários de hashing e comparação cobrindo unicidade de salt aprovados em `server/auth.password.test.ts`.
- **Notas de Revisão:** Nenhuma

### [TASK-02] Procedimentos tRPC de Autenticação e Sessão
- **Camada:** `service`
- **Status:** `approved`
- **Depende de:** `TASK-01`
- **Definição de Conclusão (DoD):**
  - Procedimentos tRPC `auth.register`, `auth.login`, `auth.me` e `auth.logout` implementados em `server/routers.ts`.
  - Sessão gerida através de cookie HTTP assinado (`COOKIE_NAME`) com `httpOnly`, `sameSite: "lax"`, `secure` em produção e validade de 1 ano.
  - Procedimentos de movimentação financeira (`transactions` e `savings`) protegidos com `protectedProcedure` retornando erro `UNAUTHORIZED` para acessos não autenticados.
  - Remoção de campos sensíveis (`passwordHash`) do retorno de usuário público em todos os endpoints, incluindo `auth.me`.
  - Atende às regras `[RN-05]`, `[RN-06]`, `[RN-07]`, `[RN-08]` e `[RN-10]`.
  - Testes unitários para logout e proteção de rotas aprovados em `server/auth.logout.test.ts` e `server/finance.auth.test.ts`.
- **Notas de Revisão:** Nenhuma

### [TASK-03] Interface do Usuário — Login e Registro Editorial
- **Camada:** `ui`
- **Status:** `approved`
- **Depende de:** `TASK-02`
- **Definição de Conclusão (DoD):**
  - Desenvolvido layout em painel dividido com estilo *Editorial Swiss Finance* (paleta verde-petróleo `#0E504C`, tipografia `DM Serif Display` nos títulos e `Manrope` nas entradas).
  - Alternância dinâmica entre formulários de Login e Cadastro.
  - Controle de visibilidade da senha (ícone de alternância mostrar/ocultar).
  - Validações em tempo real com mensagens de feedback contextual (Sonner toasts).
  - Avatar do usuário autenticado no header com opção de logout e invalidação de cache.
  - Atende aos Cenários 1, 3, 4 e 5 de BDD de `specs/autenticacao.md`.
- **Notas de Revisão:** Nenhuma

### [TASK-04] Roteamento Dedicado e Fluxo de Recuperação de Senha
- **Camada:** `api_contract`
- **Status:** `approved`
- **Depende de:** `TASK-03`
- **Definição de Conclusão (DoD):**
  - Rotas explícitas configuradas no `wouter` em `client/src/App.tsx`: `/login`, `/register`, `/reset-password`.
  - Tabela `passwordResetTokens` criada no Drizzle com expiração de 30 minutos e controle de `usedAt`.
  - Procedures `auth.requestPasswordReset`, `auth.verifyResetToken` e `auth.resetPassword` implementadas no backend.
  - Páginas `client/src/pages/Login.tsx` e `client/src/pages/ResetPassword.tsx` integradas no frontend.
  - Atende à regra `[RN-09]` e ao Cenário 7 de BDD de `specs/autenticacao.md`.
  - 8 testes automatizados aprovados em `server/auth.reset.test.ts`.
- **Notas de Revisão:** Nenhuma
