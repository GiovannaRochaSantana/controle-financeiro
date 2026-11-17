# Navegação para o Dashboard - Especificação de Funcionalidade

## 1. História de Usuário Refinada
**Como** usuário do Controle Financeiro (Balanço Editorial),  
**Quero** ser direcionado de forma automática e transparente para a rota explícita `/dashboard` imediatamente após efetuar login ou cadastro,  
**Para que** eu tenha acesso direto ao painel com meus indicadores, saldo e gráficos em uma URL semântica e protegida.

## 2. Dependências
- `specs/autenticacao.md`: Sistema de Autenticação e Gestão de Sessões (procedimentos `auth.login`, `auth.register`, `auth.me` e cookies HTTP-only).

## 3. Regras de Negócio e Casos de Borda
- **[RN-01] Rota Explícita do Dashboard:** A aplicação deve disponibilizar a rota explícita `/dashboard` no roteador do cliente (`wouter`), protegida pelo componente `ProtectedRoute`.
- **[RN-02] Redirecionamento Pós-Login:** Após a validação das credenciais e resposta de sucesso de `auth.login`, o cliente deve invalidar o cache da sessão e redirecionar imediatamente o usuário para `/dashboard`.
- **[RN-03] Redirecionamento Pós-Registro:** Após a criação de conta com sucesso em `auth.register`, o cliente deve emitir feedback de sucesso e redirecionar imediatamente para `/dashboard`.
- **[RN-04] Proteção contra Acesso Anônimo:** Qualquer tentativa de acessar `/dashboard` sem sessão ativa (`auth.me` nulo) deve ser interceptada e redirecionada para `/login`.
- **[RN-05] Redirecionamento de Usuário Já Autenticado:** Se um usuário com sessão ativa acessar `/login` ou `/register`, a aplicação deve redirecioná-lo automaticamente para `/dashboard`.
- **[RN-06] Rota Raiz (/):** A rota raiz `/` deve atuar como redirecionador canônico: enviando usuários autenticados para `/dashboard` e usuários anônimos para `/login`.
- **[RN-07] Encerramento de Sessão no Dashboard:** Ao acionar o botão de logout no cabeçalho do `/dashboard`, o cookie de sessão deve ser invalidado e a navegação deve conduzir imediatamente o usuário para `/login`.

## 4. Critérios de Aceite (BDD / Gherkin)

- **Cenário 1 (Login com Sucesso e Navegação para o Dashboard):**
  - **Dado** que o usuário está na página `/login` e informa credenciais válidas
  - **Quando** submeter o formulário de login
  - **Então** o cookie de sessão é gerado, uma notificação de sucesso é exibida e o navegador navega para a URL `/dashboard`, exibindo o painel financeiro.

- **Cenário 2 (Cadastro com Sucesso e Navegação para o Dashboard):**
  - **Dado** que o usuário está na página `/register` e preenche dados cadastrais válidos
  - **Quando** submeter o formulário de criação de conta
  - **Então** a conta é criada, o cookie de sessão é gerado e o navegador redireciona diretamente para `/dashboard`.

- **Cenário 3 (Acesso Direto ao Dashboard sem Autenticação):**
  - **Dado** que o usuário não possui sessão ativa (cookie ausente ou inválido)
  - **Quando** tentar acessar a URL `/dashboard` diretamente
  - **Então** o componente `ProtectedRoute` deve interceptar a requisição e redirecionar para `/login`.

- **Cenário 4 (Usuário Autenticado Acessando Telas de Login/Registro):**
  - **Dado** que o usuário já possui sessão ativa confirmada por `auth.me`
  - **Quando** navegar para `/login` ou `/register`
  - **Então** o formulário não deve ser exibido e o usuário deve ser redirecionado imediatamente para `/dashboard`.

- **Cenário 5 (Comportamento da Rota Raiz):**
  - **Dado** que um usuário autenticado acessa a URL raiz `/`
  - **Quando** a página carregar
  - **Então** ele deve ser direcionado para `/dashboard`.
  - **Dado** que um usuário anônimo acessa a URL raiz `/`
  - **Quando** a página carregar
  - **Então** ele deve ser direcionado para `/login`.

- **Cenário 6 (Logout a Partir do Dashboard):**
  - **Dado** que o usuário está visualizando a tela `/dashboard`
  - **Quando** clicar no avatar de perfil e confirmar a saída
  - **Então** a sessão deve ser encerrada, o cache invalidado e a rota deve mudar para `/login`.

## 5. Fora de Escopo (Non-goals)
- Parâmetros complexos de redirecionamento dinâmico (`?redirect_to=...`) nesta etapa.
- Telas intermediárias de boas-vindas (*onboarding / walkthrough*) antes do primeiro acesso ao dashboard.
