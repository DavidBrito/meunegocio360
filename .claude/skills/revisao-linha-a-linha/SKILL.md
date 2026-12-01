---
name: revisao-linha-a-linha
description: Use when the implementation of a requirement (RF-BE-NNN or RF-FE-NNN) is finished and its acceptance criteria were checked, before opening or updating its pull request, or when the user asks for a line-by-line review ("revisão linha a linha") by an agent without context.
---

# Revisão linha a linha por agente sem contexto

Dispara um agente **novo**, que não herda esta conversa, para revisar linha a linha o que a branch do requisito mudou em relação à `main`. Quem implementou fica ancorado no próprio plano; o revisor só recebe **referências** (o RF, os RNFs, os ADRs, o diff) e tira as próprias conclusões.

Esta revisão **apoia, mas não substitui** a revisão do autor exigida pelo RNF-013: o item "Código gerado por IA revisado linha a linha pelo autor" da Definição de Pronto continua aberto até o autor fazê-la.

## Passos

1. **Identifique o requisito e o diff.**
   - O ID sai do nome da branch: `feat/rf-fe-003-clientes` → `RF-FE-003`, arquivo `docs/requisitos/frontend/RF-FE-003.md` (`rf-be-*` → `docs/requisitos/backend/`). Sem ID na branch, pergunte ao usuário qual é o requisito.
   - Rode `git fetch -q origin main` e `git diff origin/main...HEAD --name-only`. Se houver mudanças não commitadas, avise o usuário: o revisor só vê o que está commitado.
   - Tire `docs/historico-de-desenvolvimento.md` da lista, mesmo que ele esteja no diff (ver "Modelo do prompt do revisor").
2. **Divida se o diff for grande.** Até 30 arquivos: um agente. Acima disso: um agente por grupo (por exemplo `shared/`, cada `features/<nome>/`, `migrations/` e docs), todos em paralelo na mesma mensagem e com o mesmo prompt, mudando só a lista de arquivos.
3. **Dispare o agente** com a ferramenta Agent (`subagent_type: "general-purpose"`, nunca `fork`) e o prompt do modelo abaixo, preenchendo só os campos entre `<>`. Avise o usuário de que ele roda em segundo plano e é demorado: num diff de cerca de 25 arquivos de frontend, levou ~30 min e ~140 mil tokens.
4. **Confira cada achado** no código antes de mostrar ao usuário: abra o `arquivo:linha` e classifique como **confirmado** ou **descartado**, com o motivo. Um achado do revisor é uma hipótese, não um fato.
5. **Apresente ao usuário** uma tabela com os achados confirmados (severidade, `arquivo:linha`, problema, sugestão), outra com os descartados e o motivo, e o quadro dos critérios de aceite. **Não corrija nada** sem a aprovação do usuário.
6. **Registre no PR**, depois que o usuário decidir, uma seção no corpo do PR:

   ```markdown
   ### Revisão por agente sem contexto
   Agente novo, sem o histórico da implementação, revisou <N> arquivos do diff contra o RF, os RNFs e os ADRs.
   | Achado | `arquivo:linha` | Decisão do autor |
   | --- | --- | --- |
   | <resumo> | <arquivo:linha> | Aceito e corrigido em <commit> / Rejeitado: <motivo> / Adiado: <pendência> |
   ```

   Se o PR ainda não existe, a seção entra no corpo quando ele for aberto. Se já existe, atualize com `gh pr edit <n> --body-file <arquivo>`, preservando o resto do corpo.

## Modelo do prompt do revisor

O prompt contém **só** o que está no modelo. Ficam de fora o plano da implementação, o resumo do que foi feito, as decisões D-xxx e o `docs/historico-de-desenvolvimento.md`: são as justificativas de quem implementou, e o revisor deve julgar o código sem elas.

```text
Você é um revisor de código sênior fazendo uma revisão LINHA A LINHA, somente leitura, no repositório /caminho/absoluto/do/repo (branch <branch>). Não edite, crie, apague nem formate arquivos; não rode git commit, push, checkout nem comandos que alterem o estado.

Requisito: <ID>. Leia por inteiro, nesta ordem:
- <caminho do RF> (inclusive o "Adendo do fork", se houver)
- docs/requisitos/GERAIS.md
- <docs/requisitos/backend/RNF-BE.md ou docs/requisitos/frontend/RNF-FE.md>
- AGENTS.md e, se o diff tocar o backend, os ADRs em docs/adr/

Arquivos a revisar (<N>): 
<lista, um por linha>

Para cada arquivo, leia o arquivo inteiro e o diff dele (`git diff origin/main...HEAD -- <arquivo>`). Leia também o código que ele chama ou que o chama quando isso for necessário para julgar uma linha. Procure: erros de lógica e casos de borda; divergência do contrato da API e dos critérios de aceite do RF; segurança e dados sensíveis (RNF-022: segredos, dados pessoais em logs, isolamento por empresa); acessibilidade (frontend); código fora do escopo do RF (regra 4 do AGENTS.md); dependência nova não listada no RF (regra 5); APIs de biblioteca que não existem na versão instalada (confira em node_modules ou no ambiente do uv).

Responda exatamente nestas três seções:

## Achados
Uma linha por achado, do mais grave ao menos grave:
| Severidade (bloqueante / importante / menor) | arquivo:linha | Categoria | Problema | Evidência (trecho ou raciocínio) | Sugestão |
Se não houver achados, escreva "Nenhum achado".

## Critérios de aceite
Cada critério do RF, um por linha: | Critério | Atendido no código / Não atendido / Não verificável lendo o código | arquivo:linha ou motivo |

## Cobertura
Cada arquivo da lista com "lido por inteiro" ou o motivo de não ter sido lido.
```

## Erros comuns

| Erro | Correção |
| --- | --- |
| Usar `fork` ou colar o resumo da implementação no prompt | Agente `general-purpose` e só o modelo acima: o revisor tem de chegar às próprias conclusões. |
| Repassar os achados ao usuário sem conferir | Abra cada `arquivo:linha`; descarte com motivo o que não se sustenta. |
| Corrigir os achados na mesma hora | Primeiro o usuário decide; correções viram commits citando o ID do RF. |
| Tratar a revisão do agente como a revisão do autor (RNF-013) | O item da Definição de Pronto continua aberto para o autor. |
| Revisar com mudanças não commitadas | Avise; o revisor compara `origin/main...HEAD`. |
