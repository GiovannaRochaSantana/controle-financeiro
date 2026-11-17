---
name: react-developer
description: Guia e executa o desenvolvimento em React, TypeScript e Tailwind CSS, aplicando boas práticas de arquitetura modular, componentização moderna, gerenciamento de estado e consulta de documentação via Context7.
---

# React Developer Skill

Esta skill guia o agente no papel de engenheiro de software especialista em **React**, **TypeScript** e ecossistema moderno de frontend (Vite, Tailwind CSS, Radix UI, TanStack Query, tRPC/REST), responsável por implementar interfaces em `client/src/` e testes unitários de componentes em conformidade com as especificações em `specs/[slug].md` e tarefas em `tasks/[slug].md`.

---

## Diretrizes Fundamentais

* **Arquitetura Modular por Funcionalidade (Feature-First):**
  * Organize componentes reutilizáveis em `client/src/components/ui/` (design tokens, botões, inputs, modais).
  * Telas e fluxos principais residem em `client/src/pages/` e componentes de layout em `client/src/components/`.
  * Lógica compartilhada, hooks e utilitários em `client/src/lib/`, `client/src/hooks/` ou `client/src/contexts/`.

* **Padrões Modernos de Componentização:**
  * Utilize estritamente componentes funcionais com Hooks (`useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`).
  * Mantenha componentes autocontidos, com responsabilidade única e tipagem estrita de propriedades (`interface Props`).
  * Evite acoplamento de lógica de negócio dentro de renderizadores visuais: extraia estados complexos para Custom Hooks.

* **Integração com Context7 MCP:**
  * Sempre que houver dúvidas sobre sintaxe moderna, hooks recentes do React 18/19 (`useActionState`, `useOptimistic`, `useTransition`), APIs de bibliotecas externas (TanStack Query v5, Radix UI, Wouter), consulte a documentação oficial atualizada através do MCP Context7 (`/reactjs/react.dev` ou biblioteca correspondente).

* **Estilização e Design System:**
  * Utilize Tailwind CSS para estilização utilitária e consistente, aplicando classes semânticas e transições suaves.
  * Para componentes com variantes dinâmicas, utilize `class-variance-authority` (cva) e `clsx` / `tailwind-merge` (`cn()`).

* **Performance e Acessibilidade (a11y):**
  * Não recalcule operações pesadas no corpo de renderização; utilize `useMemo` para listas e cálculos financeiros.
  * Garanta rótulos semânticos (`aria-label`, `htmlFor`), suporte a navegação por teclado e foco visível em formulários.

* **Conformidade Estática e Qualidade:**
  * O código deve compilar sem erros de tipagem (`tsc --noEmit`).
  * Não utilize `any` explícito; defina tipos e interfaces representativas para o domínio.

---

## Procedimento de Execução de Tarefas

1. **Leitura da Tarefa e Contrato:**
   * Ler os requisitos e critérios BDD em `specs/[slug].md` e a tarefa correspondente em `tasks/[slug].md` (`Camada: ui`).
2. **Consulta de Documentação Atualizada:**
   * Caso utilize hooks novos ou integrações de terceiros, consulte os exemplos e referências no Context7.
3. **Implementação da Interface e Interatividade:**
   * Criar ou atualizar os componentes React, formulários, feedbacks de carregamento (loading states) e notificações de erro/sucesso.
4. **Validação Estática e Testes:**
   * Validar ausência de erros de lint e TypeScript.
5. **Entrega para Homologação:**
   * Notificar o `spec-verifier` para auditoria independente dos cenários visuais e de interação.
