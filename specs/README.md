# Especificações de Funcionalidades (Specs)

Este diretório contém as especificações funcionais e de produto da aplicação, alinhadas rigorosamente com a skill **`spec-builder`**.

## Diretrizes Fundamentais

1. **Nomenclatura Semântica de Arquivos (Sem Prefixos Numéricos):**
   - Os arquivos devem utilizar estritamente *kebab-case* semântico: `specs/[slug].md` (ex.: `specs/autenticacao.md`).
   - Nunca utilize prefixos de etapa ou numeração (evite `01_` ou `SPEC-001-`), evitando conflitos de merge no Git e redundância.

2. **Espelhamento 1:1 com Tasks:**
   - Cada especificação em `specs/[slug].md` possui seu correspondente exato de engenharia em `tasks/[slug].md`.

3. **Entrevista Ativa & Alinhamento (*Grill-me*):**
   - Não avance diante de requisitos ambíguos. Quando necessário, faça perguntas diretas com opções recomendadas ao usuário antes de consolidar a especificação.

4. **Identificadores Estruturados:**
   - As regras de negócio devem ser rotuladas como `[RN-01]`, `[RN-02]`, etc.
   - Os critérios de aceite devem ser descritos no formato BDD/Gherkin (*Dado / Quando / Então*), cobrindo caminho feliz e fluxos de falha numerados.

## Estrutura Padrão

Para redigir uma nova especificação, utilize o arquivo [`TEMPLATE.md`](./TEMPLATE.md):
- **1. História de Usuário Refinada:** `Como... Quero... Para que...`
- **2. Dependências:** Relação com outras especificações ou indicação de independência.
- **3. Regras de Negócio e Casos de Borda:** `[RN-01]`, `[RN-02]`, limites técnicos e tratamento de falhas.
- **4. Critérios de Aceite (BDD / Gherkin):** Cenários detalhados de sucesso e erro.
- **5. Fora de Escopo (Non-goals):** Delimitação explícita do que não será abordado.
