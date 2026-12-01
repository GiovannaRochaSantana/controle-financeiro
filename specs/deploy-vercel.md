# Full Deploy na Vercel com Serviço Neon - Especificação de Funcionalidade

## 1. História de Usuário Refinada
**Como** mantenedora do Controle Financeiro (Balanço Editorial),  
**Quero** publicar o frontend React/Vite e o backend Express/tRPC em um deploy full-stack na Vercel integrado ao Neon via Vercel Marketplace, com `dev` como ambiente de homologação (Preview) e `main` como produção (Production),  
**Para que** o sistema fique disponível online com banco de dados isolado por ambiente e fluxo seguro de validação antes de promover alterações para produção.

## 2. Dependências
- `specs/migracao-neon-postgres.md`: Persistência migrada para PostgreSQL compatível com Neon Serverless.
- `specs/autenticacao.md`: Gestão de sessão via cookies HTTP-only (`JWT_SECRET`) e endpoints `/api/trpc` e `/api/oauth`.
- `specs/navegacao-dashboard.md`: Roteamento SPA no cliente (`/`, `/login`, `/register`, `/reset-password`, `/dashboard`).

## 3. Regras de Negócio e Casos de Borda
- **[RN-01] Fluxo de Branches e Ambientes:** A branch `main` deve estar vinculada exclusivamente ao ambiente **Production** da Vercel. Toda nova alteração deve ser commitada e enviada para a branch `dev`, gerando deploys de **Preview** para validação antes de ser promovida para `main`.
- **[RN-02] Arquitetura Full-Stack na Vercel (Frontend Estático + Vercel Function):** O build na Vercel deve publicar os arquivos estáticos do cliente (`vite build`) na CDN e expor a aplicação Express (`/api/trpc/*`, `/api/oauth/*`, `/api/health` e proxy de storage) como Vercel Function Node.js sem chamar `server.listen()` quando executada em ambiente serverless.
- **[RN-03] Fallback de Roteamento SPA:** Qualquer requisição GET para rotas de navegação da interface (como `/login`, `/register`, `/reset-password`, `/dashboard`) que não corresponda a um arquivo estático nem comece com `/api/` deve ser servida com `/index.html` (HTTP `200`), evitando erros `404` em recarregamentos diretos.
- **[RN-04] Provisionamento e Isolamento do Neon via Vercel Marketplace:** O banco Neon deve ser provisionado nativamente pelo **Vercel Marketplace** e vinculado ao projeto, com isolamento de dados entre ambientes:
  - **Production (`main`):** branch/banco Neon exclusivo de produção.
  - **Preview (`dev`):** branch/banco Neon separado para desenvolvimento/homologação.
  - A variável `DATABASE_URL` deve ser gerenciada automaticamente pela integração em ambos os ambientes.
- **[RN-05] Variáveis de Ambiente e Segurança de Cookies em HTTPS:** As variáveis obrigatórias (`DATABASE_URL`, `JWT_SECRET`, `VITE_APP_ID` e demais segredos necessários) devem ser configuradas separadamente para Preview e Production na Vercel, nunca commitadas no Git. O servidor Express deve confiar no proxy reverso da Vercel (`trust proxy`) para que cookies de sessão sejam emitidos corretamente com `HttpOnly`, `SameSite=Lax` e `Secure` em HTTPS.
- **[RN-06] Sincronização de Schema no Deploy:** As migrations PostgreSQL do Drizzle devem ser aplicadas ao banco Neon correspondente (Preview e Production) antes de considerar o deploy pronto, garantindo ausência de erros por tabelas ou colunas faltantes.
- **[RN-07] Endpoint de Healthcheck:** A API deve expor `GET /api/health` retornando HTTP `200` com `{ ok: true, database: "connected" }` quando o Neon responder, ou HTTP `503` com `{ ok: false, database: "unavailable" }` em caso de falha de conexão (sem expor segredos ou stack traces).
- **[RN-08] Preservação do Desenvolvimento Local:** A adaptação do entrypoint para Vercel não deve alterar nem quebrar o fluxo local (`npm run dev` e `npm run build && npm start`).

## 4. Critérios de Aceite (BDD / Gherkin)

- **Cenário 1 (Deploy de Homologação a partir da branch `dev`):**
  - **Dado** que o projeto está conectado à Vercel com Neon provisionado via Marketplace e a branch `dev` foi enviada ao GitHub
  - **Quando** um novo commit é publicado na branch `dev`
  - **Então** a Vercel executa o build full-stack com sucesso, disponibiliza a URL de Preview conectada ao banco Neon de `dev` e a aplicação carrega sem erros de console ou de API.

- **Cenário 2 (Deploy de Produção e Isolamento de Dados na branch `main`):**
  - **Dado** que existem registros de teste criados no ambiente de Preview (`dev`)
  - **Quando** a branch `dev` for promovida para `main` e o deploy de Production concluir
  - **Então** o ambiente de Production é servido na URL principal conectado ao banco Neon de produção, sem misturar os dados de teste criados em `dev`.

- **Cenário 3 (Autenticação e Persistência de Sessão em HTTPS na Vercel):**
  - **Dado** que o usuário acessa a aplicação publicada na Vercel via HTTPS
  - **Quando** efetua cadastro ou login em `/login`
  - **Então** o cookie de sessão é gravado com `HttpOnly` e `Secure`, o usuário é redirecionado para `/dashboard` e permanece autenticado após recarregar a página.

- **Cenário 4 (Acesso Direto e Reload em Rotas SPA):**
  - **Dado** que a aplicação está publicada na Vercel
  - **Quando** o usuário acessa diretamente ou recarrega `/dashboard`, `/login` ou `/reset-password` no navegador
  - **Então** a Vercel responde com HTTP `200` servindo o `index.html` e o roteador client-side (`wouter`) renderiza a tela correta sem `404`.

- **Cenário 5 (Verificação de Saúde via `/api/health`):**
  - **Dado** que a Vercel Function está ativa
  - **Quando** uma requisição `GET /api/health` é feita com o banco Neon acessível
  - **Então** retorna HTTP `200` com confirmação de banco conectado.
  - **Dado** que `DATABASE_URL` está ausente ou o banco Neon está inacessível
  - **Quando** uma requisição `GET /api/health` é feita
  - **Então** retorna HTTP `503` com resposta segura sem vazar credenciais.

- **Cenário 6 (Desenvolvimento Local Inalterado):**
  - **Dado** que o ambiente local possui o PostgreSQL Docker ativo
  - **Quando** o comando `npm run dev` é executado
  - **Então** o servidor Express + Vite sobe localmente na porta configurada sem depender do runtime da Vercel.

## 5. Fora de Escopo (Non-goals)
- Configuração de domínio personalizado (DNS/SSL próprio) — nesta entrega utiliza-se o domínio padrão `.vercel.app`.
- Integração de serviço externo de e-mail (Resend/SMTP) para envio real de links de recuperação de senha.
- Workflows customizados de CI/CD em GitHub Actions (os deploys são gerenciados pela integração nativa GitHub ↔ Vercel).
