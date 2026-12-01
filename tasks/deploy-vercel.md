# Full Deploy na Vercel com Serviço Neon - Plano Técnico de Tarefas

- **Especificação:** `specs/deploy-vercel.md`
- **Status Geral:** `in_progress`

## Grafo de Dependências

```mermaid
graph TD
    TASK-01["TASK-01: Desacoplar Express App, Trust Proxy e /api/health"] --> TASK-02["TASK-02: Entrypoint Vercel Function (api/index.ts) e vercel.json"]
    TASK-02 --> TASK-03["TASK-03: Testes de Healthcheck/Cookies, Check e Build"]
    TASK-03 --> TASK-04["TASK-04: Conectar Projeto na Vercel, Neon Marketplace e Env Vars"]
    TASK-04 --> TASK-05["TASK-05: Deploy Preview (dev), Migrations Neon e Validação E2E"]
```

---

## Tarefas de Engenharia

### [TASK-01] Desacoplar Express App, Trust Proxy e `/api/health`
- **Camada:** `api_contract`
- **Status:** `approved`
- **Depende de:** `Nenhuma`
- **Definição de Conclusão (DoD):**
  - Criar `server/_core/app.ts` exportando `createApp()` com o app Express configurado com `app.set("trust proxy", 1)`, parsers JSON/urlencoded, `GET /api/health` (retornando HTTP `200` `{ ok: true, database: "connected" }` quando `pingDatabase()` for `true`, ou HTTP `503` `{ ok: false, database: "unavailable" }` quando `false`, sem vazar credenciais), `registerStorageProxy(app)`, `registerOAuthRoutes(app)` e `/api/trpc`.
  - Refatorar `server/_core/index.ts` para reutilizar `createApp()` mantendo 100% intacto o fluxo local (`npm run dev` com Vite e `npm start` com `serveStatic` + `listenOnAvailablePort`).
  - Atende às regras `[RN-02]`, `[RN-05]`, `[RN-07]` e `[RN-08]`.
- **Notas de Revisão:** Nenhuma

### [TASK-02] Entrypoint Vercel Function (`api/index.ts`) e `vercel.json`
- **Camada:** `config`
- **Status:** `approved`
- **Depende de:** `TASK-01`
- **Definição de Conclusão (DoD):**
  - Criar `api/index.ts` exportando a instância Express (`createApp()`) como handler Node.js compatível com Vercel Functions (sem `server.listen()`).
  - Criar `vercel.json` na raiz configurando:
    - `buildCommand`: `npm run build:client` (ou `npx vite build`)
    - `outputDirectory`: `dist/public`
    - `installCommand`: `npm install --legacy-peer-deps` (garantindo compatibilidade com peer deps de `@builder.io/vite-plugin-jsx-loc` + `vite@7` na Vercel)
    - Rewrites: `/api/(.*)` → `/api/index` e fallback SPA `/((?!api/).*)` → `/index.html` (HTTP `200` sem `404` em recarregamento direto de `/dashboard`, `/login`, `/register`, `/reset-password`).
  - Adicionar script `"build:client": "vite build"` e `"db:migrate": "drizzle-kit migrate"` em `package.json`.
  - Atende às regras `[RN-02]`, `[RN-03]`, `[RN-06]` e `[RN-08]`.
- **Notas de Revisão:** Nenhuma

### [TASK-03] Testes de Healthcheck/Cookies, Check e Build
- **Camada:** `test`
- **Status:** `approved`
- **Depende de:** `TASK-02`
- **Definição de Conclusão (DoD):**
  - Criar testes automatizados em `server/health.test.ts` validando `GET /api/health` (HTTP `200` quando o banco responde, HTTP `503` quando indisponível, sem vazar `DATABASE_URL`) e validação de `getSessionCookieOptions` com `x-forwarded-proto: https` (garantindo `httpOnly: true`, `sameSite: "lax"`, `secure: true`).
  - Executar `npm run check`, `npm test` e `npm run build` com 100% de aprovação.
  - Atende às regras `[RN-05]`, `[RN-07]`, `[RN-08]` e aos Cenários 3 e 5 de BDD.
- **Notas de Revisão:** Nenhuma

### [TASK-04] Conectar Projeto na Vercel, Neon Marketplace e Env Vars
- **Camada:** `config`
- **Status:** `in_progress`
- **Depende de:** `TASK-03`
- **Definição de Conclusão (DoD):**
  - Commitar as entregas na branch `deploy-vercel`, integrar na branch `dev` e fazer push da `dev` para `origin/dev`.
  - Conectar o repositório `GiovannaRochaSantana/controle-financeiro` na Vercel (time `giovannarochasantana4-3300`) com `main` como Production Branch e `dev` gerando deploys de Preview.
  - Configurar variáveis obrigatórias (`JWT_SECRET`, `VITE_APP_ID`) para Preview e Production na Vercel.
  - Provisionar integração nativa **Neon** via Vercel Marketplace (com isolamento entre Preview e Production) ou orientar o passo de autorização no dashboard caso o fluxo OAuth do Marketplace exija clique do usuário.
  - Atende às regras `[RN-01]`, `[RN-04]` e `[RN-05]`.
- **Notas de Revisão:** Nenhuma

### [TASK-05] Deploy Preview (`dev`), Migrations Neon e Validação E2E
- **Camada:** `test`
- **Status:** `pending`
- **Depende de:** `TASK-04`
- **Definição de Conclusão (DoD):**
  - Aplicar migrations PostgreSQL (`drizzle-kit migrate`) no banco Neon de Preview (`dev`).
  - Verificar deploy Preview da branch `dev` com status `READY` na Vercel.
  - Validar `GET /api/health` (HTTP `200`), rotas SPA (`/login`, `/dashboard` retornando `200` sem `404`) e funcionamento da API `/api/trpc` na URL `.vercel.app`.
  - Atende às regras `[RN-01]`, `[RN-03]`, `[RN-06]` e `[RN-07]`.
- **Notas de Revisão:** Nenhuma
