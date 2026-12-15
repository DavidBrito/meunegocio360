# Histórico de desenvolvimento

Registro do desenvolvimento assistido por IA deste fork do MeuNegocio360: **prompts usados, decisões tomadas (por quem) e pontos a repensar**. O objetivo é poder revisitar, com calma, cada escolha que pode impactar o futuro do projeto, e aprender com o próprio uso da IA (disciplina de desenvolvimento com IA).

- **Ferramenta:** Claude Code (CLI), modelo Claude Sonnet 5.5, com modo de plano (`/plan`) antes de cada requisito.
- **Autor humano:** responde pelo código (RNF-013). A IA propõe e implementa; o autor aprova, ajusta ou rejeita.
- **Fonte de verdade do comportamento:** `docs/requisitos/` (escritos para Java/Spring/MySQL). A tecnologia deste fork é adaptada pelos ADRs em [`docs/adr/`](./adr).
- **Como manter:** a cada requisito, acrescentar uma etapa (prompt, decisões, resultado) e novas decisões `D-nnn`. Não reescrever o passado: se uma decisão mudar, registrar uma nova e marcar a antiga como *substituída*.

Legenda de autoria: **[Usuário]** decisão do autor humano · **[IA]** proposta da IA aceita pelo autor (explícita ou por aprovação do plano) · **[IA, a confirmar]** escolha da IA onde o requisito é omisso, ainda sem objeção do autor.

---

## 1. Linha do tempo

| Data | Etapa | Resultado | Onde |
| --- | --- | --- | --- |
| 24/11/2026 | 0. Overview, stack e preparação | Stack definida; adaptação para Python/FastAPI + PostgreSQL | ADRs 0001–0005, README, avisos nos RF |
| 24/11/2026 | 1. RF-BE-001 — autenticação (backend) | Login, refresh rotativo, logout, `/me`, deny-by-default | PR #1 (mergeado) |
| 24/11/2026 | 2. Endurecimento de config (pós-revisão do RF-BE-001) | `APP_ENV` obrigatório; `hide_parameters` | branch `chore/endurecimento-config-e-historico` |
| 24/11/2026 | 3. RF-FE-001 — login (frontend) | Tela de login, sessão em memória, renovação single-flight | PR #2 (mergeado) |
| 24/11/2026 | 4. RF-BE-002 — empresa e perfis (backend) | Implementado, verificado e mergeado | PR #3 (chore) e PR #4 (RF-BE-002), mergeados |
| 24/11/2026 | 5. Adendo ao RF-BE-002: `GET /empresa/inativas` | Endpoint de empresas inativas (reativação), paginação compartilhada | branch `feat/rf-be-002-empresas-inativas` |
| 24/11/2026 | 6. RF-FE-002 — empresa, layout e guardas (frontend) | Implementado, verificado e mergeado | PR #5 (adendo backend) e PR #6 (frontend) |
| 24/11/2026 | 7. RF-BE-003 — clientes (backend) + checagem de collation/unaccent (ADR 0006) | Implementado, verificado e mergeado | PR #7 |
| 24/11/2026 | 8. RF-FE-003 — clientes (frontend) + testes de visibilidade, busca e validações | Implementado e verificado em Chrome headless (seção 3.9) | PR #8 |
| 01/12/2026 | 9. RF-BE-004 — fornecedores (backend) + extração do comum de clientes para `shared` | Implementado, revisado e verificado por script HTTP (seção 3.10) | PR #10 |
| 01/12/2026 | 10. RF-BE-005 — catálogo de produtos, serviços e categorias (backend) | Implementado, revisado e verificado por script HTTP (seção 3.11) | PR #11 |
| 01/12/2026 | 11. Requisitos do professor: RF-FE-006 (menu e rodapé) incorporado à documentação | `RF-FE-006.md` copiado, índices e adendo do RF-FE-002 atualizados (seção 3.12) | commit `7400389` do professor |
| 01/12/2026 | 12. RF-FE-006 — menu de navegação e rodapé (frontend) | Implementado e revisado por agente sem contexto; lint, formatação e build passam; verificação manual no navegador pendente (seção 3.12) | PR #12 (empilhado no #11) |
| 01/12/2026 | 13. RF-FE-004 — fornecedores (frontend) + extração do comum de clientes para `shared/cadastro` | Implementado e revisado por agente sem contexto; lint, formatação e build passam; verificada em Chrome headless (seção 3.13) | PR #13 |
| 01/12/2026 | 14. Ajustes da barra: logo da navbar e rótulos do menu da conta | Logo branco sólido e nítido; menu da conta com "Usuário:", "Perfil:" e "Empresa:" (seção 3.12) | PR #14 |
| 01/12/2026 | 15. RF-FE-005 — catálogo de produtos e serviços (frontend) + generalização de combobox, lista e filtros | Implementado, revisado por agente sem contexto e verificado em Chrome headless (seção 3.14) | PR #15 |
| 15/12/2026 | 16. RF-BE-007 — registro de vendas (backend) | Implementado por subagente Sonnet após plano aprovado; bug de ordem de INSERT achado só com o app rodando; 42 verificações HTTP passam; revisão por agente sem contexto (seção 3.15) | PR #17 (aberto) |
| 15/12/2026 | 17. RF-FE-007 — registro de vendas (frontend) | Implementado e revisado por agente sem contexto (1 importante e 15 menores, corrigidos); lint, formatação e build passam; **verificação manual no navegador pendente** (seção 3.16) | branch `feat/rf-fe-007-vendas` |

---

## 2. Prompts usados (literais)

Os prompts abaixo são reproduzidos como foram escritos. As menções `@arquivo` anexam o arquivo ao contexto da IA.

### P0 — Overview e preparação (modo `/plan`)
> estou iniciando um projeto de estudos baseado em uma disciplina onde perdi as primeiras aulas na qual os alunos estão implementando os requisitos não funcionais. Copiei alguns docs de requisitos, README do repo do projetos, assim como o AGENTS.md. Quero primeiro que faça um overview dos requisitos e stack nos documentos. Estou pensando em escolher uma stack mais próxima de python no backend. Me diga qual a stack definida. Como foi iniciado o meunegocio360-js? Quero preparar o terreno para seguir nas aulas.

### P1 — Confirmação da stack
> Sim, confirmo que o backend será em Python FastAPI. Leia os requisitos e me liste o que muda. Aguarde meu ok para começarmos a implementar os requisitos

### P2 — Decisões técnicas e documentação
> migrations: siga o recomendado. acesso ao banco: sincrono. Troque pelo PostgreSQL. APScheduler dentro do app. Swagger: manter na /docs eu quero que seja a principal forma de testar o backend. Atualize o README. RF precisam de algum indicativo de que existe essas mudanças. Garanta os ADRs.

### P3 — Implementar o RF-BE-001 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-BE.md Estou desenvolvendo um projeto de estudo para desenvolvimento com IA chamado de MeuNegocio360.
>
> Atue como um desenvolvedor de software sênior.
> Implemente o requisito RF-BE-001 referente à funcionalidade de autenticação, considerando as especificações gerais do projeto e específicas da funcionalidade em questão.

### P4 — PR do RF-BE-001 e regra de branches
> Abre o PR, eu sou o DavidBrito. Faça os ajustes necessários. Lembrando que os requisitos precisam ser desenvolvidos em branchs e não devem sumir no merge.

### P5 — Revisão e impacto
> Quais itens eu especificamente preciso revisar?

> qual impacto desses dois ajustes? A versão atual do back está funcional?

### P6 — Implementar o RF-FE-001 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-FE.md
>
> Atue como desenvolvedor de software sênior. Faça a limpeza do módulo react, removendo os arquivos do template vite. Para o favicon, use a imagem @assets/icone_meunegocio360.png.
>
> Implemente o requisito RF-FE-001, considerando as especificações gerais do projeto e específicas dessa funcionalidade. No formulário da tela de login, use a imagem @assets/logo_meunegocio360_v2_sem_fundo.png localizado acima dos campos de entrada. Explique as modificações aplicadas com referências à documentação de requisitos e liste 3 testes manuais a serem realizados no navegador que atendam os critérios de aceitação especificados..

*(Nota: o caminho `backend/RNF-FE.md` digitado no prompt não existe; o arquivo correto é `frontend/RNF-FE.md`. A IA localizou o correto.)*

### P7 — Fechamento do RF-FE-001
> Ok, pode fechar a FE-001 no repositório

> passo a passo para os testes

> faça o merge com merge commit.

### P8 — Implementar o RF-BE-002 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-BE.md
>
> Atue como desenvolvedor de software sênior.
>
> Implemente o requisito RF-BE-002, considerando as especificações gerais do projeto e específicas dessa funcionalidade. Liste 3 testes manuais a serem realizados no navegador com swagger que atendam os critérios de aceitação especificados.

### P9 — Aprovação do plano e pedido de registro
> Adiciona APP_ENV e hide_parameters. Cria um arquivo chamado, histórico de desenvolvimento. Essas decisões suas e minhas precisam ficar registradas. Já que é uma disciplina de IA, eu quero posteriormente pensar com calma em cada ponto desse pois podem impactar no futuro. O prompt usado é interessante também. Segue o plano. Aceito suas decisões.

### P10 — Implementar o RF-FE-002 (modo `/plan`)
> Implemente o requisito RF-FE-002, considerando as especificações gerais do projeto e específicas dessa funcionalidade. No menu de navegação, use a imagem para a brand assets\logo_meunegocio360_v1_branca.png localizado à esquerda dos itens do menu, no caso de telas grandes; em telas de dispositivos móveis, incluir ao centro entre o ícone de hambúrguer e o ícone de pesquisar, respeitando a paleta de cores do sistema, definida em RNF-FE.md. Explique as modificações aplicadas com referências à documentação de requisitos e liste 3 testes manuais a serem realizados no navegador que atendam os critérios de aceitação especificados. Dê atenção a usabilidade e disposição dos itens no menu.

