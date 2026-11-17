# Autenticação e Gestão de Sessões - Especificação de Funcionalidade

## 1. História de Usuário Refinada
**Como** usuário do Controle Financeiro (Balanço Editorial),  
**Quero** me autenticar de forma segura por e-mail e senha, alternar entre telas de login/cadastro, redefinir minha senha em caso de perda e encerrar minha sessão com facilidade,  
**Para que** meus dados financeiros (receitas, despesas, metas e reservas) permaneçam protegidos e confidenciais.

## 2. Dependências
- Nenhuma dependência direta (funcionalidade fundamental de segurança e controle de acesso).

## 3. Regras de Negócio e Casos de Borda
- **[RN-01] Modelo de Dados e Unicidade:** Os dados do usuário residem na tabela `users` (`drizzle/schema.ts`). O campo `email` deve ser normalizado (letras minúsculas e sem espaços) e estritamente único. O identificador `openId` deve ser preenchido de forma padronizada (`email_<hash_sha256>`).
- **[RN-02] Derivação Criptográfica Segura de Senha:** A senha nunca é gravada em texto claro. O hash é gerado via `node:crypto.scryptSync` com salt criptográfico aleatório de 16 bytes (`randomBytes(16)`) e chave derivada de 64 bytes no formato `<salt>:<derivedKey>`.
- **[RN-03] Comparação em Tempo Constante (Timing-Safe):** A checagem de senha deve utilizar `crypto.timingSafeEqual` para prevenir ataques de temporização (*timing attacks*).
- **[RN-04] Políticas e Validação de Credenciais:** A senha deve ter no mínimo 6 caracteres. O nome do usuário deve ter no mínimo 2 caracteres. E-mails inválidos devem ser rejeitados imediatamente com validação via Zod.
- **[RN-05] Proteção e Omissão de Dados Sensíveis:** O campo `passwordHash` jamais deve ser retornado em procedimentos públicos da API (`publicUser`).
- **[RN-06] Gestão de Sessão via Cookies HTTP-Only:** A sessão autenticada é mantida por meio de cookie HTTP assinado (`COOKIE_NAME`) com atributos `httpOnly: true`, `sameSite: "lax"` e validade de 1 ano (`maxAge: ONE_YEAR_MS`). O cookie opera com `secure: true` em ambiente HTTPS/produção.
- **[RN-07] Proteção de Rotas Financeiras:** Procedimentos de transações e reservas (`transactions.*`, `savings.*`) utilizam `protectedProcedure`, rejeitando chamadas não autenticadas com código de erro tRPC `UNAUTHORIZED`.
- **[RN-08] Invalidação de Sessão (Logout):** O logout deve invalidar o cookie de sessão do navegador (`maxAge: -1`) e limpar imediatamente o estado em cache no cliente.
- **[RN-09] Recuperação de Senha com Token Temporário:** A solicitação de recuperação gera um token criptográfico único armazenado na tabela `passwordResetTokens` com validade estrita de 30 minutos e controle de uso único (`usedAt`).
- **[RN-10] Tratamento de Falhas e Erros Amigáveis:**
  - Tentativa de cadastro com e-mail já existente retorna erro com código `CONFLICT` e mensagem contextual.
  - Credenciais incorretas no login retornam `UNAUTHORIZED` com mensagem genérica para não revelar a existência do e-mail.
  - Token de redefinição expirado ou inexistente retorna erro `BAD_REQUEST`.

## 4. Critérios de Aceite (BDD / Gherkin)
- **Cenário 1 (Cadastro com Sucesso - Caminho Feliz):**
  - **Dado** que um novo usuário informa nome com $\ge 2$ caracteres, e-mail válido não cadastrado e senha com $\ge 6$ caracteres
  - **Quando** submeter o formulário de cadastro em `/register`
  - **Então** o usuário deve ser persistido no banco com senha em hash irreversível, o cookie de sessão assinado deve ser emitido e o usuário deve ser redirecionado para a tela principal autenticada.

- **Cenário 2 (Tentativa de Cadastro com E-mail Duplicado):**
  - **Dado** que já existe um usuário com o e-mail `"usuario@exemplo.com"`
  - **Quando** outro usuário tentar se cadastrar com o mesmo e-mail
  - **Então** a API deve responder com erro de conflito (`CONFLICT`) e uma mensagem orientando o usuário a fazer login ou recuperar a senha.

- **Cenário 3 (Login com Credenciais Válidas):**
  - **Dado** que o usuário possui conta ativa e informa e-mail e senha corretos
  - **Quando** submeter o formulário de login em `/login`
  - **Então** o sistema deve verificar o hash em tempo constante, gerar o cookie de sessão e liberar acesso às rotas protegidas.

- **Cenário 4 (Login com Credenciais Inválidas):**
  - **Dado** que o usuário informa senha incorreta ou e-mail inexistente
  - **Quando** submeter a autenticação
  - **Então** o sistema deve retornar status `UNAUTHORIZED` com mensagem genérica "E-mail ou senha incorretos".

- **Cenário 5 (Encerramento de Sessão - Logout):**
  - **Dado** que o usuário está autenticado
  - **Quando** acionar a opção "Sair" no menu de perfil
  - **Então** o cookie de sessão deve ser expirado no cliente e o usuário deve ser imediatamente redirecionado para `/login`.

- **Cenário 6 (Acesso Não Autorizado a Rotas Financeiras):**
  - **Dado** que uma requisição tRPC para `transactions.list` é disparada sem cookie de sessão
  - **Quando** a procedure for invocada
  - **Então** o middleware `protectedProcedure` deve interceptar e rejeitar a requisição com erro `UNAUTHORIZED`.

- **Cenário 7 (Fluxo Completo de Recuperação de Senha):**
  - **Dado** que o usuário solicita recuperação de senha para um e-mail válido
  - **Quando** submeter a requisição e utilizar o token gerado dentro da janela de 30 minutos em `/reset-password`
  - **Então** a senha deve ser atualizada com novo salt/hash e o token deve ser marcado com `usedAt`, impossibilitando reutilização.

## 5. Fora de Escopo (Non-goals)
- Provedores externos de OAuth (Google, GitHub, Apple) nesta versão inicial.
- Autenticação de dois fatores (2FA / TOTP / SMS).
- Gestão de múltiplos perfis por e-mail ou subcontas corporativas.
