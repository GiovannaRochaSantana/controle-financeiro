# Planos Técnicos de Tarefas (Tasks)

Este diretório contém os planos técnicos de engenharia derivados das especificações em `/specs`, alinhados rigorosamente com as skills **`task-planner`**, **`spec-verifier`** e **`orchestrator`**.

## Diretrizes Fundamentais

1. **Espelhamento 1:1 e Nomenclatura Semântica:**
   - O nome do arquivo gerado espelha exatamente o *slug* da especificação correspondente: `specs/[slug].md` $\rightarrow$ `tasks/[slug].md` (ex.: `specs/autenticacao.md` $\rightarrow$ `tasks/autenticacao.md`).
   - Nunca utilize prefixos numéricos no nome do arquivo (evite `01_` ou `SPEC-001/`).

2. **Arquivo Único e Autocontido por Funcionalidade:**
   - Todas as tarefas atômicas de uma especificação residem em um único arquivo `tasks/[slug].md`, eliminando subpastas fragmentadas.
   - Qualquer desenvolvedor ou agente deve conseguir implementar a tarefa de ponta a ponta lendo este arquivo e a spec correspondente.

3. **Grafo de Dependências Explícito (DAG):**
   - Cada plano contém no topo um diagrama visual Mermaid (`graph TD`) explicitando as dependências de precedência entre as tarefas.

4. **Classificação por Camadas Arquiteturais:**
   - Cada tarefa deve pertencer a uma das camadas:
     - `config`: Configuração de ambiente, variáveis ou dependências.
     - `data_model`: Schemas de banco de dados, migrações e modelos de domínio.
     - `service`: Regras de negócio, serviços e integrações.
     - `api_contract`: Endpoints REST/tRPC, rotas e payloads.
     - `ui`: Componentes visuais, formulários e estados de tela.
     - `test`: Testes unitários, de integração ou fixtures.

5. **Ciclo de Vida e Estados Válidos (`Status`):**
   - `pending`: Tarefa ainda não iniciada.
   - `in_progress`: Tarefa em execução pelo desenvolvedor.
   - `approved`: Validada e aprovada pelo `spec-verifier`.
   - `changes_requested`: Reprovada pelo `spec-verifier` com apontamentos registrados em `Notas de Revisão`.

6. **Edição In-Place e Auditoria:**
   - O `spec-verifier` atualiza o status diretamente no arquivo `tasks/[slug].md` e registra instruções cirúrgicas no campo `Notas de Revisão` em caso de reprovação.

## Estrutura Padrão

Para criar um novo plano técnico de tarefas, utilize o arquivo [`TEMPLATE.md`](./TEMPLATE.md).