*(Respostas do autor às perguntas do plano: ícone de pesquisar = placeholder desabilitado; reativação = acrescentar endpoint no backend; PRs #3 e #4 mergeados na `main`, usar a `main` como base.)*

### P11 — Implementar o RF-BE-003 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-BE.md
>
> Atue como desenvolvedor de software sênior.
> Implemente o requisito RF-BE-003, considerando as especificações gerais do projeto e específicas dessa funcionalidade. Liste 3 testes manuais a serem realizados no navegador com swagger que atendam os critérios de aceitação especificados.
> . Antes faça uma checagem rápida de collation e unaccent para atender a ADR 0002

*(Pedido anterior, de fechamento do RF-FE-002: "Faça o push e abra os PRs".)*

### P12 — Implementar o RF-FE-003 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-FE.md
>
> Atue como desenvolvedor de software sênior.
>
> Implemente o requisito RF-FE-003. Considerando as especificações gerais do projeto e específicas dessa funcionalidade. . Faça testes de visibilidade de usuários diferentes, busca, validações em campos de cadastro.

*(Resposta do autor à pergunta do plano: os testes são executados por mim com scripts descartáveis fora do repositório e relatados; sem Playwright/Vitest no repositório antes da fase de testes.)*

### P13 — Implementar o RF-BE-004 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-BE.md. Atue como desenvolvedor de software sênior.
>
> Implemente o requisito RF-BE-004, considerando as especificações gerais do projeto e específicas dessa funcionalidade. Liste 3 testes manuais a serem realizados no navegador com swagger que atendam os critérios de aceitação especificados.

*(Resposta do autor à pergunta do plano: extrair para `shared` o que clientes e fornecedores usam igual; `cliente` passa a importar de lá sem mudar comportamento.)*

### P14 — Implementar o RF-BE-005 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-BE.md. Atue como desenvolvedor de software sênior.
>
> Implemente o requisito RF-BE-005, considerando as especificações gerais do projeto e específicas dessa funcionalidade e que atendam os critérios de aceitação especificados.

*(Respostas do autor às perguntas do plano: `preco` como número JSON é recusado, só texto; `unidade` em minúsculas é aceita e gravada em maiúsculas.)*

### P15 — Incorporar o RF-FE-006 do professor
> Eu coloquei uma pasta na raiz chamada meunegocio360prof, ele adicionou novos requisitos de frontend rf-006, compare a doc e adicione as novas, olhe o commit mais novo do professor

> Sim, atualize o adendo e registre no histórico

> sim, monte o plano do RF-FE-006 /plan @docs/requisitos/frontend/RF-FE-006.md. Como engenheiro de software sênior. Implemente as especificações gerais do projeto e específicas da funcionalidade e os requisitos não funcionais relacionados. Explique as modificações aplicadas com referência à documentação de requisito, liste 3 testes manuais a serem realizados no navegador que atendam os critérios de aceitação especificados.

*(Resposta do autor à pergunta do plano: manter o padrão atual de `<title>`. A IA comparou o commit `7400389` com a documentação do fork, aplicou só o que mudou (os arquivos do fork têm adaptações) e apontou os conflitos com o adendo do RF-FE-002 antes de alterá-lo.)*

### P16 — Implementar o RF-FE-004 (modo `/plan`)
> sim, monte o plano do RF-FE-004 /plan @docs/requisitos/frontend/RF-FE-004.md. Como engenheiro de software sênior. Implemente as especificações gerais do projeto e específicas da funcionalidade e os requisitos não funcionais relacionados. Explique as modificações aplicadas com referência à documentação de requisito, liste 3 testes manuais a serem realizados no navegador que atendam os critérios de aceitação especificados.

*(Plano aprovado: extrair o comum de clientes para `shared/cadastro` em vez de copiar a feature.)*

### P17 — Ajustes visuais da barra (modo `/plan`)
> Preciso de dois ajustes, um na logo que está com preenchimento preto dentro da letra o, a qualidade tá ruim. No botão administador no lado direto da tela, colocar perfil: e usuário: ao lado do label, hoje estão Administrador\nadministrador. /plan

> no rótulo usar span pra ficar negrito, dois pontos o label fica embaixo.

*(Resposta do autor à pergunta do plano: rotular também a empresa. A IA interpretou "o label fica embaixo" como o valor ficando na linha de baixo do rótulo.)*

### P18 — Implementar o RF-FE-005 (modo `/plan`)
> sim, monte o plano do RF-FE-005 /plan @docs/requisitos/frontend/RF-FE-005.md. Como engenheiro de software sênior. Implemente as especificações gerais do projeto e específicas da funcionalidade e os requisitos não funcionais relacionados. Explique as modificações aplicadas com referência à documentação de requisito, liste 3 testes manuais a serem realizados no navegador que atendam os critérios de aceitação especificados.

*(Plano aprovado: generalizar o que clientes e fornecedores já usam, em vez de copiar, e construir o catálogo em cima.)*

### P19 — Implementar o RF-BE-007 (modo `/plan`)
> @docs/requisitos/GERAIS.md @docs/requisitos/backend/RNF-BE.md @docs/requisitos/backend/RF-BE-007.md
>
> Atue como desenvolvedor de software sênior.
>
> Implemente o requisito RF-BE-007, considerando as especificações gerais do projeto, os requisitos não funcionais do backend e as específicas dessa funcionalidade, de modo que atenda aos critérios de aceitação especificados. Siga os ADRs do fork (Python/FastAPI + PostgreSQL) onde o texto citar tecnologia Java.
>
> Antes de planejar, leia o RF-BE-003 e o RF-BE-005 (dependências diretas) e o código existente de `cliente` e `catalogo`, e reaproveite o que já está em `shared` em vez de duplicar. Aponte conflitos entre o requisito e o código existente em vez de presumir.
>
> Entregue: o plano em passos pequenos, as perguntas de ambiguidade, e, ao final, a explicação das modificações com referência ao requisito e a lista de 3 testes manuais no Swagger que cubram os critérios de aceitação. Diga o que não foi verificado.

*(Respostas do autor às perguntas do plano: commitar os docs F07–F11 e criar a branch do RF a partir deles; portas de leitura mínimas nas outras features; a porta de contas recebe a transação da venda; `registro_auditoria` e `contador_numeracao` em `shared`. Depois: "aprovado, usa o sonnet medium pra codar"; a aula acabou e o agente foi parado (WIP commitado); "continue o desenvolvimento baseado no progresso salvo"; "foca em revisar o plano e o que já foi feito"; "segue com o histórico e a revisão linha a linha".)*

### Padrão observado nos prompts (para reaproveitar)
1. **Contexto fixo por `@`:** `GERAIS.md` + `RNF-BE.md` (ou `RNF-FE.md`) em todo pedido de requisito; o RF é citado pelo ID.
2. **Papel + objetivo:** "Atue como desenvolvedor de software sênior" + "implemente o RF-XX considerando as especificações gerais e específicas".
3. **Plano antes do código:** `/plan` (alinha com a regra 2 do `AGENTS.md`); a IA só executa após aprovação.
4. **Entregáveis explícitos:** "explique as modificações com referências aos requisitos" e "liste 3 testes manuais" (ancora a verificação nos critérios de aceite).
5. **Regras de processo ditas na conversa:** branch por requisito, branch não some no merge, merge commit.
6. **Perguntas de revisão** ("o que preciso revisar?", "qual o impacto?") forçam a IA a separar o que está verificado do que não está.

---

## 3. Registro de decisões

Cada decisão tem **autor**, **alternativas** e **ponto para repensar** (impacto futuro). A coluna *Reversível?* estima o custo de mudar depois (**fácil**, **médio**, **difícil**).

### 3.1 Fundação (etapa 0)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-001 | Backend em **Python/FastAPI** (os requisitos pedem Java/Spring). | Usuário (IA recomendou FastAPI + SQLAlchemy + Alembic + Pydantic + PyJWT + bcrypt + Ruff) | Outras opções em Python (Django REST, Flask) **não foram avaliadas**; a IA propôs só FastAPI. | A turma e a avaliação podem esperar Java/Spring; cada RF exige "traduzir" o texto original. Vale confirmar com o professor. | Difícil (reescrita) |
| D-002 | Manter o **texto original dos RF/RNF** e adaptar a tecnologia por **ADRs + avisos** no topo dos documentos (em vez de reescrevê-los). | IA, aceito pelo usuário (que pediu "um indicativo") | Reescrever os RF em Python. | Leitura dupla (texto Java + equivalência); risco de divergência entre o RF e o código ao longo do tempo. | Médio |
| D-003 | **Alembic padrão** (revisões em Python numeradas `0001_…`); `V<n>` dos RF = revisão `000n`. | IA recomendou, usuário aceitou | Alembic com SQL à mão em arquivos `V<n>__x.sql`; Flyway CLI. | Revisões em Python permitem `op.execute` de SQL específico (índice parcial), mas fogem do formato do RNF-BE-20. | Médio |
| D-004 | Acesso ao banco **síncrono** (SQLAlchemy + psycopg 3). | Usuário (IA recomendou) | `async` (asyncmy/asyncpg). | Concorrência/escala: rotas `def` rodam em *threadpool*. Migrar para `async` mexe em sessões e testes. | Difícil |
| D-005 | **PostgreSQL** no lugar de MySQL. | Usuário (motivo: Render oferece PostgreSQL gerenciado) | Manter MySQL (serviço privado pago ou externo). | Busca sem acento (collation ICU/`unaccent`) **não validada**: risco do RF-BE-003. Tipos MySQL dos RF precisam de tradução (ADR 0002). | Difícil |
| D-006 | **APScheduler dentro do app** para a limpeza de tokens. | Usuário | Cron/job externo. | Com várias instâncias, a tarefa roda em todas (idempotente, mas redundante). | Fácil |
| D-007 | **Swagger UI em `/docs`** como principal forma de testar; desligado em `prod`. | Usuário | `/swagger-ui.html` como no RNF-030. | O cookie `SameSite=Strict` e o `Origin` da Swagger exigem `http://localhost:8080` em `CORS_ALLOWED_ORIGINS`. | Fácil |
| D-008 | ADRs 0001–0005, README e `AGENTS.md` atualizados; RF com aviso de adaptação. | Usuário pediu; IA executou | — | Manter ADRs em sincronia quando algo mudar (ver regra no topo). | Fácil |

### 3.2 Processo e Git

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-009 | Commitar os docs na `main` **antes** de criar a branch do RF. | IA recomendou, usuário aceitou | Levar os docs junto na branch do RF. | O PR do RF fica limpo; mas a `main` recebeu commit direto. | Fácil |
| D-010 | **Uma branch por RF; branches não são excluídas; merge com *merge commit* (não *squash*).** | Usuário | O README original manda *squash* e `main` protegida. | Diverge do fluxo do instrutor; preserva o histórico do requisito (objetivo do autor). | Fácil |
| D-011 | A IA fez **push direto da `main`** (commit dos docs) para o PR do RF ficar só com o RF. | IA (a `main` não estava protegida) | Deixar os docs no PR do RF. | Contraria "`main` protegida: nada é enviado diretamente". Rever se o repositório passar a ter proteção. | Fácil |
| D-012 | O `origin` é o repositório do próprio usuário (`DavidBrito/meunegocio360`), **não um fork**; PRs são branch→`main` no mesmo repositório. | Usuário (esclareceu) | Fork + `upstream` do instrutor (README). | Sem `upstream`, não há sincronização com o repositório do instrutor. | Médio |
| D-013 | **Commits pequenos** (Conventional Commits + `[RF-…]`) e trailer `Co-Authored-By` da IA. | IA (segue README/instruções) | — | O histórico mostra que houve IA; útil para o "registro de uso de IA" do PR. | Fácil |
| D-014 | Itens de **endurecimento** (APP_ENV, hide_parameters) e este histórico vão em **branch própria** (`chore/…`), fora dos PRs de RF; o RF-BE-002 é empilhado sobre ela. | IA, aceito | Misturar no PR do RF-BE-002 (a regra diz "um PR não mistura RF"). | O PR do RF-BE-002 só deve ser mergeado **depois** do PR chore. | Fácil |

### 3.3 RF-BE-001 — Autenticação (backend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-020 | **Deny-by-default por middleware** com lista pública explícita (`PUBLIC_ROUTES`), inclusive para rotas inexistentes (401 em vez de 404). | IA | Dependência de autenticação por router (esquecer em uma rota nova a deixaria pública). | Toda rota nova pública precisa entrar na lista de propósito. Um teste que percorra todas as rotas é desejável na fase de testes. | Médio |
| D-021 | Camadas `domain` (dataclasses + Protocols) / `application` (casos de uso + Unit of Work) / `infra` (SQLAlchemy) / `api`. | IA (por RNF-010/BE-01..05) | Usar o ORM direto nos casos de uso (menos código). | Mais código e mapeamento domínio↔modelo; ganho em testabilidade e regra de dependência. | Difícil |
| D-022 | **Refresh com ordem de travas usuário → token** (`SELECT … FOR UPDATE`); renovações simultâneas do mesmo usuário se serializam; reuso revoga a família e faz `commit` **antes** de levantar o erro. | IA | Lock só no token (risco de deadlock com o login). | Pontos de maior risco de bug sutil; revisar com atenção. | Médio |
| D-023 | **Login:** a 5ª falha consecutiva bloqueia, zera o contador, revoga as sessões e **ainda responde 401**; o `429` começa na tentativa seguinte (como no README). Usuário inativo **não** incrementa o contador. | IA | Responder `429` já na 5ª. | UX e segurança: o RF permite as duas leituras. | Fácil |
| D-024 | **`/me` devolve 401 se o usuário foi desativado** (RN-02). | IA, aceito (listado no PR) | Devolver os dados do token. | O RF não especifica. | Fácil |
| D-025 | Senha limitada a **72 bytes** UTF-8, além de 8–72 caracteres (limite do bcrypt). | IA | Só contar caracteres. | Senhas com acentos podem ser recusadas antes do que o usuário espera. | Fácil |
| D-026 | **Sem `email-validator`**: regex própria para o e-mail (a lista de dependências do RF não o inclui). | IA (RNF-015) | Adicionar a dependência. | Regex simples aceita menos casos que a biblioteca. | Fácil |
| D-027 | Erros de validação saem como **400** (não 422) e o `422` padrão foi **removido do OpenAPI**; o valor recebido nunca é ecoado. | IA (RNF-BE-14) | Manter o 422 do FastAPI. | Consistência com o RF; mensagens em pt-BR mapeadas à mão (cobertura parcial dos tipos de erro do Pydantic). | Fácil |
| D-028 | **Seed no `lifespan`** em `dev` (idempotente), senhas só por variável de ambiente. | IA | Comando separado. | O app faz escritas no banco ao subir em dev. | Fácil |
| D-029 | A IA **gerou o `.env` local** com segredos aleatórios (não versionado) para testar, sem mostrá-los. | IA | Pedir ao usuário. | Rever se algum segredo foi exposto em logs/terminais da sessão (os valores não foram impressos de propósito). | Fácil |
| D-030 | **JWT HS256** com a claim `perfil` confiada até a expiração (15 min). | RF (decisão do requisito) | RS256/JWKS (RNF-094, exigido antes de um 2º serviço validar tokens). | Mudança de perfil/desativação só vale após a renovação; migrar para RS256 quando houver outro serviço. | Médio |
| D-031 | `Dockerfile` roda `alembic upgrade head` **na subida do contêiner**. | IA | Etapa de release separada. | Com várias instâncias, duas migrations podem competir. | Fácil |
| D-032 | O `uv init` gravou o **e-mail do git** em `pyproject.toml`; a IA **removeu antes do commit** (privacidade). | IA | — | Conferir que nenhum dado pessoal foi parar nos arquivos versionados. | Fácil |

### 3.4 Endurecimento pós-revisão (etapa 2)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-040 | **`APP_ENV` obrigatório**, sem padrão. O `.env` da raiz é lido **se existir** (não depende mais de `APP_ENV=dev`); variáveis do processo prevalecem. | Usuário pediu; IA implementou | Padrão `prod` (exigiria `APP_ENV=dev` no shell, quebrando o fluxo do README). | Antes, esquecer `APP_ENV` num deploy subia como `dev` (seed, Swagger, cookie sem `Secure`): a falha era "aberta". Agora falha ao iniciar. Depende de o `.env` nunca existir na imagem (`.dockerignore`). | Fácil |
| D-041 | **`hide_parameters=True`** no engine. | Usuário pediu; IA implementou | Filtrar parâmetros nos logs. | Verificado: antes o e-mail aparecia na mensagem de erro do banco; agora não. Debug de erros de banco perde os valores. | Fácil |

### 3.5 RF-FE-001 — Login (frontend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-050 | **Node 22 LTS** via nvm (o ambiente tinha Node 18; Vite 8 / ESLint 10 / `react-router` 8 exigem ≥ 20.19/22.22). | Usuário (IA recomendou) | Manter Node 18 (não roda). | `engines` no `package.json`; README diz Node 22. | Fácil |
| D-051 | Branch do FE saiu da branch do BE; após o merge do PR #1, da `main`. | Usuário | Sempre da `main`. | O PR do FE trouxe só commits do FE. | Fácil |
| D-052 | Versões instaladas **mais novas que o conhecimento da IA** (React Router 8, Zod 4, RHF 7, `@hookform/resolvers` 7): APIs conferidas no `node_modules`/changelog (regra 6 do `AGENTS.md`). | IA | — | Risco de a IA "inventar" API; sempre conferir a versão instalada. | — |
| D-053 | Lógica de sessão numa **closure fora do React** (`sessionManager`), com `AuthProvider` fino. | IA | Hooks/`useEffect` espalhados. | Facilita a fase de testes e o StrictMode; foge do exemplo "tudo em hooks". | Médio |
| D-054 | **Só um `401` na renovação encerra a sessão**; falha de rede mantém a sessão. | IA | Qualquer falha de renovação encerra (leitura literal do RF). | Mais tolerante; pode manter sessão "morta" até o próximo 401. | Fácil |
| D-055 | O redirecionamento pós-login é feito pelo **`PublicOnly`**, não pelo formulário. | IA | `navigate()` no `onSuccess`. | Evita corrida entre dois redirecionamentos. | Fácil |
| D-056 | Nome do produto no login vem do **logo** (com `alt`); único `h1` é "Entrar". | IA | Texto visível extra. | O RF cita "nome do produto"; confirmar com o autor. | Fácil |
| D-057 | **Favicon/logo reduzidos** com ImageMagick (32/192/180 px; logo 480 px, PNG8). | IA | Usar os originais (315 kB/259 kB). | Qualidade do logo conferida visualmente. | Fácil |
| D-058 | Verificação ponta a ponta por **scripts descartáveis** (Chrome headless via DevTools Protocol), **fora do repositório**. | IA (regra 9: sem testes automatizados fora da fase) | Versionar os scripts. | Os resultados não são reproduzíveis por outras pessoas; na fase de testes viram Vitest/MSW/Playwright. | Fácil |
| D-059 | `npm audit fix` alterou dependências **de desenvolvimento** do template. | IA | Deixar 3 avisos moderados. | O `package-lock.json` mudou além das dependências do RF. | Fácil |

### 3.6 RF-BE-002 — Empresa e perfis (plano aprovado e implementado)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-060 | O `Location` do `201` aponta para `/api/v1/empresa` (não existe `GET /empresa/{id}`). | IA, aceito pelo usuário | `/api/v1/empresa/{id}`. | Se um `GET /empresa/{id}` surgir, ajustar. | Fácil |
| D-061 | `PUT`/`PATCH` com `id` inexistente → **`404 COMPANY_NOT_FOUND`** (código novo, não previsto no RF). | IA, aceito | Reutilizar `COMPANY_NOT_REGISTERED`. | Novo `code` entra no contrato com o frontend (RF-FE-002). | Fácil |
| D-062 | `PUT` permitido em empresa **inativa**; `PATCH` sem mudança de situação é **idempotente** (200, sem incrementar a versão). | IA, aceito | Proibir edição de inativa; sempre incrementar. | Regra de negócio não especificada. | Fácil |
| D-063 | A claim `perfil` é confiada por até 15 min: token emitido com `USUARIO` recebe `403` nas escritas até renovar. | IA, aceito | Reler o perfil no banco a cada requisição. | Custo de uma consulta por requisição vs. janela de inconsistência (relacionado a D-030). | Médio |
| D-064 | `Perfil` passa a ficar em **`shared`** (importado por `auth` e `empresa`), com a dependência `require_perfis`. | IA | Duplicar o enum ou `empresa` importar de `auth`. | RNF-BE-05 (uma feature não acessa internals de outra). | Médio |
| D-065 | `EmpresaAtiva` é a **única** interface de `empresa` para outras features. | RF | — | RF-BE-003/004/005 devem usar só ela. | Difícil |
| D-066 | **CNPJ duplicado é verificado antes de "já existe ativa"** no cadastro. | IA (para atender ao cenário "CNPJ duplicado" do RF) | Inverter a ordem. | O RF não diz a precedência; o cenário de aceite só passa com esta. | Fácil |
| D-067 | Corridas (dois cadastros simultâneos) são resolvidas **pelo banco** (índice único parcial e `uk_empresa_cnpj`); a infra **traduz o nome da restrição** violada em erro de negócio. | IA (pontos de atenção do RF) | Só `if` na aplicação (condição de corrida). | Depende de o nome da restrição vir no erro do driver (psycopg 3): verificado com 2 POSTs simultâneos. | Médio |
| D-068 | `versao` **começa em 0** (contrato do RF) via `version_id_generator`; a comparação com a versão enviada é explícita (lock `FOR UPDATE`) e o ORM é a segunda barreira. | IA | Padrão do SQLAlchemy (começa em 1, como `usuario`). | `usuario` começa em 1 e `empresa` em 0: inconsistência entre tabelas (RNF-BE-22 não fixa o valor inicial). | Médio |
| D-069 | **CNPJ só com 14 dígitos, sem máscara** (RNF-BE-27); com máscara → 400. | IA | Aceitar máscara e normalizar (o RF-BE-003 pede aceitar máscara em documentos). | Contrato diferente entre empresa e cliente. | Fácil |
| D-070 | Campos opcionais em branco viram `null`; fuso validado por `ZoneInfo` (com filtro de chave); `moeda` só `BRL`. | IA | Validar contra `available_timezones()`. | A validação IANA depende do `tzdata` do sistema (confirmado na imagem Docker slim). | Fácil |
| D-071 | `CamelModel`, `bearer_scheme`, `Perfil`, `require_perfis` e os validadores foram movidos para `shared` (refactors mínimos em `auth`). | IA | Duplicar em cada feature. | `shared` cresce; deve conter só o que é técnico/transversal (RNF-093). | Médio |
| D-072 | Conexão com o banco em **UTC** (`-c timezone=UTC`) e respostas convertidas para UTC. | IA (RNF-033) | Confiar no fuso do servidor. | — | Fácil |
| D-073 | O `downgrade` da migration `0003` é **com perda** (os dois perfis de operador voltam a `USUARIO`). | IA | Não oferecer downgrade. | Verificado num roundtrip no banco de dev (e restaurado à mão). | Fácil |

### 3.7 Adendo ao RF-BE-002 e RF-FE-002 — empresas inativas, layout e guardas

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-080 | **Ícone de pesquisar = placeholder desabilitado**, só no mobile (nenhum RF define busca global). | Usuário (entre 3 opções propostas pela IA) | Campo de busca sem função; placeholder também no desktop. | Reserva o lugar no layout; vira função quando existir busca global. | Fácil |
| D-081 | **Novo endpoint `GET /empresa/inativas`** (ADMIN, paginado) para permitir a reativação após recarregar. É um **adendo ao RF-BE-002** (contrato que o requisito original não tem). | Usuário (a IA apontou a lacuna e ofereceu "reativar só na mesma sessão" como alternativa) | Guardar `id`/`versao` em memória (perde-se ao recarregar). | O fork passa a divergir do contrato original; documentado como adendo em `RF-BE-002.md`. | Médio |
| D-082 | A listagem usa uma **paginação compartilhada** (`shared/pagination.py`: `page`, `size` ≤ 100, `sort` com lista permitida, `Page`), já pensada para RF-BE-003/004/005. | IA | Paginação só nesta rota. | O padrão do RNF-BE-13/16 fica definido uma vez; `AppError` ganhou `errors[]`. | Médio |
| D-083 | A Parte A (backend) vai em **PR próprio, antes** do PR do frontend; a branch do FE sai dela (empilhada). | IA, aceito (plano aprovado) | Incluir o endpoint no PR do FE (mistura RF). | Ordem de merge: backend primeiro. | Fácil |
| D-084 | **Logo branca sobre o laranja** da marca na barra, como o autor pediu, mesmo com o contraste de 3,7:1 (logotipo é isento de contraste de texto no WCAG 1.4.3). | Usuário pediu; IA avaliou o risco | Usar a logo preta; mudar o fundo da barra. | Conferido em captura (desktop e 360 px): legível, com traço grosso preenchido de branco. O RNF-FE 2.2 proíbe *texto* branco sobre o laranja; a logo é imagem. | Fácil |
| D-085 | Navbar: texto, links e ícones **Pretos** (variáveis `$navbar-light-*` no tema); item ativo com **negrito + sublinhado + `aria-current`** (não só cor); hover sublinha. | IA (RNF-FE 2.2) | `navbar-dark`/texto branco (proibido). | Pequeno CSS próprio no tema (`.navbar-botao-icone`, `.navbar-empresa`). | Fácil |
| D-086 | Mobile: `[☰][logo centralizado][🔍]` com os dois botões **do mesmo tamanho** (44 px) e a logo com `mx-auto`; menu empilhado que **fecha ao navegar**; `$nav-link-padding-y` ampliado (alvos ≥ 44 px). | IA | Logo à esquerda no mobile (não pedido). | Centralização depende de os botões terem a mesma largura (verificado: ±6 px). | Fácil |
| D-087 | `EmpresaProvider` **bloqueia a renderização** (carregando/erro) para todas as rotas protegidas, em vez de só `RequireEmpresa` tratar o erro; a tela de erro tem **Tentar novamente** e **Sair**. | IA | Tratar o estado de erro só em `RequireEmpresa` (como diz o RF). | Evita *flash* e mantém uma única consulta; `/empresa` também fica coberta. | Médio |
| D-088 | `GET /empresa` 404 vira **estado `ausente`**, não erro; após Inativar o cache vai a `null`, e as guardas redirecionam o ADMIN. | IA (RF-FE-002) | Tratar como erro genérico (ponto de atenção do RF). | — | Fácil |
| D-089 | **Reativação pela lista** de inativas na tela de cadastro (sem confirmação extra; o RF só exige confirmar a inativação). | IA | Modal também na reativação. | Ação reversível (basta inativar de novo). | Fácil |
| D-090 | O destino pós-sucesso (`/` após cadastrar, `/empresa` após reativar) é guardado em **estado do React antes da requisição**, pois o cache atualiza antes de o envio resolver. | IA | `ref` (proibido ler `ref.current` em render pelo lint do React 19). | Detalhe sutil de ordem de eventos; revisar. | Fácil |
| D-091 | O campo **Moeda** é um `select` desabilitado **fora do formulário** (valor `BRL` fixo no payload), pois o RHF devolve `undefined` para campos `disabled`. | IA | Registrar o campo desabilitado. | Quando houver outras moedas, vira campo registrado. | Fácil |
| D-092 | CNPJ e telefone usam `Controller` + `MaskedInput` (valor mascarado no estado, **só dígitos no payload**); funções únicas em `shared/lib/documentos.js`. | IA (RNF-FE-28, RNF-015) | Biblioteca de máscara (proibida pelo RF). | O algoritmo do CNPJ existe em Python e em JavaScript: manter sincronizados. | Médio |
| D-093 | O menu é uma lista (`app/menu.js`) com os perfis de cada item; os RF seguintes só acrescentam linhas. | IA | `if` por perfil no JSX. | — | Fácil |
| D-094 | `RequireRole` mostra **"Acesso negado" sem redirecionar** e fica em `features/auth` (concerne a perfil, não à empresa). | IA | Redirecionar ao início. | A guarda do cadastro fica abaixo do `EmpresaProvider`: a consulta da empresa (feita uma vez por sessão para a barra) acontece mesmo em "Acesso negado"; a **página** não faz requisição. | Fácil |
| D-095 | **Correção de um bug de UX encontrado nos testes:** após **Sair**, o próximo usuário era levado à última página do anterior; agora a saída voluntária não preserva `from` (flag `saiu`). | IA (achado ao testar) | Limpar `from` no login. | Visitante sem sessão e sessão expirada continuam preservando a rota (RF-FE-001). | Fácil |

### 3.8 RF-BE-003 — Clientes e busca sem acento (ADR 0006)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-100 | **Busca "contém" sem acento/caixa** por `lower(f_unaccent(nome)) COLLATE "default" LIKE … ESCAPE '\'`; a *collation* ICU `ci_ai` só ordena e iguala. Resolve a pendência do ADR 0002 ([ADR 0006](./adr/0006-busca-sem-acento-e-caixa.md)). | IA, a partir de uma checagem pedida pelo usuário | Só ICU (não suporta `LIKE` no PG 16); coluna gerada + `pg_trgm`; citext. | Sem índice *trigram*: seq scan filtrado por `empresa_id` (tabela pequena). Revisar com volume. | Médio |
| D-101 | A migration `0005` cria `unaccent`, a *collation* `ci_ai` e `f_unaccent` (reaproveitadas por RF-BE-004/005). | IA | Migration separada (mudaria a numeração V5=0005 dos RF seguintes). | Depende de o PostgreSQL do Render permitir `CREATE EXTENSION unaccent` e *collation* ICU: **não verificado**. | Médio |
| D-102 | `documento` do cliente **aceita máscara** e é normalizado; a empresa exige só dígitos (D-069). | IA (o RF-BE-003 exige nos cenários) | Padronizar tudo em só dígitos. | Contratos diferentes entre empresa e cliente: decidir um padrão antes dos RF-FE. | Fácil |
| D-103 | Busca por documento = **prefixo** dos dígitos, só quando o termo tem só dígitos/máscara; senão só nome. | IA | "Contém" nos dígitos; sempre buscar nos dois. | Os exemplos do RF (`529.982`, `52998`) são prefixos; digitar o final do CPF não acha. | Fácil |
| D-104 | **Sem empresa ativa, todas as operações de clientes (inclusive leitura) → `422 COMPANY_NOT_ACTIVE`.** | IA | Leitura sem filtro de empresa (vazaria clientes de outras empresas). | A RN-04 do RF-BE-002 diz que consultas "continuam permitidas"; aqui não há contexto para filtrar. | Fácil |
| D-105 | `CUSTOMER_HAS_HISTORY` verificado com um **verificador simulado**, num 2º servidor de teste **fora do repositório**. | IA (RF prevê verificador simulado) | Endpoint/flag de teste no código (rejeitado). | Não é exercitável na Swagger até haver vendas. | Fácil |
| D-106 | `telefone` só dígitos; `Location` → `/api/v1/clientes/{id}`; `PATCH` verifica a versão antes de ser idempotente. | IA (padrão da empresa) | Aceitar máscara no telefone. | — | Fácil |
| D-107 | **Perfil antes da empresa**: o `403` do financeiro vem antes do `422` por falta de empresa (as dependências do router rodam primeiro). | IA | Inverter a ordem. | Evita revelar o estado da empresa a quem não tem acesso. | Fácil |
| D-108 | `ExcluirCliente` consulta os verificadores **registrados a cada chamada** (`registrar_verificador_vinculo`), sem acoplar a `cliente` a vendas/OS. | IA (RN-06) | Consulta direta às tabelas de vendas (proibida). | Quem criar vínculos precisa lembrar de registrar o seu verificador na inicialização (risco de esquecer e permitir excluir cliente com histórico). | Médio |

### 3.9 RF-FE-003 — Clientes (frontend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-110 | `page` na **URL é 1-based**; a conversão para a API (0-based) fica em `clientesApi`. Valores padrão ficam fora da URL e mudar filtro volta à página 1 (`useUrlFilters`). | IA | Reusar o 0-based da API na URL. | Links antigos com `?page=0` viram página 1 (valor inválido é ignorado). | Fácil |
| D-111 | Lista no mobile = **cartões**; no desktop = tabela com `caption` e `th scope`. | IA | Tabela com rolagem interna. | Dois markups da mesma lista (um oculto por CSS). | Fácil |
| D-112 | Busca da lista dispara com qualquer termo; o `ClienteSelect` exige **2+ caracteres** (como o RF). | IA | Mesmo mínimo nas duas. | — | Fácil |
| D-113 | **Reativar sem confirmação**; inativar e excluir pedem (como a empresa, D-089). | IA | Confirmar também. | Ação reversível. | Fácil |
| D-114 | Mensagens de sucesso por estado/`location.state` (`role="status"`), sem biblioteca de toast. | IA (RNF-015) | Toast. | Reaparece ao recarregar (estado do histórico). | Fácil |
| D-115 | `CUSTOMER_HAS_HISTORY` verificado por **interceptação de rede** (resposta simulada), pois ainda não há vínculos reais. | IA (o RF prevê "resposta simulada") | MSW (fase de testes). | Cenário só é real quando existir um módulo com vínculos (vendas). | Fácil |
| D-116 | `ConfirmModal` ganhou `erro` e `acaoAlternativa` (compatível). | IA | Modal próprio da exclusão. | — | Fácil |
| D-117 | Tipo de pessoa vem com **"Pessoa física" pré-selecionado**. | IA | Sem seleção inicial (RF cita a mensagem "Selecione o tipo de pessoa."). | A mensagem fica como salvaguarda. | Fácil |
| D-118 | Troca de tipo: se os dígitos **excedem** o tamanho do novo tipo, o documento é limpo com aviso; senão é re-mascarado e revalidado. | IA (RF-FE-003) | Limpar sempre. | 11 dígitos de CPF virando CNPJ ficam como CNPJ parcial (inválido até completar). | Fácil |
| D-119 | A resposta atrasada não sobrescreve a nova: `signal` do TanStack Query + `keepPreviousData`, **verificado** retendo a resposta de `q=jo` até depois de `q=jose`. | IA | `useEffect` + `fetch`. | — | Médio |
| D-120 | A guarda de perfil (`RequireRole`) vem **antes** da página: o financeiro vê "Acesso negado" sem nenhuma requisição `/clientes` (**verificado**). | IA | Esconder só o menu. | A consulta da empresa (uma por sessão) continua ocorrendo. | Fácil |
| D-121 | Na edição, a `versao` enviada no PUT é a que o formulário **leu junto com os valores exibidos** (estado do `ClienteForm`, trocada só em "Recarregar dados"), e não a do cache. | IA, a partir da revisão por agente sem contexto | `refetchOnMount: 'always'` esperando o dado novo antes de montar o formulário. | Sem isso, um refetch em segundo plano trocava só a versão e o PUT apagava a alteração de outra pessoa (**verificado** o conflito). | Fácil |
| D-122 | Alvos de 44 px resolvidos **no tema**: `$input-btn-padding-y-sm`, `$pagination-padding-y` e largura mínima do `.page-link`. | IA (revisão) | Tirar `size="sm"` só dos botões de clientes. | Afeta todos os botões `sm` (login, empresa, alertas, modais): ficam mais altos. | Fácil |
| D-123 | `$component-active-color: $preto` no tema: item ativo (sugestões, página atual, dropdown) em Preto sobre o Laranja (4,8:1). | IA (revisão) | Sobrescrever só lista e paginação. | Também deixa Preto o ícone de checkbox/rádio marcados. | Fácil |
| D-124 | `ClienteSelect` fecha só quando o foco **sai do componente** (`relatedTarget`), e não no `blur` do campo; Tab não fecha mais por conta própria. | IA (revisão) | Mostrar o erro fora da área que abre/fecha. | O "Tentar novamente" agora é alcançável por Tab e por clique (**verificado**). | Fácil |
| D-125 | Mantido o `eslint-disable` do `ListToolbar` (achado da revisão **rejeitado** pelo autor). | Usuário | Ref para `aoBuscar`/`q`. | A regra fica calada nesse efeito. | Fácil |

---

### 3.10 RF-BE-004 — Fornecedores (backend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-126 | O que clientes e fornecedores fazem **igual** foi extraído de `cliente` para `shared`: `TipoPessoa`/`SituacaoFiltro` (`shared/pessoa.py`, sem framework), `PessoaPayload` e `SituacaoPayload` (`shared/schemas.py`), `filtro_nome_ou_documento`/`filtro_situacao` (`shared/busca.py`) e `traduzir_erros` (`shared/errors.py`). `cliente` importa de lá. | Usuário (IA recomendou) | Copiar a lógica em `fornecedor`; base genérica de "pessoa" (repositório e casos de uso parametrizados). | Mexe em código já mergeado do RF-BE-003: regressão verificada (roteiro do RF-BE-003 por script, 20 checagens) e contrato de `/clientes` comparado com a `main` (idêntico, salvo o nome qualificado do componente `SituacaoPayload` no OpenAPI). | Médio |
| D-127 | Modelo, repositório, UoW, casos de uso, erros e rotas **continuam por entidade** (`fornecedor/` espelha `cliente/`); nenhuma tabela "parceiro", nenhuma FK nem unicidade cruzada entre `cliente` e `fornecedor`. | IA (ponto de atenção do RF) | Tabela única com tipo. | Estrutura paralela: mudança em uma entidade não chega sozinha à outra. | Médio |
| D-128 | Matriz **invertida**: `ADMIN` e `OPERADOR_FINANCEIRO`; o comercial recebe `403` em todas as rotas, conferido **antes** da empresa ativa (como clientes). | RF-BE-004 (RN-05) | — | — | Fácil |
| D-129 | Códigos próprios `SUPPLIER_NOT_FOUND`, `SUPPLIER_DOCUMENT_DUPLICATE` e `SUPPLIER_HAS_HISTORY`; `VERSION_CONFLICT` igual ao de clientes. | RF-BE-004 | — | — | Fácil |
| D-130 | `SUPPLIER_HAS_HISTORY` verificado com um `VerificadorVinculoFornecedor` **simulado** num segundo servidor de teste fora do repositório (como D-108/RF-BE-003). | IA (o RF prevê) | — | Só é real quando existir compras (Suprimentos, por API) ou contas a pagar. | Fácil |
| D-131 | `empresa` mantém o seu `_erros_de_negocio` local (não migrado para `traduzir_erros`). | IA (regra 4: fora do escopo) | Migrar junto. | Duas formas do mesmo padrão até alguém unificar. | Fácil |
| D-132 | **Idempotência da situação antes da versão** (clientes e fornecedores): repetir o mesmo `PATCH` (mesmo `ativo`) responde `200` sem mudar nada, ainda que a `versao` enviada esteja superada; a versão só é exigida quando há mudança. | Usuário, a partir da revisão por agente sem contexto | Versão primeiro (comportamento anterior: a repetição dava `409`). | Um pedido "sem efeito" com versão velha não acusa conflito; nada é sobrescrito. | Fácil |
| D-133 | `problem_responses` aceita **vários exemplos no mesmo status** e `mesclar_respostas` junta grupos (ex.: `422` de histórico + `422 COMPANY_NOT_ACTIVE`) sem que um apague o outro. Aplicado a `DELETE` (422), `PUT` (409 de versão e de documento) e `PATCH` (400) de clientes e fornecedores. | Usuário (revisão) | Documentar só um código por status. | OpenAPI das demais rotas comparado com a `main`: idêntico. `empresa` continua com o padrão antigo. | Fácil |
| D-134 | `traduzir_erros` procura o erro pela **hierarquia** (MRO): uma subclasse de um erro mapeado usa a entrada do ancestral, em vez de virar `500` por `KeyError`. | Usuário (revisão) | — | — | Fácil |

### 3.11 RF-BE-005 — Catálogo de produtos, serviços e categorias (backend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-135 | **Checagem antes de codar:** no PostgreSQL 16, `UNIQUE (empresa_id, nome)` com a *collation* `ci_ai` recusa "informatica" contra "Informática" e aceita o mesmo nome em outra empresa. A unicidade da categoria (RN-06) fica no banco, sem índice de expressão. | IA (premissa do ADR 0002 não validada pelo ADR 0006) | Índice único em `lower(f_unaccent(nome))`. | A *collation* não ignora espaços: "Informática " ≠ "Informática" (a API remove espaços das pontas). | Médio |
| D-136 | `preco` **só como texto** decimal com ponto e até 2 casas; número JSON, vírgula, notação científica, dígitos não ASCII (ex.: `"٣.٥٠"`) e mais de 2 casas dão `400` no campo `preco`. A resposta sempre traz 2 casas (`"5.5"` → `"5.50"`) e nunca `"-0.00"`; o OpenAPI publica o campo só como string. | Usuário (IA recomendou) | Aceitar número JSON. | Clientes da API que enviam número precisam converter. | Fácil |
| D-137 | `unidade` aceita minúsculas e é gravada em maiúsculas (`" kg "` → `"KG"`); 1 a 6 letras ou dígitos, **inclusive com acento e expoente** (`PÇ`, `M²`, `M³`), sem espaço nem pontuação. Sem unidade, `UN` (produto) ou `H` (serviço), também no `PUT`. | Usuário (IA recomendou; ampliado na revisão para aceitar `PÇ`/`M²`) | Rejeitar minúsculas; só `[A-Z0-9]`. | "K G", "M-2" e "UN." são recusados. | Fácil |
| D-138 | **Categoria validada só quando muda** (RN-05, "no momento da associação"): um item cuja categoria foi inativada depois continua editável mantendo-a; trocar para uma categoria inativa dá `CATEGORY_INVALID`. | IA (interpretação de RN-05) | Validar em todo `PUT` (impediria editar o preço de itens de categorias inativadas). | — | Fácil |
| D-139 | `CATEGORY_IN_USE` conta **todos** os itens da categoria (ativos e inativos), com singular/plural no `detail`. A FK é `RESTRICT`; a exclusão trava a categoria (`FOR UPDATE`) e o cadastro de item a trava em `FOR SHARE`, então a contagem enxerga um item criado em paralelo; se ainda assim a FK recusar, o `detail` sai sem número. | IA | Contar só ativos (a FK recusaria do mesmo jeito). | — | Fácil |
| D-140 | `traduzir_erros` aceita `detail` calculado a partir da exceção (para a quantidade de itens do `CATEGORY_IN_USE`). | IA | Tratar o erro à parte no router. | — | Fácil |
| D-141 | `shared/busca.py` ganhou `contem_sem_acento(coluna, texto)` (o "contém" do ADR 0006), usado pelo catálogo em nome **ou** código; `filtro_nome_ou_documento` passou a usá-lo (mesmo SQL, regressão de clientes e fornecedores verificada: 84 checagens). | IA | Copiar o SQL no catálogo. | — | Fácil |
| D-142 | `estoque_minimo` mapeado **só no modelo ORM** (para o `alembic check`), fora do domínio e dos DTOs (RN-07); a docstring de `ItemResponse` virou comentário para o OpenAPI não citar o campo. | IA | Não mapear (o `alembic check` acusaria diferença). | Quem ler o modelo ORM pode querer expô-lo: o comentário diz por que não. | Fácil |
| D-143 | Sem `GET /categorias/{id}` (não está no contrato); categoria e item ficam na mesma feature `catalogo`, com dois routers sob a tag "Catálogo". | IA (regra 4) | Criar a rota "por simetria". | O RF-FE-005 lista as categorias pela listagem. O `Location` do `POST /categorias` (exigido pelo RNF-BE-12) aponta para um caminho sem `GET` (só `PUT`/`DELETE`): um `GET` nele dá `405`. | Fácil |
| D-144 | `codigo` do item com a *collation* `ci_ai`: "MSE-01" e "mse-01" são o **mesmo** código (unicidade e busca), como no MySQL do RF original. | Usuário, a partir da revisão por agente sem contexto | Unicidade que diferencia caixa (padrão do PostgreSQL). | Também ignora acentos ("AÇO-1" = "ACO-1"). | Médio |
| D-145 | FK **composta** `(categoria_id, empresa_id)` → `categoria (id, empresa_id)` (com `UNIQUE (id, empresa_id)` em `categoria`): o banco impede um item de apontar para categoria de outra empresa (RNF-096, RNF-BE-23), além da checagem da aplicação. Verificado com um `INSERT` direto, recusado. | Usuário (revisão) | Só a checagem da aplicação. | `MATCH SIMPLE`: item sem categoria não é checado (correto). | Médio |


### 3.12 RF-FE-006 — Menu de navegação e rodapé (requisito do professor; só documentação)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-146 | O `RF-FE-006.md` foi copiado **sem alterações** do commit `7400389` do professor; nos demais arquivos aplicou-se só o delta (linha F06 no `GERAIS.md`, "Refinado por" no RF-FE-002, faixas RF-FE-001 a 006 no `RNF-FE.md` e no README). | Usuário pediu; IA aplicou | Copiar os arquivos inteiros do professor (perderia as adaptações Python/PostgreSQL e o adendo do fork). | Em próximas atualizações do professor, repetir o diff por commit. | Fácil |
| D-147 | **O RF-FE-006 prevalece** sobre o adendo do RF-FE-002 em menu, barra e rodapé (precedência escrita nos dois documentos); o adendo foi reescrito para apontar para ele. | Usuário (aprovou a atualização do adendo) | Manter o adendo e o RF em divergência. | Deixa de valer se o professor mudar a precedência. | Fácil |
| D-148 | **Ícone de pesquisar: de placeholder desabilitado com `aria-label` (D-080) para ícone só visual** (`aria-hidden`, fora do foco, sem cara de botão). D-080 fica **substituída**. | RF-FE-006 | Manter o desabilitado "(em breve)". | Quando existir busca global (extensão opcional 1 do RF-FE-006). | Fácil |
| D-149 | **Usuário, perfil e Sair passam ao menu da conta** (Dropdown no desktop; bloco no painel no mobile), no lugar dos itens soltos na barra (D-085/D-086 no que divergir). | RF-FE-006 | Manter a barra do RF-FE-002. | — | Fácil |
| D-150 | **`app/menu.js` (D-093) substituído por `app/navigation.js`** (`navigationItems`, `itensDeNavegacao`), e o `AppLayout` ganhou `main` único, skip link e `AppFooter`. | RF-FE-006 | — | O RF-FE-006 exige que as páginas deixem de renderizar o próprio `<main>` e que login e telas de estado deixem o `min-height: 100svh`. | Fácil |
| D-151 | **`<title>` mantido** no padrão atual "X — MeuNegócio360"; o exemplo "Clientes \| MeuNegocio360" do critério "Foco na troca de rota" é tratado como ilustrativo. | Usuário (entre mantê-lo ou trocar em todas as páginas) | Padronizar para o formato do RF (alteraria 10+ páginas e tiraria o acento da marca). | Se o professor exigir o formato do exemplo. | Fácil |
| D-152 | **`PERFIS`/`ROTULOS_PERFIL` de `shared/lib/perfis.js` reutilizados**; o RF cita `ACCESS_PROFILES` em `accessProfiles.js`, mas renomear seria refatoração fora do escopo (regra 4). | IA | Criar `accessProfiles.js` e migrar os imports. | Alinhar o nome se o RF-FE-004/005 exigirem. | Fácil |
| D-153 | **`PageShell` (`shared/ui`)** dá o *sticky footer* ao login e ao 404 (que ficam fora do `AppLayout`); o 404 recebe o rodapé mas **não** a barra (as rotas não mudam, o RF as declara fora do escopo). | IA | Mover o 404 para dentro do `AppLayout`. | Usuário autenticado no 404 continua sem menu. | Fácil |
| D-154 | Sem empresa ativa: ADMIN vê só **"Cadastrar empresa"** (`/empresa/cadastro`); os demais perfis, nenhum item. O item "Empresa" some nesse estado (antes aparecia para todos). | RF-FE-006 | — | O perfil sem itens só tem o menu da conta. | Fácil |
| D-155 | Fechamento do painel na troca de rota por **ajuste de estado durante a renderização** (não por efeito), e foco/rolagem por efeito só quando o `pathname` muda. | IA (regra `set-state-in-effect` do ESLint) | `setState` dentro de `useEffect`. | — | Fácil |
| D-156 | **Vencimentos das parcelas somam `n - 1` meses ao primeiro vencimento** (31/01 → 31/01, 28/02, 31/03), mantendo o dia original. A leitura literal do RF (encadear a partir da parcela anterior) daria 28/03. Texto da RN-08 do RF-BE-007 ajustado. | Usuário (escolheu a alternativa) | Encadear a partir da parcela anterior (1ª implementação). | O dia 30 também se mantém (30/11 → 30/12 → 30/01 → 29/02). | Sim |
| D-157 | **Não corrigidos (decisão do autor):** clique no item da rota atual não rola ao topo (o RF fala em "mudança de rota"); regra `prefers-reduced-motion` do `.collapsing` redundante com o Bootstrap (mantida, sem risco); marca leva a redirecionamento para o ADMIN sem empresa (a regra do RF vale para os itens do menu). | Usuário (aceitou a sugestão) | Tratar no `onClick`; remover o CSS. | — | Fácil |
| D-163 | **Logo da navbar regenerado a partir de `assets/logo_meunegocio360_v2_sem_fundo.png`**, em branco sólido e 594×120 px (3× os 198×40 de exibição). O `logo-branca.png` anterior (440×89) era uma redução do logotipo **vazado** `v1_branca`, cuja arte tem manchas escuras dentro do "e" e do "o"; a `v2_branca` tem manchas translúcidas no "M" e no "e". A `v2_sem_fundo` (colorida) é a mais limpa: o PNG novo usa só o **alfa** dela (RGB forçado a branco, alfa com `-level 12%,55%`), ícone à esquerda e texto à direita. | Usuário pediu o ajuste; IA escolheu a fonte | Usar a `v2_branca` (testada: borrões no "M"); limpar a `v1_branca` à mão; refazer o texto com uma fonte parecida (mudaria a marca). | O arquivo é derivado: se a arte `v2_sem_fundo` mudar, regenerar. Comando: `convert v2_sem_fundo.png -crop 880x860+760+220 -trim` (ícone) e `-crop 1930x270+250+1190 -trim` (texto), cada um com `-channel RGB -evaluate set 100% +channel -channel A -level 12%,55% +channel`, `-filter Lanczos -resize` para 120 e 58 px de altura, `+append` e `-extent 594x120`. | Fácil |
| D-164 | **Menu da conta com rótulos** "Usuário:", "Perfil:" e "Empresa:" em `<span>` em negrito (`fw-semibold`, cor herdada), com o valor **na linha de baixo**, no dropdown (≥ lg) e no painel móvel (< lg), por um único bloco `dadosDaConta`. | Usuário (formato) | Rótulo e valor na mesma linha; só Usuário e Perfil rotulados. | O rótulo não usa `text-body-secondary`: no painel o fundo é Laranja e o Cinza não atinge 4,5:1. | Fácil |
| D-165 | **"Empresa:" também ganhou rótulo**, além dos dois pedidos, para as três linhas terem o mesmo padrão. A barra desktop continua com o nome da empresa sem rótulo (só há espaço para o valor). | Usuário (entre rotular ou deixar) | Deixar a empresa sem rótulo. | — | Fácil |
| D-166 | **Painel móvel na ordem Usuário, Perfil, Empresa**, igual à do dropdown (o RF-FE-006 lista "empresa, nome, perfil" no móvel). Registrado no adendo do fork em `RF-FE-006.md`, sem alterar o texto do professor. O último item do bloco não tem margem inferior própria (o bloco já tem `mb-3` antes do **Sair**). | Usuário (aceitou a sugestão) | Manter a ordem do RF no móvel. | — | Fácil |
| D-167 | **Marca diretamente sobre o laranja**, sem bloco Preto: o texto do RF-FE-006 e do adendo do RF-FE-002 dizia "sobre fundo Preto", mas o código nunca teve esse bloco (D-084 já aceitava o contraste de 3,7:1). Texto corrigido no adendo do RF-FE-002 e explicado no adendo novo do RF-FE-006. | Usuário (entre manter o laranja ou criar o bloco Preto) | Criar um bloco Preto atrás da marca. | Se o professor exigir o bloco Preto. | Fácil |

---


### 3.13 RF-FE-004 — Fornecedores (frontend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-158 | **Extração para `shared/cadastro`** (API, hooks, schema, formulário, lista, ações e seletor), configurada por um objeto `config` (termos, rota, códigos `*_NOT_FOUND`/`*_DOCUMENT_DUPLICATE`/`*_HAS_HISTORY`, mensagem de histórico, `api`, `hooks`). `clientes` e `fornecedores` ficam com `config.js` e wrappers finos. | Usuário (aprovou o plano) | Copiar a feature `clientes` (o RF proíbe); extrair só o seletor e duplicar a lógica das páginas. | A refatoração mexeu em código já verificado (RF-FE-003): sem testes automatizados, a regressão só se vê no navegador. | Médio |
| D-159 | `AcessoNegadoPage` entra por **prop `acessoNegado`**: ele vive em `features/auth` e `shared/` não importa de `features/` (RNF-FE-01). | IA | Mover a página para `shared/`. | — | Fácil |
| D-160 | `useBuscaClientes` e `useBuscaFornecedores` continuam exportados pelos `index.js` (alias de `config.hooks.useBusca`); a API pública de `clientes` não mudou. | IA | Exportar o objeto `hooks` inteiro. | — | Fácil |
| D-161 | Perfis de fornecedores (`ADMIN`, `OPERADOR_FINANCEIRO`) em `navigation.js` e na guarda do router, o **inverso** de clientes; o item entra entre Clientes e Empresa (Catálogo entra com o RF-FE-005). | RF-FE-004 | — | O README de clientes foi corrigido: o `financeiro@` agora vê Fornecedores. | Fácil |
| D-162 | **`PessoaSelect` fica em `shared/cadastro`, não em `shared/ui`** (o RF-FE-004 cita `shared/ui` para o combobox genérico): ele depende de `config.hooks.useBusca` e dos termos do cadastro, então é um seletor de pessoa; não há duplicação. | IA, aceito pelo usuário após a revisão por agente | Separar o combobox puro (ARIA, teclado, `aria-live`) em `shared/ui` e deixar só a busca em `shared/cadastro`. | Se um segundo seletor (ex.: itens do catálogo, RF-FE-005) precisar do mesmo combobox, extrair então. | Fácil |


### 3.14 RF-FE-005 — Catálogo de produtos e serviços (frontend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-168 | **Generalização antes do catálogo** (sem mudar o comportamento de clientes e fornecedores): `shared/ui/ComboboxBusca` (o combobox ARIA de `PessoaSelect`, cumprindo o que a D-162 previa), `ListaConteudo`, `useAcoesRegistro` + `AvisoAcao`/`ModaisAcao` e `termos` (gênero) extraídos de `PessoasListaPage`; `useUrlFilters` e `ListToolbar` aceitam filtros extras; `criarApiCadastro`/`criarHooksCadastro` aceitam `filtros` e `invalidar`. | Usuário (aprovou o plano) | Copiar a lista de clientes para o catálogo; duplicar o combobox. | Os roteiros headless de clientes e fornecedores deram o mesmo resultado antes e depois. | Médio |
| D-169 | **Uma feature `catalogo`** com o campo `tipo` (o RF proíbe features separadas) e as categorias dentro dela; `CATEGORIA` usa `genero: 'f'` ("categoria inativada") e invalida também o cache dos itens. `PessoaAcoes` (nome herdado) ganhou `aoEditar`/`rotuloEditar` para **Renomear** em modal. | IA | Duas features; renomear `PessoaAcoes`. | O nome `PessoaAcoes`/`PessoaSelect` já não descreve só pessoas. | Fácil |
| D-170 | **Moeda por *string*** (`shared/lib/moeda.js`): `mascaraMoeda` aceita digitação livre (ponto de milhar, vírgula, 2 casas) e **mantém o `-`** para a mensagem "O preço não pode ser negativo." aparecer; `paraDecimal("1.234,5")` → `"1234.50"`; `formatarBRL("89.90")` → `"R$ 89,90"`. Sem `Number`/`float` (ponto de atenção do RF). | IA | `Intl.NumberFormat` sobre `Number`; máscara estilo centavos (digitar desloca). | Colar "1234.5" (ponto decimal) vira "12.345": ambíguo, fica a regra pt-BR. | Fácil |
| D-171 | **Categoria inativa mantida na edição:** o select lista as categorias ativas **mais a categoria atual do item**, marcada "(inativa)", porque o servidor permite mantê-la (D-138); sem isso salvar a apagaria em silêncio. Verificado no navegador. | IA | Só categorias ativas. | — | Fácil |
| D-172 | **Filtro de categoria** usa as **100 primeiras categorias ativas** (limite da API); `categoriaId` inválido na URL é ignorado, e uma categoria que deixou de ser ativa continua visível no filtro como "Categoria selecionada (inativa)". | IA | Combobox de categoria com busca. | Mais de 100 categorias ativas deixam algumas fora do filtro (pendência 28). | Fácil |
| D-173 | **Unidade:** vai para maiúsculas ao digitar; o padrão `UN`/`H` acompanha o tipo **na criação, enquanto a pessoa não a alterou** (`dirtyFields`). **Tipo na edição** é desabilitado por `<fieldset disabled>`, e o payload do `PUT` usa o tipo do item (o RHF não lê rádio desabilitado). | IA (lint `react-hooks/refs` impediu `useRef`) | `useRef` para marcar "alterada". | — | Fácil |
| D-174 | **Correções da revisão por agente sem contexto:** `CategoriaModal` recarrega a versão pela **lista** (não existe `GET /categorias/{id}`, D-143), devolve o foco ao campo com erro (feedback com `role="alert"`) e usa `ref` contra envio duplicado; `CATEGORY_INVALID` zera a categoria do formulário; colar preço no formato da API ("89.90") vira decimal (`colagemDecimal`, só na colagem: ao digitar, "1.23" é parte de "1.234"); `-0,00` vai como `"0.00"`; `trim` na descrição antes do limite; busca com `maxLengthBusca` por tela (160, 150 em itens, 80 em categorias); "(inativa)" só depois de as categorias carregarem, com aviso e **Tentar novamente** na falha; cartão móvel com `<dl>` de pares `dt`/`dd` em `<div>`; link de categorias por `CATEGORIA.rota`. Verificados em Chrome headless. | Usuário (aprovou a lista) | Corrigir só os dois importantes. | — | Fácil |
| D-175 | **Não corrigido:** `toUpperCase()` a cada tecla move o cursor ao editar no meio da unidade (máx. 6 caracteres). Trocar por CSS mais conversão no envio mudaria o comportamento já verificado. | Usuário (aceitou a sugestão) | `text-transform: uppercase` + conversão no envio. | Se a unidade passar a aceitar mais caracteres. | Fácil |

---

### 3.15 RF-BE-007 — Registro de vendas (backend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-176 | **Portas de leitura mínimas e aditivas** em `cliente`, `catalogo`, `empresa` e `auth` (`leitura.py`, exportadas no `__init__`) para a venda ler cliente ativo, snapshot do item, fuso da empresa e nome do usuário, sem tocar nas tabelas de outra feature (RNF-BE-05). | Usuário (escolheu entre as opções do plano) | O RF só prevê a extensão dos *vínculos*; esta leitura não estava prevista. Alternativa rejeitada: JOIN direto nas tabelas. | Cada feature agora tem uma API pública de leitura: manter pequena. | Sim |
| D-177 | **`ContasReceberDaVenda` recebe a `Transacao` da venda** (Protocol opaco no domínio; a infra passa a `Session` do UoW). Confirmação e cancelamento são atômicos com as contas (RN-07, RN-10). | Usuário | Sessões separadas com compensação: não garante atomicidade. | O RF-BE-008 precisa saber o tipo concreto da transação (`Session`). | Sim |
| D-178 | **`registro_auditoria` e `contador_numeracao` em `shared`** (migration `0008`, com *trigger* que recusa `UPDATE` e `DELETE`); venda e demais RF financeiros reutilizam. | Usuário | Dentro de `venda`: inverteria a dependência dos RF-BE-008 a 010. | O trigger foi confirmado no banco (UPDATE e DELETE recusados). | Sim |
| D-179 | **Implementação delegada a subagente Sonnet (esforço médio)** a pedido do autor, depois do plano aprovado. A 1ª tentativa não fez nada: o modo de plano ainda estava ativo e bloqueou as edições; relançada após sair dele. | Usuário | — | Código escrito por agente sem revisão: a verificação HTTP e a revisão linha a linha são obrigatórias (RNF-013). | — |
| D-180 | **Verificadores de vínculo e contas registrados de forma idempotente** (`if x not in lista`), o que resolve a duplicidade em chamadas repetidas de `create_app` (parte da pendência 16). | IA, a confirmar | Manter a lista global sem proteção. | A pendência dos verificadores remotos (timeout/lock) continua aberta. | Sim |
| D-181 | **`q` da listagem:** numérico casa `numero` (igual) OU nome do cliente (contém, via porta de `cliente`); não numérico só o nome. | IA, a confirmar | O RF diz "número (igual) ou nome": não define o que fazer com `q` numérico. | Um nome só com dígitos também casa. | Sim |
| D-182 | **Vencimentos das parcelas calculados a partir da parcela anterior** (leitura literal do RF): base 31/01 gera 31/01, 28/02 e 28/03. O esperado por muitos seria 31/03. | IA, a confirmar | Somar `n` meses à data base. | Ambiguidade do RF-BE-007 (RN-08); decidir. | Sim |
| D-183 | **Sem `COMPANY_NOT_ACTIVE` exercitado e sem contas reais:** o primeiro usa a mesma dependência já verificada em outros RF; as contas dependem do RF-BE-008 e foram verificadas só com implementação simulada (fora do repositório). | IA | — | Repetir com o RF-BE-008. | — |
| D-184 | **Revisão por 2 agentes sem contexto** (22 + 19 arquivos): nenhum bloqueante; 3 achados importantes e vários menores, todos conferidos no código. Corrigidos: datas fora de 2000-01-01..2100-12-31 viram `400` (antes `primeiroVencimento` `9999-06-01` estourava o ano 10000 e dava `500`); total pequeno demais para as parcelas devolve `422 SALE_INSTALLMENT_TOO_SMALL` (antes saíam parcelas de `0.00`); `Atualizar` e `Confirmar` chamam as portas das outras features **antes** de abrir a transação com lock (cada porta abre outra conexão: 2 conexões por requisição esgotariam o pool padrão sob carga); o `flush` do `add` traduz `IntegrityError`. | Usuário (aprovou as 3 correções) | O `code` `SALE_INSTALLMENT_TOO_SMALL` e os limites de data não estão no RF-BE-007. | Limites de data e `code` novo são escolhas desta implementação: alinhar o RF. A validação fora do lock tem janela curta (cliente inativado entre a leitura e a gravação). | Sim |
| D-185 | **Tabela `sim_conta`** (sobra de simulação de contas a receber de uma sessão anterior, sem migration) removida do banco de dev a pedido do autor. | Usuário | — | — | — |

**Resultado da verificação (script HTTP no app real, PostgreSQL 16):** 45 cenários passam (42 + datas, parcela mínima e rascunho preservado) (total e arredondamento, snapshot, 400/422, confirmação sem itens e com total zero, numeração concorrente, imutabilidade, cancelamento, filtros, `CUSTOMER_HAS_HISTORY`/`ITEM_HAS_HISTORY`, `VERSION_CONFLICT`, `403` do financeiro). Com a porta simulada: falha na geração deixa a venda em `RASCUNHO`, sem número e sem auditoria; conta paga recusa o cancelamento. `ruff check` e `ruff format --check` passam.

### 3.16 RF-FE-007 — Registro de vendas (frontend)

| ID | Decisão | Autor | Alternativas / contexto | Ponto para repensar | Reversível? |
| --- | --- | --- | --- | --- | --- |
| D-186 | **Aritmética monetária em `shared/lib/moeda.js`** (e não em `shared/lib/money.js`, nome do RF): quantidade em milésimos e preço em centavos com `BigInt`, total da linha `(q × p + 500) / 1000` (*half-up*), soma e conversões. Conferido: `2,5 × 89,90 = 224,75`; `1,5 × 0,05 = 0,08`; `0,1 × 0,2 = 0,02`. | Usuário (escolheu entre as opções do plano) | Novo `money.js` só com a aritmética. | O RF cita `money.js`: o desvio deve constar no PR. | Fácil |
| D-187 | **Link `/contas-receber/:id` já exibido ao `ADMIN`**, como o RF manda, embora a rota só exista no RF-FE-008 (até lá cai em "Página não encontrada"). | Usuário | Sem link até o RF-FE-008. | Remover ou manter junto do RF-FE-008. | Fácil |
| D-188 | **`SALE_INSTALLMENT_TOO_SMALL`** (existe no backend, D-184, e não no RF-FE-007) tem mensagem própria no modal de confirmação, que permanece aberto (RNF-FE-29). | Usuário | Deixar cair na mensagem genérica. | O RF deveria listar o código. | Fácil |
| D-189 | **Campo de moeda extraído** do `ItemForm` para `shared/ui/MoedaInput` (como o RF prevê), sem mudar o comportamento do catálogo. `ListToolbar` só mostra "Situação" se receber `aoMudarSituacao`; `ConfirmModal` ganhou `rotuloCancelar`; `ComboboxBusca` ganhou `obrigatorio`; `features/clientes` exporta `useCliente` (nome do cliente do filtro `clienteId` da URL ao recarregar). | IA | Copiar o campo; guardar o nome do cliente na URL. | Mudanças em `shared/ui` afetam clientes, fornecedores e catálogo (só lint e build verificados). | Fácil |
| D-190 | **Itens em grade de linhas** (uma linha por item, cartão no celular), e não em `<table>`: um só DOM para os campos do `useFieldArray`, sem registrar cada campo duas vezes (tabela no desktop mais cartões no celular). O total é derivado com `useWatch` (sem `useEffect` nem estado duplicado). | IA | `<table>` no desktop e cartões duplicados no celular. | O RF fala em "tabela editável". | Médio |
| D-191 | **Rascunho gravado antes de confirmar:** "Confirmar venda" salva (POST ou PUT, só se há alterações) e abre o modal; em `/vendas/nova` o `id` e a `versao` ficam em estado local até a navegação. Os modais ficam **fora do `<Form>`**: eventos de portal borbulham na árvore do React e o `submit` do modal de parcelas salvaria o formulário. O `handleSubmit` é criado no clique, por causa de `react-hooks/refs`. | IA | Salvar só ao confirmar o modal. | Confirmar e desistir no modal deixa um rascunho gravado. | Médio |
| D-192 | **Mensagem de sucesso por `location.state`**, limpa depois de lida (`useConsumirMensagem`) para o F5 não repeti-la. Erro de rede ou 5xx na confirmação mantém o modal aberto, com as parcelas escolhidas; só rede e *timeout* falam de conexão (RNF-FE-29). | IA (achado da revisão) | Deixar o `state` no histórico. | Ordem entre `setQueryData` e `navigate` não verificada (pendência 39). | Fácil |
| D-193 | **Revisão por agente sem contexto** (24 arquivos): nenhum bloqueante; 1 importante (`<br />` dentro de `<dl>` na lista em cartões) e 15 menores, todos conferidos no código e corrigidos (títulos `h2`, `cliente` e `usuario` opcionais, `errors.itens.root`, "Recarregar dados" em `/vendas/nova`, spinner em "Confirmar venda", alvo "Abrir" sem `size="sm"`, rótulo "Cliente" obrigatório, etc.). Aceitos sem mudança: Enter grava o rascunho; digitar no seletor de cliente limpa o filtro. | Usuário (aprovou as correções) | — | A revisão linha a linha do autor (RNF-013) continua aberta. | — |

**Verificação feita:** `npm run lint`, `npm run format:check` e `npm run build` passam; script em Node conferiu cálculo, payload (`"2.500"`, `"89.90"`, sem totais), validações de linha, vencimento anterior à venda e fuso (`2026-12-10T02:30Z` em São Paulo = 09/12 23:30). **Não verificada:** a tela no navegador contra o backend (lista, formulário, modais, perfis, 360 px, teclado) e axe/Lighthouse.

## 4. Uso da IA: acertos, erros e lições

| Observação | Tipo | Registro |
| --- | --- | --- |
| A IA propôs `APP_ENV` com padrão `dev` (falha "aberta"); só a revisão apontou o risco. | Erro da IA | Corrigido em D-040. Lição: perguntar "o que acontece se esta variável faltar em produção?". |
| Mensagens de erro do SQLAlchemy incluíam parâmetros (e-mail) por padrão; a IA não habilitou `hide_parameters` de início. | Omissão | Corrigido em D-041; demonstrado antes/depois. |
| A IA listou o risco do `.env`/`APP_ENV` e do `hide_parameters` **na revisão pedida pelo autor**, não ao implementar. | Processo | A pergunta "o que preciso revisar?" revelou riscos que o plano não destacava. |
| O `uv init` gravou o e-mail pessoal no `pyproject.toml`. | Quase-vazamento | Removido antes do commit (D-032). Lição: revisar o *diff* de arquivos gerados por ferramentas. |
| Versões de bibliotecas posteriores ao conhecimento da IA. | Risco | Conferidas no `node_modules`/`uv` (D-052). |
| Os scripts de verificação ponta a ponta não estão no repositório. | Limitação | D-058. |
| Um servidor antigo ficou ocupando a porta 8080 e o novo falhou ao subir (o `seed` rodou, o bind falhou): a primeira verificação do RF-BE-002 bateu no código velho (500 no login do operador). | Falha de ambiente | Detectado pelo `500` e pelo log (`address already in use`); resolvido matando o processo pelo PID. Lição: conferir qual processo atende a porta antes de verificar. |
| `aoSalvar?.(await salvar.mutateAsync(...))`: com `aoSalvar` indefinido o JavaScript **não avalia o argumento**; a requisição de cadastro nunca saía e nenhum erro aparecia. | Erro da IA | Achado pelo teste ponta a ponta (sem requisição no *backend*) e corrigido (`await` em variável antes). Lição: **verificar o efeito no servidor**, não só a tela. |
| Usei a classe `border-lg-0`, que **não existe** no Bootstrap (uma linha escura apareceu no desktop). | Erro da IA | Visto na captura de tela; trocado por `<hr class="d-lg-none">`. Lição: conferir utilitários na documentação da versão. |
| O lint do React 19 (`react-hooks/refs`) rejeitou o `field` do `Controller` e o `ref` lido dentro do callback do `handleSubmit`. | Regra do projeto | Adaptado (`MaskedInput` recebe props soltas; guarda de envio no *handler* do evento). |
| Dois servidores Vite (portas 5173 e 5174) e Chrome de execuções anteriores ficaram vivos; testes de timing falsos (React mantém a tela antiga durante o carregamento *lazy*). | Falha de ambiente/teste | Esperar a tela estabilizar antes de ler o texto; encerrar processos por PID/porta. |
| `pkill -f` com o padrão presente na própria linha de comando derrubou o shell **de novo**. | Falha de ferramenta | Usar PID/porta (já anotado). |
| Escrevi expectativas erradas nos testes (33 ativos, não 31; a URL codifica espaço como `+`; reutilizei o CPF já cadastrado pelo seed) e instâncias antigas do Chrome de teste ficaram vivas e foram reutilizadas pelo script seguinte. | Falha de teste/ambiente | O resultado "FAIL" foi investigado antes de mexer no código: eram erros do teste, não da aplicação. Chrome encerrado pelas portas de depuração. |
| Na revisão por agente sem contexto do RF-BE-005 (~4 min), 1 achado importante (unicidade do código diferenciando caixa, herança do MySQL que o plano não traduziu) e 9 menores, todos confirmados (5 testados contra a API). | Acerto de processo | Corrigidos 7 (D-136, D-137, D-144, D-145 e OpenAPI), 1 registrado (D-143), 1 virou pendência (16). Lição: ao traduzir um RF de MySQL, conferir a *collation* padrão de **toda** coluna com `UNIQUE`, não só das pesquisáveis. |
| Na revisão por agente sem contexto do RF-BE-004 (~2 min), 7 achados menores, todos confirmados; 5 eram herdados de clientes (o mais relevante: a idempotência do `PATCH` de situação, que a minha verificação não pegou porque repeti o pedido com a versão já atualizada). | Acerto de processo | Corrigidos 4 (D-132 a D-134), 2 viraram pendência. Lição: ao testar idempotência, repetir **exatamente** o mesmo pedido. |
| Achei dados pessoais no log de acesso (o `q` das buscas) durante a verificação, mas registrei só no corpo do PR #8 como "fora do escopo", sem levar para as pendências. | Omissão da IA | Virou a pendência 18, depois de um alerta. Lição: **todo problema achado fora do escopo vira pendência no histórico** (seção 5), além de ser citado no PR. |
| A **revisão por agente sem contexto** (skill `revisao-linha-a-linha`) achou 5 defeitos importantes que a verificação ponta a ponta não pegou (edição sobrescrevendo outra pessoa, `ClienteSelect` quebrando com ↓ + Enter, "Tentar novamente" inalcançável, contraste e alvos < 44 px) e 13 menores. | Acerto de processo | 17 corrigidos e verificados no navegador (32 checagens), 1 rejeitado (D-125). Lição: quem implementou testa o que planejou; um revisor sem o plano procura o que não foi planejado. |
| No script de verificação, `Runtime.evaluate` com `returnByValue` de um **nó do DOM** lançava exceção, engolida como "falso": 4 FAIL falsos. | Falha de teste | Investigado antes de mexer no código (os cliques nos mesmos elementos passavam); o teste passou a converter para booleano. |
| `<dl>` no cartão mobile com dois "—" empilhados (telefone e e-mail vazios) ficou ambíguo. | Usabilidade | Visto na captura; agora só mostra o que existe, com rótulo visível. |
| Passei `'"default"'` ao `.collate()` do SQLAlchemy, que já cita o nome: o SQL ficou `COLLATE ""default""` e **toda busca por `q` deu 500**, enquanto o resto do roteiro passava. | Erro da IA | Visto no log do servidor; corrigido para `.collate("default")` e conferido o SQL compilado. Lição: **verificar cada caminho do contrato**, não só o caso feliz. |
| Meu filtro que removia o `422` padrão do FastAPI do OpenAPI removia **também** o `422 COMPANY_NOT_ACTIVE` documentado nas rotas. | Erro da IA | Achado por uma verificação do OpenAPI; o filtro agora remove só o `422` de `HTTPValidationError`. |
| A checagem de collation (pedida antes da implementação) **contrariou parte do ADR 0002** (ICU não faz `LIKE` no PG 16). | Acerto de processo | Evitou implementar a estratégia errada; virou o ADR 0006. Lição: validar a premissa de risco **antes** de codar. |
| Um comando `pkill -f` derrubou o próprio shell da sessão (padrão contido na linha de comando). | Falha de ferramenta | Sem impacto no repositório; passou a matar por PID/porta. |
| Divergência de fluxo: o README manda *squash* e `main` protegida; o autor optou por merge commit e branches mantidas. | Decisão consciente | D-010, D-011. |

---
| O subagente escreveu `venda` sem relationship e inseriu `item_venda` antes de `venda`: `ruff` e migrations passaram, mas a criação do rascunho respondia `500`. Só apareceu com o app rodando. | Erro da IA | Corrigido com `flush` após a venda (D-179). Lição: estilo e migrations não provam funcionamento; rodar o fluxo real antes de aceitar. |
| A revisão por agentes sem contexto achou 2 bugs que o script HTTP não cobria (`500` por data no ano 10000 e parcelas de `0.00`) e 1 risco de produção (2 conexões por requisição): estão em casos de borda e carga, não nos critérios de aceite. | Acerto do processo | Corrigidos em D-184. Lição: os cenários do RF não bastam; pedir também limites e carga. |
| A 1ª delegação ao subagente não fez nada porque o modo de plano ainda estava ativo; o relatório dele dizia isso, mas um resumo de agente pode soar como entrega. | Processo | Conferir o resultado do agente (arquivos e commits) antes de afirmar progresso. |

## 5. Pendências e pontos em aberto

1. **Alinhar com o professor/turma** que o backend é Python/FastAPI + PostgreSQL (D-001, D-005).
2. **RS256/JWKS** antes de qualquer segundo serviço validar tokens (D-030, RNF-094).
3. **Rever D-063/D-030**: reler o perfil no banco ou aceitar a janela de 15 min.
4. **Validar com o autor** os códigos novos (`COMPANY_NOT_FOUND`) antes de o RF-FE-002 depender deles (D-061).
5. **Contrato do CNPJ:** decidir se empresa e cliente aceitam máscara (D-069) e se `versao` deve começar sempre em 0 (D-068).
6. **Escolher um padrão** para documentos com/sem máscara entre empresa e cliente (D-102).
7. **Sincronizar** as duas implementações de CNPJ (Python e JavaScript) se uma mudar (D-092).
8. **Validar o deploy** no Render/Netlify (Dockerfile e rewrite de `/api` não testados em produção).
9. **Confirmar no Render** `CREATE EXTENSION unaccent` e *collation* ICU antes do primeiro deploy (ADR 0006, D-101).
10. **Rodar axe/Lighthouse** e registrar o resultado no PR do RF-FE-001 (não foi verificado).
11. **Rodar axe/Lighthouse** na barra, no formulário e nas páginas de acesso negado/aguardando (RF-FE-002; não medido).
12. **Rodar axe/Lighthouse** na lista, no formulário e no `ClienteSelect` (RF-FE-003; não medido).
13. **Exercitar `CUSTOMER_HAS_HISTORY` de verdade** quando existir o primeiro módulo com vínculos (vendas): hoje só por resposta simulada (D-115).
14. **Decidir se os scripts de verificação** entram no repositório antes da fase de testes (D-058).
15. **Exercitar `SUPPLIER_HAS_HISTORY` de verdade** quando existir compras ou contas a pagar (D-130).
16. **Verificadores de vínculo** (clientes, fornecedores e itens): os remotos (compras no Suprimentos, por API) hoje rodariam com a linha travada e uma exceção viraria `500` genérico; ao criar o primeiro, definir timeout, erro de negócio específico e, se possível, consulta fora do *lock*. O registro global também não evita registrar o mesmo verificador duas vezes (ex.: `create_app` chamado várias vezes em testes). (Revisões do RF-BE-004 e do RF-BE-005.)
17. **Descrição geral da API (`main.py`)** diz que a consulta continua permitida sem empresa ativa, mas as consultas respondem `422 COMPANY_NOT_ACTIVE` (D-104): alinhar texto ou comportamento.
18. **Dados pessoais no log de acesso (RNF-025, LGPD):** o uvicorn registra a URL completa de cada requisição, inclusive o `q` das buscas (`GET /api/v1/clientes?q=529.982...`), e assim nomes e CPFs/CNPJs vão para o log. Vale também em **produção**: o `CMD` do `meunegocio360-core/Dockerfile` sobe o uvicorn sem `--no-access-log` e o código não altera o `log_config`. Cada nova busca (fornecedores, catálogo) amplia o problema. Decidir antes do primeiro deploy: desligar o log de acesso ou filtrar/mascarar a *query string* (ex.: um filtro no logger `uvicorn.access` que remova `q`). Visto na verificação do RF-BE-003/RF-FE-003 e citado só no PR #8; registrado aqui depois de um alerta.
19. **Exercitar `ITEM_HAS_HISTORY` de verdade** quando existir vendas ou compras (hoje só com verificador simulado, RF-BE-005).
20. **Revisar linha a linha** o código gerado (RNF-013): `refresh.py`, `login.py`, `shared/security.py`, `shared/errors.py`, `sessionManager.js`, `client.js`.
21. **Verificar no navegador o RF-FE-006** (3 roteiros do plano: menu por perfil e conta, menu recolhido/skip link/Sair, rodapé): lint, formatação e build passaram, mas o comportamento ainda não foi exercitado.
22. **Rodar axe/Lighthouse** e testar com leitor de tela a barra e o rodapé novos (RF-FE-006; não medido).

23. **Telas de erro de conexão** (`EmpresaProvider` e `SessionRestoreError`) seguem com `min-vh-100` próprio e sem rodapé: o RF-FE-006 cita "páginas de erro" entre as que têm rodapé, mas também diz que as transitórias não têm; decidir se são transitórias (RF-FE-006).
24. **Completar a verificação do RF-FE-004** no que o Chrome headless não cobriu: perfil `ADMIN` nas telas de fornecedores e largura de 768 px (os 3 roteiros e a paridade de clientes passaram, ver 5.1).
25. **Exercitar `SUPPLIER_HAS_HISTORY` de verdade** no frontend quando existir compras ou contas a pagar (hoje só com a resposta simulada no DevTools; junto da 15).
26. **Rodar axe/Lighthouse** na lista, no formulário e no seletor de fornecedores (RF-FE-004; não medido).
27. **Exercitar `ITEM_HAS_HISTORY` de verdade** no frontend quando existir vendas ou compras (hoje só com a resposta simulada no DevTools; junto da 19).
28. **Filtro de categoria limitado a 100 categorias ativas** (limite da API, D-172): trocar por um seletor com busca se o catálogo crescer.
29. **Rodar axe/Lighthouse** na lista, no formulário, nas categorias e no seletor do catálogo (RF-FE-005; não medido), e testar o formulário com leitor de tela.

30. **Contas a receber de verdade (RF-BE-007):** a confirmação e o cancelamento só foram exercitados com uma implementação simulada de `ContasReceberDaVenda`; verificar de ponta a ponta no RF-BE-008. Também exercitar `CUSTOMER_HAS_HISTORY`/`ITEM_HAS_HISTORY` com contas (a venda já os exercita, itens 13 e 19 do histórico).
31. ~~Vencimento das parcelas em fim de mês~~ decidido: soma ao primeiro vencimento (D-182); mover para resolvidas.
32. **`COMPANY_NOT_ACTIVE` na venda** não foi exercitado nesta sessão (RF-BE-007): repetir na verificação manual no Swagger.
33. **Verificador de vínculo e vendas criadas em paralelo (cliente/catálogo, código anterior ao RF-BE-007):** o `existe_vinculo` lê em sessão separada; uma venda criada ao mesmo tempo pode passar na verificação e o `DELETE` falhar na FK com erro cru. Traduzir a `IntegrityError` do `delete` para `*_HAS_HISTORY`.
34. **Verificação manual dos 3 testes no Swagger** (RF-BE-007) ainda não feita pelo autor; só o script HTTP foi rodado.
35. **Pool de conexões (`shared/db.py`):** sem `pool_size`/`max_overflow`/`pool_timeout` configurados (padrão 5 + 10, 30 s) e com N+1 de sessões nas portas de leitura (`obter_ativo` por item). Revisar com carga; considerar `obter_ativos` em lote no catálogo.
36. **Detalhe da venda depois do commit:** `montar` lê usuários e contas depois de gravar; se falhar, o cliente recebe `500` com a operação já feita. Aceito por ora.
37. **`q` da listagem de vendas** vira `cliente_id IN (...)` sem limite: com termo curto e muitos clientes, a lista fica grande.
38. **Verificar o RF-FE-007 no navegador** contra o backend local: perfis (financeiro vê "Acesso negado"), os 20 cenários do RF, duplo clique, 409 em duas abas, `ITEM_INVALID` (inativar o item em outra aba), `SALE_HAS_PAID_RECEIVABLES` simulado no DevTools, teclado e 360 px. Também a mudança em `ListToolbar`, `ConfirmModal`, `ComboboxBusca` e `ItemForm` nas telas de clientes, fornecedores e catálogo (só lint e build verificados).
39. **Ordem entre cache e `navigate` ao confirmar** (RF-FE-007): ao confirmar um rascunho de `/vendas/:id`, o `setQueryData` troca a tela para o detalhe antes do `navigate`; conferir se aparece "Venda nº N confirmada." e não "Rascunho salvo.". Idem: ao excluir, o `removeQueries` pode piscar "Venda não encontrada".
40. **Rodar axe/Lighthouse** na lista, no formulário (com itens), no detalhe e nos modais de vendas (RF-FE-007; não medido), e testar com leitor de tela.
41. **Link das contas a receber** no detalhe da venda aponta para `/contas-receber/:id` (RF-FE-008); até lá cai em "Página não encontrada" para o `ADMIN` (D-187). Contas reais só aparecem com o RF-BE-008.
42. **`npm audit` no frontend** (RNF-026, pré-existente, fora do escopo do RF-FE-007): `cross-spawn` 7.0.0–7.1.0 (crítica, injeção de comando só no Windows) e `minimatch` (baixa), ambos transitivos de ferramentas de desenvolvimento; o resultado é o mesmo sem as mudanças deste RF. Decidir `npm audit fix` em um PR de dependências.
43. **Rascunho gravado ao abrir o modal de confirmação** (D-191): desistir no modal deixa o rascunho salvo; avaliar se a lista deve sinalizar ou se basta.

### 5.1 Resolvidas

- **Verificação do RF-FE-004 e paridade de clientes** após a extração para `shared/cadastro` (D-158): os 3 roteiros do README rodaram em Chrome headless (CDP) contra o backend e o Vite reais; todos os checks passaram (acesso por perfil sem requisição, cadastro, busca sem acento, paginação, `SUPPLIER_HAS_HISTORY` simulado, seletor, clientes iguais ao RF-FE-003, 360 px sem rolagem horizontal). Script descartável fora do repositório (D-058).
- **Validar a busca sem acento no PostgreSQL** (collation ICU não determinística + `unaccent`, ADR 0002): feito antes do RF-BE-003; a estratégia foi ajustada no [ADR 0006](./adr/0006-busca-sem-acento-e-caixa.md) (D-100). O que falta confirmar no Render está no item 9.
- **Ordem de merge** do adendo `feat/rf-be-002-empresas-inativas` e do `feat/rf-fe-002-empresa`: mergeados nessa ordem (PR #5 e PR #6).
