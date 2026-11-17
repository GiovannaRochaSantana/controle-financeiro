# Navegação para o Dashboard - Plano Técnico de Tarefas

- **Especificação:** `specs/navegacao-dashboard.md`
- **Status Geral:** `approved`

## Grafo de Dependências

```mermaid
graph TD
    TASK-01["TASK-01: Roteamento Explícito /dashboard e Rota Raiz"] --> TASK-02["TASK-02: Navegação Pós-Autenticação e Redirecionamento"]
    TASK-02 --> TASK-03["TASK-03: Validação Estática e Testes de Aceitação"]
```

---

## Tarefas de Engenharia

### [TASK-01] Roteamento Explícito /dashboard e Rota Raiz
- **Camada:** `ui`
- **Status:** `approved`
- **Depende de:** `Nenhuma`
- **Definição de Conclusão (DoD):**
  - Adicionada rota explícita `/dashboard` em `client/src/App.tsx` protegida por `ProtectedRoute` com o componente `Home`.
  - Configurada a rota raiz `/` em `client/src/App.tsx` para redirecionar usuários autenticados para `/dashboard` e não autenticados para `/login`.
  - Tentativa de acesso direto anônimo a `/dashboard` redireciona para `/login`.
  - Atende às regras `[RN-01]`, `[RN-04]`, `[RN-06]` e aos Cenários 3 e 5 da especificação.
- **Notas de Revisão:** Nenhuma

### [TASK-02] Navegação Pós-Autenticação e Redirecionamento
- **Camada:** `ui`
- **Status:** `approved`
- **Depende de:** `TASK-01`
- **Definição de Conclusão (DoD):**
  - Atualizado `client/src/pages/Login.tsx` para redirecionar o usuário para `/dashboard` após login bem-sucedido em `auth.login`.
  - Atualizado `client/src/pages/Login.tsx` para redirecionar o usuário para `/dashboard` após cadastro bem-sucedido em `auth.register`.
  - Atualizado o hook `useEffect` em `Login.tsx` para redirecionar imediatamente para `/dashboard` se o usuário já possuir sessão ativa (`authQuery.data`).
  - Confirmado que o logout no dashboard (`Home.tsx`) redireciona o usuário para `/login`.
  - Atende às regras `[RN-02]`, `[RN-03]`, `[RN-05]`, `[RN-07]` e aos Cenários 1, 2, 4 e 6 da especificação.
- **Notas de Revisão:** Nenhuma

### [TASK-03] Validação Estática e Testes de Aceitação
- **Camada:** `test`
- **Status:** `approved`
- **Depende de:** `TASK-02`
- **Definição de Conclusão (DoD):**
  - Execução de `npm run check` com 0 erros de compilação TypeScript.
  - Execução da suíte de testes automatizados (`npm test`) com 100% de aprovação.
  - Auditoria dos 6 cenários de aceite em BDD pelo `spec-verifier`.
- **Notas de Revisão:** Nenhuma
