<p align="center">
  <img src="./assets/logo_meunegocio360_v1.png" alt="MeuNegócio360" width="600">
</p>

Sistema comercial de gestão de clientes, serviços e suprimentos para pequenas e médias empresas, desenvolvido com uso assistido de IA em todas as etapas do ciclo de desenvolvimento (requisitos, código, testes, revisão e deploy).

Este README descreve **como o projeto é organizado e como trabalhar nele**. O que o sistema deve fazer (requisitos funcionais e não funcionais) está em [`docs/requisitos/`](./docs/requisitos).

> **Este fork usa backend em Python (FastAPI) e banco PostgreSQL.** Os requisitos originais foram escritos para Java/Spring/MySQL: seu comportamento, contratos e critérios de aceite continuam valendo, e as decisões que adaptam a tecnologia estão em [`docs/adr/`](./docs/adr) (equivalências em [ADR 0001](./docs/adr/0001-backend-python-fastapi.md)). Cada arquivo de requisito de backend traz um aviso apontando para elas.

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Arquitetura](#2-arquitetura)
3. [Stack tecnológica](#3-stack-tecnológica)
4. [Estrutura do projeto](#4-estrutura-do-projeto)
5. [Primeiros passos](#5-primeiros-passos)
6. [Contribuições](#6-contribuições)
7. [Implantação](#7-implantação)
8. [Documentação](#8-documentação)

## 1. Visão geral

O MeuNegocio360 é organizado em três módulos de negócio:

| Módulo | Objetivo | Funcionalidades previstas |
| --- | --- | --- |
| **Núcleo** | Base empresarial | Gestão de usuários, clientes, fornecedores, produtos, serviços, vendas, contas (a pagar e a receber), fluxo de caixa e dashboard. |
| **Serviços** | Operação de serviços | Gestão de técnicos, equipamentos, solicitações, ordens de serviço (OS), execução, evidências, aceite e faturamento da OS. |
| **Suprimentos** | Estoque e compras | Movimentações, estoque mínimo, inventário, compras, reposição, curva ABC, giro e alertas. |

Estado atual: apenas o **Núcleo** (`meunegocio360-core`) e o frontend (`meunegocio360-js`) existem. Serviços e Suprimentos serão implementados futuramente. A base parte do esqueleto mínimo do backend (FastAPI) e do projeto gerado pelo Vite; as funcionalidades entram requisito a requisito, conforme o índice em [`docs/requisitos-gerais.md`](./docs/requisitos/GERAIS.md#2-requisitos-funcionais).

## 2. Arquitetura

O sistema segue uma arquitetura de **microsserviços**, consumida por **um único frontend** (SPA):

| Serviço | Pasta | Responsabilidade | Estado |
| --- | --- | --- | --- |
| Núcleo | `meunegocio360-core` | Identidade e autenticação, usuários, clientes, fornecedores, produtos, serviços (catálogo), vendas, contas, fluxo de caixa e dashboard. | Em desenvolvimento |
| Serviços | `meunegocio360-servicos` | Técnicos, equipamentos, solicitações, OS, execução, evidências, aceite e faturamento da OS. | Futuro |
| Suprimentos | `meunegocio360-suprimentos` | Movimentações, estoque mínimo, inventário, compras, reposição, curva ABC, giro e alertas. | Futuro |

Cada serviço tem código, build, banco de dados e implantação próprios. As regras que governam essa separação (banco por serviço, contratos versionados, emissão de tokens pelo Núcleo etc.) estão nos [requisitos de arquitetura](./docs/requisitos/GERAIS.md#32-microsserviços).

### Decisões de arquitetura

| Decisão | Resumo |
| --- | --- |
| Microsserviços | Um serviço por módulo de negócio, no formato monorepo (uma pasta por serviço). Cada serviço é autocontido e pode ser separado em repositório próprio sem mudança de código. |
| API REST *stateless* | Versionada em `/api/v1`, documentada em OpenAPI. |
| Backend em Python | FastAPI, SQLAlchemy síncrono e Alembic ([ADR 0001](./docs/adr/0001-backend-python-fastapi.md), [ADR 0003](./docs/adr/0003-sqlalchemy-sincrono-e-alembic.md)). |
| Banco PostgreSQL | Um banco por serviço, no lugar do MySQL dos requisitos originais ([ADR 0002](./docs/adr/0002-banco-postgresql.md)). |
| Swagger UI em `/docs` | Principal forma de testar o backend manualmente ([ADR 0005](./docs/adr/0005-swagger-em-docs.md)). |
| Autenticação | JWT de acesso de curta duração e refresh token rotativo em cookie `HttpOnly`, emitidos pelo Núcleo. Detalhes em [RF-BE-001](./docs/requisitos/backend/RF-BE-001.md). |
| Frontend em JavaScript | Sem TypeScript. Contratos de dados são documentados por OpenAPI e *schemas* Zod. |
| Estilos com Bootstrap | Toda a interface é construída sobre o Bootstrap 5, com a identidade visual aplicada no tema. Ver [requisitos do frontend](./docs/requisitos/frontend/RNF-FE.md#2-estilos-e-identidade-visual). |
| Mesma origem para a API | O navegador sempre chama a API por caminho relativo (`/api`): em desenvolvimento, o servidor do Vite repassa a chamada ao backend; em produção, o Netlify faz o repasse ao Render. Assim o cookie de refresh permanece *first-party* com `SameSite=Strict`. |
| Implantação | Frontend no Netlify e backend no Render (seção [Implantação](#7-implantação)). |

Decisões novas e relevantes DEVEM ser registradas como ADR em `docs/adr/` (ver [RNF-070](./docs/requisitos/GERAIS.md#39-documentação)).

## 3. Stack tecnológica

| Camada | Tecnologia |
| --- | --- |
| Backend (cada serviço) | Python 3.12+, FastAPI (uvicorn), Pydantic v2, SQLAlchemy 2.x (síncrono), Alembic, `uv`, Ruff. Bibliotecas de autenticação, agendamento e demais entram no [RF-BE-001](./docs/requisitos/backend/RF-BE-001.md#dependências-introduzidas) |
| Banco de dados | PostgreSQL 16+, um banco por serviço |
| Frontend | React 19, Vite, JavaScript, Bootstrap 5 |
| Ambiente local | Docker Compose (PostgreSQL) |
| Implantação | Netlify (frontend) e Render (backend, via Docker) |
| IDE | Visual Studio Code, com extensões de linguagem e de assistente de IA |

As versões de cada biblioteca são as do `pyproject.toml`/`uv.lock` (backend) e do `package.json` (frontend). Bibliotecas adicionais são introduzidas por cada requisito que as exige ([RNF-015](./docs/requisitos/GERAIS.md#33-dependências)).

## 4. Estrutura do projeto

```
meunegocio360/
├── docs/
│   ├── requisitos/
│   │   ├── GERAIS.md             # RNF de todo o projeto, índice e template de RF
│   │   ├── backend/              # RNF-BE.md e um arquivo por RF (RF-BE-NNN.md)
│   │   └── frontend/             # RNF-FE.md e um arquivo por RF (RF-FE-NNN.md)
│   └── adr/                      # registros de decisões de arquitetura (ADR)
├── meunegocio360-core/           # microsserviço Núcleo (FastAPI)
├── meunegocio360-servicos/       # (futuro) microsserviço Serviços
├── meunegocio360-suprimentos/    # (futuro) microsserviço Suprimentos
├── meunegocio360-js/             # frontend único (React + Vite)
│   └── .env.example              # variáveis públicas do frontend (VITE_*)
├── compose.yaml                  # infraestrutura local (PostgreSQL do Núcleo)
├── .env.example                  # variáveis de ambiente do backend e do compose
├── .gitignore                    # ignora .env e arquivos locais
├── AGENTS.md                     # instruções de contexto para assistentes de IA
└── README.md                     # este arquivo
```

### Backend (cada serviço)

Pacote raiz do Núcleo: `meunegocio360_core`, organizado por funcionalidade (*package by feature*):

```
meunegocio360-core/
├── pyproject.toml, uv.lock     # dependências e configuração do Ruff
├── alembic.ini
├── migrations/versions/        # revisões Alembic (0001_..., 0002_...)
├── Dockerfile                  # (RNF-100)
└── src/meunegocio360_core/
    ├── main.py                 # aplicação FastAPI, middlewares, routers
    ├── <feature>/              # ex.: auth, usuario, cliente, produto
    │   ├── api/                # routers, schemas Pydantic de entrada/saída
    │   ├── application/        # casos de uso (serviços de aplicação), transações
    │   ├── domain/             # entidades, regras de negócio, interfaces de repositório
    │   └── infra/              # modelos e repositórios SQLAlchemy, adaptadores externos
    └── shared/                 # transversais: erros, segurança, configuração, auditoria
```

A configuração vem de variáveis de ambiente (`pydantic-settings`); o `.env` da raiz, quando existe (só em desenvolvimento), é lido, e as variáveis do ambiente do processo prevalecem sobre ele. `APP_ENV` (`dev`, `test` ou `prod`) é **obrigatória**: sem ela o backend não inicia (fail fast, RNF-BE-32), para que um deploy esquecido nunca suba como `dev`.

### Frontend

```
meunegocio360-js/src
├── app/                        # bootstrap: providers, roteador, layout raiz
├── features/
│   └── <feature>/              # ex.: auth, clientes, produtos
│       ├── api/                # chamadas HTTP da feature
│       ├── components/         # componentes exclusivos da feature
│       ├── hooks/              # hooks da feature (useLogin, useAuth ...)
│       ├── pages/              # telas roteáveis
│       ├── schemas.js          # schemas Zod
│       └── index.js            # API pública da feature
├── shared/
│   ├── ui/                     # componentes compartilhados (sobre react-bootstrap)
│   ├── cadastro/               # cadastro de pessoa com documento (lista, formulário, seletor, API e hooks), configurado por cliente e fornecedor
│   ├── lib/                    # cliente HTTP, utilitários
│   └── styles/                 # tema do Bootstrap (theme.scss) e estilos globais
└── test/                       # configuração e dados de teste (fase de testes)
```

As regras que justificam essa organização estão em [RNF-010, RNF-011](./docs/requisitos/GERAIS.md#31-arquitetura-e-qualidade-de-código), [RNF-BE-01 a 05](./docs/requisitos/backend/RNF-BE.md#1-arquitetura) e [RNF-FE-01 a 09](./docs/requisitos/frontend/RNF-FE.md#1-arquitetura).

## 5. Primeiros passos

### Pré-requisitos

Python 3.12 ou superior, [`uv`](https://docs.astral.sh/uv/), Node.js 22 LTS (22.22 ou superior, exigido por Vite 8, ESLint 10 e React Router 8) com npm, Docker com Docker Compose, Git e Visual Studio Code.

### Passo a passo

```bash
# 1. Variáveis de ambiente (preencha as senhas e o JWT_SECRET; o .env nunca é versionado)
cp .env.example .env
cp meunegocio360-js/.env.example meunegocio360-js/.env.local

# 2. Banco de dados do Núcleo (PostgreSQL em contêiner)
docker compose up -d

# 3. Backend (na pasta do serviço; APP_ENV=dev vem do .env)
cd meunegocio360-core
uv sync
uv run alembic upgrade head
uv run uvicorn meunegocio360_core.main:app --reload --port 8080

# 4. Frontend (em outro terminal)
cd meunegocio360-js
npm install
npm run dev
```

A descrição de cada variável está comentada em [`.env.example`](./.env.example) e em [`meunegocio360-js/.env.example`](./meunegocio360-js/.env.example). Com tudo no ar: backend em `http://localhost:8080` (**Swagger UI em `/docs`**, a principal forma de testar a API; use o botão *Authorize* com o `accessToken` do login) e frontend em `http://localhost:5173`. Endpoints e telas existem à medida que os requisitos são implementados.

### Comandos úteis

| Onde | Comando | Para quê |
| --- | --- | --- |
| Raiz | `docker compose up -d` / `docker compose down` | Sobe / para o PostgreSQL (mantém os dados). |
| Raiz | `docker compose down -v` | Para e **apaga** os dados locais do banco. |
| `meunegocio360-core` | `uv run ruff format --check . && uv run ruff check . && uv run alembic check` | Verificações do backend (formatação, lint e migrations em dia; ampliadas na fase de testes). Disponível a partir de [RF-BE-001](./docs/requisitos/backend/RF-BE-001.md). |
| `meunegocio360-core` | `uv run ruff format .` | Formata o código (a partir de RF-BE-001). |
| `meunegocio360-core` | `uv run alembic upgrade head` | Aplica as migrations ao banco local. |
| `meunegocio360-js` | `npm run lint` | Verifica o código com ESLint. |
| `meunegocio360-js` | `npm run build` | Gera o build de produção em `dist/`. |
| `meunegocio360-js` | `npm run format` | Formata com Prettier (disponível a partir de [RF-FE-001](./docs/requisitos/frontend/RF-FE-001.md)). |

Scripts de teste serão acrescentados na fase de testes (ver [Contribuições](#6-contribuições)).

### Verificação manual da autenticação na Swagger UI (RF-BE-001)

1. Com banco e backend no ar (`APP_ENV=dev`, o *seed* cria `admin@meunegocio360.com.br` e `usuario@meunegocio360.com.br` com as senhas `SEED_*` do `.env`), abra `http://localhost:8080/docs`.
2. Em `POST /api/v1/auth/login`, use *Try it out* com o e-mail e a senha de seed. O navegador guarda o cookie `mn360_refresh` (HttpOnly, restrito a `/api/v1/auth`); o `accessToken` aparece no corpo.
3. Clique em **Authorize** (cadeado), cole o `accessToken` (sem o prefixo `Bearer`) e chame `GET /api/v1/auth/me`.
4. `POST /api/v1/auth/refresh` e `POST /api/v1/auth/logout` não têm corpo e usam o cookie; a Swagger envia `Origin: http://localhost:8080`, que já consta em `CORS_ALLOWED_ORIGINS` no `.env.example`. Como o cookie é `SameSite=Strict`, teste sempre pela própria Swagger do backend (mesma origem).

Os cenários de erro (senha errada, bloqueio, reuso de refresh token, origem não permitida) estão no roteiro do Postman abaixo e nos critérios de aceite do RF.

### Verificação manual da autenticação no Postman (RF-BE-001)

1. Copie `.env.example` para `.env` e preencha `DB_PASSWORD`, `JWT_SECRET` (ao menos 32 bytes) e as senhas `SEED_*` (8 a 72 caracteres). Para testar por HTTP local, configure `APP_AUTH_COOKIE_SECURE=false`; essa opção só é permitida no perfil `dev`.
2. Execute `docker compose up -d` e inicie o backend com o perfil `dev`. Crie um ambiente Postman com `baseUrl=http://localhost:8080` e `accessToken` vazio.
3. Envie `POST {{baseUrl}}/api/v1/auth/login`, com `Content-Type: application/json` e corpo `{"email":"admin@meunegocio360.com.br","senha":"{{senhaAdmin}}"}`. Guarde a senha de seed em variável local/secret do Postman. Verifique `200`, `tokenType`, `expiresIn` e `usuario`; o `accessToken` deve ser salvo na variável de ambiente. O refresh deve aparecer somente no cookie `mn360_refresh`.
4. Envie `GET {{baseUrl}}/api/v1/auth/me`; na aba **Authorization**, escolha autenticação por token e informe `{{accessToken}}`. Espere `200` e os mesmos dados de `usuario`. Sem autenticação, espere `401`, `WWW-Authenticate` e `application/problem+json`.
5. Envie `POST {{baseUrl}}/api/v1/auth/refresh` sem corpo. O Postman deve enviar o cookie automaticamente. Confira `200`, novo access token e rotação do cookie; salve novamente o access token. O refresh token não deve aparecer no JSON.
6. Envie `POST {{baseUrl}}/api/v1/auth/logout`; confira `204` e expiração do cookie. Uma nova chamada de refresh sem cookie deve responder `401` e limpar o cookie.
7. Verifique validação com login inválido (`400`, `VALIDATION_ERROR`) e senha errada/e-mail inexistente (mesmo `401`, `INVALID_CREDENTIALS`). Para reuso: copie o cookie antigo antes de renovar, reutilize-o depois da rotação e confirme `401`; a família inteira deve deixar de renovar.
8. Verifique bloqueio por último: faça cinco tentativas consecutivas com senha incorreta e confira `401`; a tentativa seguinte deve retornar `429`, `ACCOUNT_TEMPORARILY_LOCKED` e `Retry-After`. Para validar `403`, envie `Origin: https://origem-nao-permitida.example` em refresh/logout. Ambos os casos podem ser inspecionados no corpo de problema.

Para salvar o token de acesso automaticamente nas respostas de login e refresh, use em **Scripts > Post-response**:

```javascript
if (pm.response.code === 200) {
  pm.environment.set("accessToken", pm.response.json().accessToken);
}
```

### Verificação manual da empresa na Swagger UI (RF-BE-002)

Pré-requisitos: banco e backend no ar (`APP_ENV=dev`), `/docs` aberto e o *seed* com os três usuários: `admin@meunegocio360.com.br` (`ADMIN`), `usuario@meunegocio360.com.br` (`OPERADOR_COMERCIAL`) e `financeiro@meunegocio360.com.br` (`OPERADOR_FINANCEIRO`), com as senhas `SEED_*` do `.env`. O *seed* **não** cria empresa. Para trocar de usuário, faça novo login e use **Authorize** de novo (*Logout* no diálogo antes).

1. **Primeiro cadastro e unicidade (ADMIN):** `GET /empresa` → `404 COMPANY_NOT_REGISTERED`; `POST /empresa` com `cnpj` `11222333000180` → `400 VALIDATION_ERROR` com erro em `cnpj`; `POST` com `razaoSocial` e `cnpj` `11222333000181` → `201` com `ativa: true`, `fusoHorario` `America/Sao_Paulo`, `moeda` `BRL` e cabeçalho `Location`; `GET` → `200`; `POST` com o mesmo CNPJ → `409 COMPANY_CNPJ_DUPLICATE`; `POST` com outro CNPJ válido (`11444777000161`) → `409 COMPANY_ALREADY_ACTIVE`.
2. **Edição, controle otimista e ciclo de vida (ADMIN):** `PUT /empresa/{id}` com `versao` 0 → `200` e `versao` 1; repetir com `versao` 0 → `409 VERSION_CONFLICT`; `PATCH /empresa/{id}/situacao` com `{"ativa": false, "versao": 1}` → `200`; `GET` → `404`; `POST` de uma segunda empresa (`11444777000161`) → `201`; reativar a primeira → `409 COMPANY_ALREADY_ACTIVE`; inativar a segunda e reativar a primeira → `200`.
3. **Autorização por perfil e perfis migrados:** logado como `usuario@` e depois como `financeiro@`: `GET /empresa` → `200`; `POST`, `PUT` e `PATCH` → `403 ACCESS_DENIED`; `GET /auth/me` mostra `OPERADOR_COMERCIAL` / `OPERADOR_FINANCEIRO` (o perfil `USUARIO` não existe mais); sem **Authorize** → `401`.
4. **Empresas inativas e reativação (ADMIN, adendo do fork):** com uma empresa inativada, `GET /empresa/inativas` → `200` paginado (`content`, `page`, `size`, `totalElements`, `totalPages`) com `id` e `versao`; `sort=senhaHash,asc` ou `size=101` → `400 VALIDATION_ERROR`; `PATCH /empresa/{id}/situacao` com `{"ativa": true, "versao": <versao da lista>}` → `200`; como `usuario@`/`financeiro@` → `403 ACCESS_DENIED`.

### Cadastro de empresa no Postman (RF-BE-002)

Use um banco de desenvolvimento com as migrations V1–V4 aplicadas e sem empresa ativa. O seed `dev` disponibiliza as contas `admin@meunegocio360.com.br`, `usuario@meunegocio360.com.br` (`OPERADOR_COMERCIAL`) e `financeiro@meunegocio360.com.br` (`OPERADOR_FINANCEIRO`); senhas são as variáveis secretas `SEED_ADMIN_SENHA`, `SEED_USUARIO_SENHA` e `SEED_FINANCEIRO_SENHA` do `.env`. Não inclua senhas em exemplos ou coleções compartilhadas.

Configure no ambiente Postman `baseUrl=http://localhost:8080`. Para cada fluxo, obtenha um token usando `POST {{baseUrl}}/api/v1/auth/login` com o e-mail e a senha daquele perfil; nas chamadas seguintes, envie a variável `{{accessToken}}` no cabeçalho de autorização como token JWT. As requisições de escrita usam este corpo válido:

```json
{
  "razaoSocial": "Comércio Exemplo Ltda",
  "cnpj": "11222333000181"
}
```

1. **ADMIN — cadastro e ciclo de vida:** `GET /api/v1/empresa` deve iniciar com `404 COMPANY_NOT_REGISTERED`. Antes do cadastro válido, envie o corpo com CNPJ `11222333000180`; espere `400 VALIDATION_ERROR`, com erro no campo `cnpj`. Envie `POST /api/v1/empresa` com o corpo acima e espere `201`, `Location`, `ativa: true`, `fusoHorario: "America/Sao_Paulo"` e `moeda: "BRL"`. Salve o `id` e `versao` da resposta. Enquanto a primeira empresa estiver ativa, tente cadastrar outra com CNPJ válido `11444777000161`; espere `409 COMPANY_ALREADY_ACTIVE`. `GET` deve retornar `200`. Envie `PUT /api/v1/empresa/{{empresaId}}` com os campos do cadastro, `nomeFantasia` atualizado e a versão atual; espere `200` e incremento de `versao`. Repita com a versão antiga para confirmar `409 VERSION_CONFLICT`. Envie `PATCH /api/v1/empresa/{{empresaId}}/situacao` com `{"ativa":false,"versao":<versao-atual>}`; espere `200` e depois `GET` com `404 COMPANY_NOT_REGISTERED`. Tente cadastrar outra vez com o CNPJ da empresa inativa e espere `409 COMPANY_CNPJ_DUPLICATE`. Cadastre então a segunda empresa com CNPJ `11444777000161`; espere `201`. Tente reativar a primeira enquanto a segunda está ativa e espere `409 COMPANY_ALREADY_ACTIVE`. Por fim, inative a segunda e reative a primeira usando as versões retornadas; confirme `200` e deixe a primeira ativa para os testes seguintes.
2. **OPERADOR_COMERCIAL — consulta sem escrita:** faça login como `usuario@meunegocio360.com.br`; `GET /api/v1/empresa` deve retornar `200`. Envie um `POST /api/v1/empresa` com o corpo válido acima; espere `403 ACCESS_DENIED`.
3. **OPERADOR_FINANCEIRO — consulta sem escrita:** faça login como `financeiro@meunegocio360.com.br`; `GET /api/v1/empresa` deve retornar `200`. Envie `PATCH /api/v1/empresa/{{empresaId}}/situacao` com `{"ativa":false,"versao":0}`; espere `403 ACCESS_DENIED`.

Os erros usam `application/problem+json`. Não limpe volumes de banco com dados que precisem ser preservados; prepare um banco de desenvolvimento sem empresa ativa para o primeiro fluxo.

### Verificação manual de clientes na Swagger UI (RF-BE-003)

Pré-requisitos: banco e backend no ar (`APP_ENV=dev`), `/docs` aberto, **empresa ativa** cadastrada (como `admin@`, `POST /empresa`) e os usuários do *seed*. Clientes são acessíveis a `admin@` e `usuario@` (operador comercial); `financeiro@` recebe `403`. Para trocar de usuário: faça o login e use **Authorize** de novo (*Logout* no diálogo antes).

1. **Cadastro, validação e permissões (`usuario@`):** `POST /clientes` com `tipoPessoa` `FISICA`, `nome` "Maria da Silva" e `documento` `529.982.247-25` → `201`, `Location` e `documento` `52998224725`, `ativo` `true`; com `JURIDICA` e `11222333000181` → `201`; `FISICA` com `11222333000181` ou com CPF `52998224724` → `400` com erro em `documento`; o mesmo CPF com e sem máscara → `409 CUSTOMER_DOCUMENT_DUPLICATE`; como `financeiro@` → `403 ACCESS_DENIED`; sem **Authorize** → `401`; com a empresa inativada (`admin@`, `PATCH /empresa/{id}/situacao`) → `422 COMPANY_NOT_ACTIVE`.
2. **Busca, listagem e situação:** crie "José Antônio" (CPF `111.444.777-35`). `GET /clientes?q=jose antonio`, `q=JOSÉ`, `q=111.444` e `q=11144` o encontram; um cliente "João 100% Útil" só aparece com `q=100%`; a listagem padrão traz apenas ativos ordenados por `nome` (sem distinguir acento/caixa), com `page`, `size`, `totalElements` e `totalPages`; `situacao=INATIVO` e `TODOS`; `size=101` e `sort=senha` → `400`. `PATCH /clientes/{id}/situacao` com `{"ativo": false, "versao": 0}` → o cliente some da listagem padrão e continua em `GET /clientes/{id}`; reativar o traz de volta.
3. **Edição, exclusão e isolamento por empresa:** `PUT /clientes/{id}` com `versao` `0` → `200` com `versao` `1`; repetir com `versao` `0` → `409 VERSION_CONFLICT`; `DELETE` de um cliente sem vínculos → `204`, e `GET` → `404 CUSTOMER_NOT_FOUND`. Isolamento: com um cliente na empresa A, como `admin@` inative a A (`PATCH /empresa/{id}/situacao`) e cadastre a B (`POST /empresa`, outro CNPJ): o `GET` do cliente da A passa a dar `404`. (`CUSTOMER_HAS_HISTORY` é exercitado na verificação das vendas, abaixo: cliente usado em uma venda não pode ser excluído, só inativado.)

### Verificação manual de fornecedores na Swagger UI (RF-BE-004)

Pré-requisitos: banco e backend no ar (`APP_ENV=dev`, migrations até `0006`), `/docs` aberto, **empresa ativa** cadastrada e os usuários do *seed*. Fornecedores são acessíveis a `admin@` e `financeiro@` (operador financeiro); `usuario@` (operador comercial) recebe `403`, o **inverso** de clientes. Para trocar de usuário: faça o login e use **Authorize** de novo.

1. **Cadastro, validação, duplicidade e perfis (`financeiro@`):** `POST /fornecedores` com `tipoPessoa` `JURIDICA`, `nome` "Distribuidora Álfa Ltda" e `documento` `11.222.333/0001-81` → `201`, `Location` e `documento` `11222333000181`; com `11.222.333/0001-82` (dígito errado) ou com `FISICA` e o mesmo CNPJ → `400 VALIDATION_ERROR` com erro em `documento`; o mesmo CNPJ com e sem máscara → `409 SUPPLIER_DOCUMENT_DUPLICATE` (também depois de inativar o primeiro). Como `usuario@`, `POST /clientes` com esse CNPJ → `201` (a unicidade é por entidade) e `GET /fornecedores` → `403 ACCESS_DENIED`. Com a empresa inativada (`admin@`, `PATCH /empresa/{id}/situacao`), `POST /fornecedores` → `422 COMPANY_NOT_ACTIVE`.
2. **Busca e situação:** `GET /fornecedores?q=distribuidora alfa`, `q=DISTRIBUIDORA ÁLFA` e `q=11.222` encontram o fornecedor; a listagem padrão traz só ativos, ordenados por `nome`, com `page`, `size`, `totalElements` e `totalPages`. `PATCH /fornecedores/{id}/situacao` com `{"ativo": false, "versao": 0}` → ele some da listagem padrão, aparece com `situacao=INATIVO` e `TODOS` e continua em `GET /fornecedores/{id}`; reativar o traz de volta.
3. **Edição com versão e exclusão:** `PUT /fornecedores/{id}` com a `versao` atual → `200` com `versao` + 1; repetir com a mesma `versao` → `409 VERSION_CONFLICT`. `DELETE` de um fornecedor sem vínculos → `204`, e `GET` → `404 SUPPLIER_NOT_FOUND`. (`SUPPLIER_HAS_HISTORY` só pode ser exercitado quando existir compras ou contas a pagar; até lá é verificado com um verificador simulado.)

### Verificação manual do catálogo na Swagger UI (RF-BE-005)

Pré-requisitos: banco e backend no ar (`APP_ENV=dev`, migrations até `0007`), `/docs` aberto, **empresa ativa** e os usuários do *seed*. O catálogo é acessível a `admin@` e `usuario@` (operador comercial); `financeiro@` recebe `403`.

1. **Categorias e cadastro de itens (`usuario@`):** `POST /categorias` com `{"nome": "Informática"}` → `201`; `{"nome": "informatica"}` → `409 CATEGORY_NAME_DUPLICATE`. `POST /itens-catalogo` com `tipo` `PRODUTO`, `codigo` "MSE-01", `nome` "Mouse sem fio", `preco` `"89.90"` e o `categoriaId` da Informática → `201`, `Location`, `unidade` `UN`, `preco` `"89.90"`, `categoria {id, nome}` e **nenhum** `estoqueMinimo`; com `tipo` `SERVICO`, "Formatação de notebook" e `"150.00"` → `unidade` `H`. `preco` `"-1.00"`, `"10,5"`, `"abc"` ou o número `89.9` → `400` no campo `preco`; `"0.00"` → `201`. Repetir o código "MSE-01" → `409 ITEM_CODE_DUPLICATE`; sem `categoriaId` → `201` com `categoria` `null`. Como `financeiro@`, `GET /itens-catalogo` → `403`.
2. **Filtros e busca:** `GET /itens-catalogo?tipo=PRODUTO` só traz produtos (nenhum serviço) e `tipo=SERVICO` só serviços; `tipo=PRODUTO&categoriaId={Informática}` só os produtos dessa categoria; `q=mouse` e `q=mse` encontram o mouse; `sort=preco,desc` ordena pelo preço.
3. **Regras de edição, categoria e exclusão:** `PUT /itens-catalogo/{id}` do mouse com `tipo` `SERVICO` → `422 ITEM_TYPE_IMMUTABLE`; com novo `preco` e `versao` `0` → `200` com `versao` `1`, e de novo com `0` → `409 VERSION_CONFLICT`. Inative uma categoria nova (`PATCH /categorias/{id}/situacao`) e cadastre um item com ela → `422 CATEGORY_INVALID`. `DELETE /categorias/{Informática}` → `422 CATEGORY_IN_USE` (com a quantidade de itens no `detail`); inativá-la → `200`, e o mouse continua com a categoria. `DELETE /itens-catalogo/{id}` de um item sem vínculos → `204`. (`ITEM_HAS_HISTORY` é exercitado na verificação das vendas, abaixo; compras virão com o Suprimentos. Antes das vendas era verificado com um verificador simulado.) Sem empresa ativa, cadastrar item ou categoria → `422 COMPANY_NOT_ACTIVE`.

### Verificação manual das vendas na Swagger UI (RF-BE-007)

Pré-requisitos: banco e backend no ar (`APP_ENV=dev`, migrations até `0009`), `/docs` aberto, **empresa ativa**, os usuários do *seed* e, como `usuario@`, ao menos um **cliente ativo** e dois **itens ativos** do catálogo. Vendas são acessíveis a `admin@` e `usuario@` (operador comercial); `financeiro@` recebe `403`. Contas a receber ainda não existem (RF-BE-008): a confirmação não gera contas e `contasReceber` vem vazio.

1. **Rascunho e cálculo (`usuario@`):** `POST /vendas` com dois itens, `quantidade` `"2.500"` a `precoUnitario` `"89.90"` e `quantidade` `"1"` de um item de preço `150.00` (sem `precoUnitario`) → `201`, `Location`, `status` `RASCUNHO`, `numero` `null`, itens com `total` `"224.75"` e `"150.00"` e `total` `"374.75"`. Um item `1.500` a `0.05` → total `"0.08"`. `quantidade` `"0"`, `"1.2345"` ou `precoUnitario` `"-1"` → `400 VALIDATION_ERROR`. `PUT /vendas/{id}` com a `versao` lida → `200` e `versao` + 1; repetir com a mesma `versao` → `409 VERSION_CONFLICT`. Mude o preço do item no catálogo: a venda continua com o preço e o nome originais.
2. **Confirmação, numeração e parcelas:** confirmar um rascunho sem itens → `422 SALE_WITHOUT_ITEMS`; com itens somando `0.00` → `422 SALE_TOTAL_ZERO`. `POST /vendas/{id}/confirmacao` com `parcelas` `13` ou `primeiroVencimento` anterior à `dataVenda` → `400`; com `parcelas` `12` sobre uma venda de `0.05` → `422 SALE_INSTALLMENT_TOO_SMALL`. Com `parcelas` `3` e `primeiroVencimento` válido → `200`, `status` `CONFIRMADA`, `numero` sequencial da empresa, `confirmadaPor` e `historico` com `VENDA_CONFIRMADA`. Depois disso `PUT`, `DELETE` e nova confirmação → `422 SALE_INVALID_STATUS`; `DELETE` de um rascunho → `204`.
3. **Cancelamento, listagem e vínculos:** `POST /vendas/{id}/cancelamento` com `motivo` de 5+ caracteres → `200`, `CANCELADA`, histórico com `VENDA_CONFIRMADA` e `VENDA_CANCELADA`; sem `motivo`, ou em um rascunho → `400`/`422`. `GET /vendas?status=CANCELADA` ainda lista a venda; `q` com o número ou parte do nome do cliente, `clienteId`, `de` e `ate` combinam, e `de` maior que `ate` → `400`. `DELETE /clientes/{id}` e `DELETE /itens-catalogo/{id}` de quem tem venda → `422 CUSTOMER_HAS_HISTORY` / `ITEM_HAS_HISTORY` (inativar continua funcionando). Como `financeiro@`, `GET /vendas` → `403 ACCESS_DENIED`.

### Cadastro de clientes no Postman (RF-BE-003)

Pré-requisitos: migrations V1–V5 aplicadas, empresa ativa cadastrada, aplicação em `dev` e Postman com `baseUrl=http://localhost:8080`. Para cada fluxo, autentique-se por `POST {{baseUrl}}/api/v1/auth/login` com a conta daquele perfil e envie o `accessToken` no cabeçalho Bearer. Use as senhas configuradas nas variáveis locais de ambiente; não as salve em coleções compartilhadas. A empresa nunca é informada no corpo: a API sempre usa a empresa ativa.

Corpo de exemplo para cadastro:

```json
{
  "tipoPessoa": "FISICA",
  "nome": "Maria da Silva",
  "documento": "529.982.247-25",
  "email": "maria@exemplo.com.br",
  "telefone": "11987654321"
}
```

1. **ADMIN — cadastro, edição e unicidade:** envie `POST {{baseUrl}}/api/v1/clientes` com o corpo acima. Espere `201`, `Location`, `documento: "52998224725"`, `ativo: true` e guarde `id`/`versao`. Consulte `GET /api/v1/clientes/{{clienteId}}` e confirme `200`. Tente cadastrar o mesmo documento novamente, inclusive sem máscara; espere `409 CUSTOMER_DOCUMENT_DUPLICATE`. Envie `PUT /api/v1/clientes/{{clienteId}}` com todos os campos, novo telefone e a versão atual; espere `200` e `versao` incrementada. Repita usando a versão anterior para obter `409 VERSION_CONFLICT`. Exclua com `DELETE /api/v1/clientes/{{clienteId}}`; como não há vínculo de venda/OS nesta fase, espere `204`, seguido de `404 CUSTOMER_NOT_FOUND` na consulta.
2. **OPERADOR_COMERCIAL — busca e situação:** autentique-se como `usuario@meunegocio360.com.br` e cadastre outro cliente com `POST /api/v1/clientes` usando CPF válido `111.444.777-35` (pode enviar `11144477735`, com ou sem máscara). Confirme `201`. Liste `GET /api/v1/clientes?q=111.444&situacao=ATIVO&page=0&size=20&sort=nome`; espere a página padrão (`content`, `page`, `size`, `totalElements`, `totalPages`) e o cliente. Envie `PATCH /api/v1/clientes/{{clienteId}}/situacao` com `{"ativo":false,"versao":0}`; espere `200` e confirme que ele não aparece na listagem padrão, mas aparece em `GET /api/v1/clientes?situacao=TODOS`. Reative com `{"ativo":true,"versao":<versao-atual>}` e confirme `200`.
3. **OPERADOR_FINANCEIRO — acesso negado:** autentique-se como `financeiro@meunegocio360.com.br` e envie `GET {{baseUrl}}/api/v1/clientes`; espere `403`, `code: "ACCESS_DENIED"` e `Content-Type: application/problem+json`.

Para validar a exigência de empresa ativa em ambiente de desenvolvimento, inative temporariamente a empresa pelo endpoint de RF-BE-002 e tente cadastrar cliente: a resposta esperada é `422 COMPANY_NOT_ACTIVE`. Reative a empresa antes de continuar os fluxos acima. A exclusão com histórico será exercitada quando existirem vínculos de vendas ou OS; até lá, a interface de verificação de vínculos permite integração sem acoplar features.

### Verificação manual da empresa e do menu no navegador (RF-FE-002)

Pré-requisitos: banco, backend (`APP_ENV=dev`) e `npm run dev` no ar, `http://localhost:5173`, usuários do *seed* (`admin@`, `usuario@` = operador comercial, `financeiro@` = operador financeiro; senhas `SEED_*` do `.env`). Para recomeçar sem empresa: `docker exec meunegocio360-db-core psql -U meunegocio360 -d meunegocio360_core -c "delete from empresa"`.

1. **Primeiro cadastro e guardas (ADMIN, sem empresa):** ao entrar você cai em `/empresa/cadastro` ("Cadastre sua empresa") e `/` ou `/empresa` por URL voltam para lá. No CNPJ, digitar `11222333000181` vira `11.222.333/0001-81` e colar texto com letras mantém só os dígitos. `11.222.333/0001-80` → "CNPJ inválido." sem requisição (aba Network). Cadastro válido → "Empresa cadastrada com sucesso.", você vai ao início e a barra mostra o nome da empresa (o `POST` leva o CNPJ só com dígitos).
2. **Perfis e menu (operadores):** sem empresa, `usuario@` vê "Aguardando o cadastro da empresa"; com a empresa cadastrada, o menu mostra **Início** e **Empresa**, `/empresa` é somente leitura (sem Editar/Inativar/Reativar) e `/empresa/cadastro` mostra "Acesso negado". Repita com `financeiro@`. Navegue só pelo teclado (Tab/Enter; o primeiro Tab leva ao link "Ir para o conteúdo").
3. **Barra responsiva, edição e inativação (ADMIN):** no desktop, a logo fica à esquerda de Início/Empresa, com o item atual sublinhado, e à direita o nome da empresa, usuário/perfil e **Sair**. Em 360 px (DevTools → Ctrl+Shift+M): `☰ | logo centralizada | 🔍 desabilitado`, o menu abre abaixo e fecha ao navegar. Em `/empresa`, **Editar** → mude o nome fantasia → "Dados da empresa atualizados." e o novo nome na barra; para o conflito de versão, altere a empresa pela Swagger (`PUT`) e salve na tela: aparece **Recarregar dados** sem perder o que foi digitado. **Inativar** abre o modal (Cancelar não muda nada e devolve o foco ao botão); confirmar leva ao cadastro, onde a lista **Empresas inativas** permite **Reativar**, inclusive após recarregar a página.

### Verificação manual de clientes no navegador (RF-FE-003)

Pré-requisitos: banco, backend (`APP_ENV=dev`) e `npm run dev` no ar, `http://localhost:5173`, empresa ativa cadastrada e os usuários do *seed* (`admin@`, `usuario@` = operador comercial, `financeiro@` = operador financeiro; senhas `SEED_*` do `.env`). Para ter volume de dados, cadastre ao menos 25 clientes (pela Swagger ou pela própria tela).

1. **Visibilidade por perfil:** entre como `admin@` e como `usuario@`: o menu mostra **Início, Empresa e Clientes** (o `admin@` também vê **Fornecedores**, RF-FE-004, e **Catálogo**, RF-FE-005; o `usuario@` também vê **Catálogo**). Como `financeiro@`: **Início, Fornecedores e Empresa**, sem Clientes; digite `/clientes`, `/clientes/novo` e `/clientes/<id>` na barra de endereços: aparece "Acesso negado" e a aba **Network** não mostra nenhuma requisição `/api/v1/clientes`. Sem sessão, abra `/clientes?q=maria`: você vai ao login e, depois de entrar, volta à mesma busca.
2. **Busca, filtros e paginação (`usuario@`):** em `/clientes`, digite rápido `jose antonio`: sai **uma** requisição (aba Network, *debounce* de 400 ms), a URL vira `?q=jose+antonio` e o resultado mantém-se ao recarregar a página. Teste `529.982` (documento com máscara), `100%` (curinga literal) e um termo inexistente ("Nenhum cliente encontrado para a busca." + **Limpar filtros**). Troque **Situação** para Inativos e Todos (a URL acompanha), use a paginação (`?page=2`) e abra `/dev/cliente-select`: com 1 caractere nada é buscado; com 2 ou mais aparecem só clientes **ativos**, navegáveis por setas, **Enter** (seleciona) e **Esc** (fecha).
3. **Cadastro, validações e exclusão:** em **Novo cliente**, envie vazio ("Informe o nome.", "Informe o documento.", foco no primeiro campo inválido, nenhuma requisição). Teste nome com 1 caractere, CPF `111.111.111-11`, troca de tipo (CNPJ parcial revalida; um CNPJ completo trocado para pessoa física é limpo com aviso), e-mail `x`, telefone `123`, colar texto com letras no documento. Cadastre um cliente válido (a requisição leva documento e telefone só com dígitos) e repita o mesmo CPF: erro no campo documento com a orientação de buscar o inativo. Edite o telefone, inative (modal), reative e exclua (modal "Esta ação não pode ser desfeita."). Em 360 px (DevTools, Ctrl+Shift+M) a lista vira cartões, sem rolagem horizontal.

### Verificação manual de fornecedores no navegador (RF-FE-004)

Pré-requisitos: banco, backend (`APP_ENV=dev`) e `npm run dev` no ar, `http://localhost:5173`, empresa ativa e os usuários do *seed*. Fornecedores são acessíveis a `admin@` e `financeiro@` (operador financeiro); `usuario@` (operador comercial) recebe "Acesso negado", o **inverso** de clientes. Para o volume da paginação, cadastre ao menos 21 fornecedores (pela Swagger ou pela tela).

1. **Acesso por perfil e cadastro (`financeiro@`):** o menu mostra **Início, Fornecedores e Empresa**; `usuario@` não vê o item e, ao digitar `/fornecedores`, `/fornecedores/novo` ou `/fornecedores/<id>`, vê "Acesso negado" sem requisição `/api/v1/fornecedores` na aba **Network**. Como `financeiro@`, `/fornecedores` vazio mostra "Nenhum fornecedor cadastrado. Cadastre o primeiro fornecedor." Em **Novo fornecedor**: Pessoa jurídica, "Distribuidora Alfa Ltda", CNPJ `11.222.333/0001-81` → o corpo do `POST` leva `11222333000181` e aparece "Fornecedor cadastrado com sucesso.". CNPJ com dígito errado → "CNPJ inválido." sem requisição; o mesmo CNPJ de novo → erro no campo documento ("Já existe um fornecedor com este documento. Ele pode estar inativo; busque por ele e reative.").
2. **Busca, filtros, edição e exclusão:** busque `distribuidora alfa` e `11.222` (a URL ganha `?q=` e a busca sobrevive ao recarregar); filtre por Ativos (padrão), Inativos e Todos; um termo inexistente mostra "Nenhum fornecedor encontrado para a busca." com **Limpar filtros**; com 21 ou mais, a paginação usa `?page=`. Edite o telefone ("Fornecedor atualizado com sucesso."), inative (com confirmação: sai de Ativos e aparece em Inativos) e reative. Exclua um fornecedor sem vínculos ("Fornecedor excluído."). Para `SUPPLIER_HAS_HISTORY`, que só ocorrerá com compras ou contas a pagar, use no DevTools uma substituição da resposta do `DELETE` por `422` com `{"code":"SUPPLIER_HAS_HISTORY"}`: o modal fica aberto com "Este fornecedor possui pedidos de compra ou contas a pagar vinculados…" e **Inativar fornecedor** inativa.
3. **`FornecedorSelect` e regressão de clientes:** em `/dev/fornecedor-select` (só em desenvolvimento), digite parte do nome ou `11.222`: sugestões só de fornecedores ativos, selecionáveis por setas, Enter e mouse; `Esc` fecha. Como `usuario@`, repita um cadastro e uma busca em `/clientes` e abra `/dev/cliente-select` para confirmar que a extração para `shared/cadastro` não mudou o comportamento de clientes. Em 360 px a lista de fornecedores vira cartões, sem rolagem horizontal.

### Verificação manual do catálogo no navegador (RF-FE-005)

Pré-requisitos: banco, backend (`APP_ENV=dev`) e `npm run dev` no ar, `http://localhost:5173`, empresa ativa e os usuários do *seed*. O catálogo é acessível a `admin@` e `usuario@` (operador comercial); `financeiro@` vê "Acesso negado". Para a verificação ser fiel, comece com o catálogo vazio.

1. **Acesso e cadastro:** `financeiro@` não vê **Catálogo** e `/catalogo` mostra "Acesso negado" sem requisição `/api/v1/itens-catalogo` na aba **Network**. Como `usuario@`, `/catalogo` vazio mostra "O catálogo está vazio. Cadastre o primeiro produto ou serviço." Em **Novo item**, **Produto**, nome "Mouse sem fio", código "MSE-01", preço `89,90`: o `POST` leva `"preco": "89.90"` e `"unidade": "UN"`, aparece "Item cadastrado com sucesso." e o item na lista com o selo **Produto**, "R$ 89,90" e categoria "—". Um **Serviço** ("Formatação de notebook", `150,00`) sugere a unidade `H` (e a unidade que você digitou antes não é sobrescrita ao trocar o tipo). Preço `-10,00` mostra "O preço não pode ser negativo." sem requisição; `0` salva e a lista mostra "R$ 0,00"; `1234,5` é mascarado como `1.234,5` e enviado como `"1234.50"` ("R$ 1.234,50"). Código repetido (até com outra caixa) → "Já existe um item com este código." no campo. Ao editar, o campo **Tipo** fica desabilitado, e nem o formulário nem a lista têm estoque mínimo.
2. **Lista, filtros e inativação:** com produtos e serviços cadastrados, o filtro **Produtos** mostra só produtos (URL com `tipo=PRODUTO`) e **Serviços** só serviços; **Tipo** + **Categoria** combinam e se mantêm ao recarregar a página; `zzmse`/`mse` (código) e `mouse` (nome) acham o item; uma busca inexistente mostra "Nenhum item encontrado para os filtros aplicados." com **Limpar filtros**; valores inválidos na URL (`?tipo=XX`) são ignorados. Inativar (com confirmação) tira o item de Ativos e o mostra em Inativos. Para `ITEM_HAS_HISTORY`, que só ocorrerá com vendas ou compras, use no DevTools uma substituição da resposta do `DELETE` por `422` com `{"code":"ITEM_HAS_HISTORY"}`: o modal fica aberto com "Este item possui vendas ou compras vinculadas…" e **Inativar item** inativa. Em 360 px a lista vira cartões, sem rolagem horizontal.
3. **Categorias e seletor:** em `/catalogo/categorias`, **Nova categoria** "Informática" ("Categoria criada."; ela aparece no filtro e no formulário de itens), "informatica" mostra "Já existe uma categoria com este nome.", **Renomear** funciona, e **Excluir** uma categoria com itens mostra (sem simulação) "Esta categoria possui itens vinculados e não pode ser excluída. Você pode inativá-la." com **Inativar categoria**. Uma categoria inativa some do filtro, mas o item que a usa continua editável e **salvar não a apaga** (a opção aparece como "(inativa)"). Em `/dev/item-select` (só em desenvolvimento): sem `tipo`, produtos e serviços são sugeridos com nome, código, tipo e preço; com `tipo="PRODUTO"`, digitar o nome de um serviço não sugere nada.

### Conceitos de DevOps (introdutórios)

O foco do projeto é o desenvolvimento de software. Os conceitos de DevOps usados aqui são apenas introdutórios e já vêm prontos:

| Conceito | Onde aparece |
| --- | --- |
| Contêineres | `compose.yaml` (banco local) e `Dockerfile` do backend (o Render executa o backend como contêiner Docker). |
| Configuração por variáveis de ambiente (*12-factor*) | `.env.example` e painéis do Netlify e do Render. |
| Entrega contínua | Netlify e Render publicam automaticamente a cada *push* na branch configurada. |
| *Health check* e *rollback* | `/actuator/health` verificado pelo Render; retorno a um deploy anterior pelos painéis. |

Estão **fora de escopo**: pipelines de CI (por exemplo, GitHub Actions), orquestração (Kubernetes), infraestrutura como código e monitoramento avançado.

## 6. Contribuições

Todo trabalho acontece em uma **branch do seu fork** e segue o **fluxo de desenvolvimento assistido por IA**, uma branch por requisito.

### 6.1 Preparar o fork e a branch

```bash
# Fork pelo GitHub e clone do SEU fork
git clone https://github.com/<seu-usuario>/meunegocio360.git
cd meunegocio360
git remote add upstream https://github.com/alexandresjunior/meunegocio360.git

# Antes de começar cada requisito: atualizar a main do fork
git fetch upstream
git switch main
git merge --ff-only upstream/main
git push origin main

# Criar a branch do requisito (o nome vem do campo "Branch" do arquivo do requisito)
git switch -c feat/rf-be-001-login
```

### 6.2 Fluxo de desenvolvimento assistido por IA

| Etapa | O que fazer |
| --- | --- |
| **1. Requisitos** | Leia por inteiro o requisito em [`docs/requisitos/`](./docs/requisitos) (regras, contrato, critérios de aceite, pontos de atenção e dependências introduzidas). Se o requisito ainda não existe, escreva-o com o [template](./docs/requisitos/GERAIS.md#22-template-de-requisito) e peça à IA que aponte ambiguidades e lacunas **antes** de codar. Dúvidas viram perguntas, não suposições. |
| **2. Geração de código** | Peça à IA um plano em passos pequenos e verificáveis, revise-o e implemente em incrementos pequenos, com commits frequentes. Dê à IA o contexto necessário: o requisito, os RNFs aplicáveis e o [`AGENTS.md`](./AGENTS.md), que traz as regras de uso de IA no projeto. Faça só o que o requisito pede. |
| **3. Testes** | Valide cada critério de aceite do requisito. Veja a observação abaixo. |
| **4. Revisão** | Revise linha a linha o que a IA gerou (você responde pelo código), usando a lista de "pontos de atenção" do requisito. Antes de abrir o PR, execute localmente as verificações de qualidade (verificações do backend com `ruff` e `alembic check`; `npm run lint && npm run build`). Abra o PR do seu fork para a `main` do repositório principal e atenda aos comentários da revisão. |
| **5. Deploy** | Publique a branch do seu fork nas suas próprias contas do Netlify e do Render para validar o requisito em um ambiente real (ver [Implantação](#7-implantação)). O deploy do ambiente oficial é feito somente a partir da `main` do repositório principal, após o merge. |

> **Observação sobre a etapa de testes:** a fase de testes automatizados será realizada posteriormente, no módulo de Testes do curso. Até lá, cada critério de aceite do requisito é verificado manualmente (Swagger UI e navegador) e o resultado é registrado na descrição do PR. As seções "Testes previstos" dos requisitos descrevem o que será automatizado nessa fase.

### 6.3 Convenções

**Branches.** Uma branch curta por requisito, criada a partir da `main` atualizada: `<tipo>/<id-do-requisito>-<resumo>`, por exemplo `feat/rf-be-001-login`, `fix/rf-fe-001-redirecionamento`. A `main` é protegida: nada é enviado diretamente a ela.

**Commits.** [Conventional Commits](https://www.conventionalcommits.org/pt-br) (`feat`, `fix`, `docs`, `refactor`, `test`, `chore`), citando o ID do requisito: `feat(auth): autentica usuário por e-mail e senha [RF-BE-001]`. Nunca versione `.env`, `target/` nem `node_modules/`.

**Pull requests.** Pequenos e focados em um único requisito. A descrição DEVE informar: o que foi feito e por quê; como foi verificado (critérios de aceite); e o **registro de uso de IA**, com o que foi aceito, ajustado ou rejeitado e por quê. O merge (*squash*) só ocorre **após a aprovação do líder técnico** no GitHub.

**Definição de Pronto.** Marque todos os itens no PR:

- [ ] Todos os critérios de aceite do requisito foram verificados.
- [ ] As verificações do backend (`ruff`, `alembic check`) e/ou `npm run lint && npm run build` passam localmente.
- [ ] Nenhum segredo, dado pessoal real ou código morto no *diff*.
- [ ] OpenAPI coerente com a implementação (quando há mudança de API).
- [ ] Acessibilidade verificada (quando há mudança de interface).
- [ ] Este README, a documentação e, se aplicável, um ADR foram atualizados.
- [ ] O código gerado por IA foi revisado linha a linha e o registro de uso de IA está no PR.
- [ ] O requisito foi validado no ambiente publicado a partir do fork.

## 7. Implantação

```
Navegador ──► Netlify (SPA estática + repasse de /api/*) ──► Render (backend em Docker) ──► PostgreSQL
```

Os requisitos de implantação estão em [RNF-100 a RNF-105](./docs/requisitos/GERAIS.md#311-implantação). Para o ambiente próprio do seu fork, crie os serviços abaixo apontando para o **seu fork** e a branch do requisito.

### 7.1 Backend no Render

O backend é implantado no Render como **Docker**. O arquivo `meunegocio360-core/Dockerfile` (RNF-100) é criado no [RF-BE-001](./docs/requisitos/backend/RF-BE-001.md); ponto de partida:

```dockerfile
FROM python:3.12-slim AS build
WORKDIR /app
RUN pip install --no-cache-dir uv
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY alembic.ini ./
COPY migrations migrations
COPY src src
RUN uv sync --frozen --no-dev

FROM python:3.12-slim
WORKDIR /app
COPY --from=build /app /app
ENV PATH="/app/.venv/bin:$PATH" PYTHONUNBUFFERED=1
USER 1001
CMD ["sh", "-c", "alembic upgrade head && uvicorn meunegocio360_core.main:app --host 0.0.0.0 --port ${PORT:-8080}"]
```

Este Dockerfile é um esboço: ajuste-o ao esqueleto real criado no RF-BE-001 (nome do módulo, caminhos) e confirme que o build funciona antes do primeiro deploy.

No painel do Render, crie um **Web Service** com *Language* `Docker`, *Root Directory* `meunegocio360-core` e *Health Check Path* `/actuator/health` (rota própria do backend, [RNF-104](./docs/requisitos/GERAIS.md#311-implantação)). O Render informa a porta pela variável `PORT` (a aplicação deve usá-la, [RNF-101](./docs/requisitos/GERAIS.md#311-implantação)). Em *Environment*, configure as mesmas variáveis do [`.env.example`](./.env.example), com estes valores específicos de produção:

| Variável | Valor em produção |
| --- | --- |
| `APP_ENV` | `prod` (**obrigatória**; desliga `/docs` e o *seed*) |
| `CORS_ALLOWED_ORIGINS` | URL do site no Netlify (ex.: `https://meunegocio360.netlify.app`) |
| `APP_AUTH_COOKIE_SECURE` | `true` |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Dados do banco de produção (ver abaixo). `DB_URL` no formato `postgresql+psycopg://<host>:<porta>/<banco>` (o Render informa a URL como `postgresql://…`; ajuste o prefixo). |
| `JWT_SECRET` | Segredo novo e exclusivo de produção (`openssl rand -base64 48`) |

As variáveis do seed de desenvolvimento (`SEED_*`) NÃO são configuradas em produção.

**Banco de dados.** O Render oferece **PostgreSQL gerenciado** ([ADR 0002](./docs/adr/0002-banco-postgresql.md)): crie um banco no painel e use a URL de conexão interna em `DB_URL` (com o prefixo `postgresql+psycopg://`), usuário e senha nas variáveis `DB_USER` e `DB_PASSWORD`. Confira no painel a versão do PostgreSQL disponível e as limitações do plano gratuito (por exemplo, prazo de validade do banco), que não foram verificadas aqui.

### 7.2 Frontend no Netlify

No Netlify, importe o repositório (seu fork) e configure *Base directory* `meunegocio360-js`. Crie o arquivo `meunegocio360-js/netlify.toml`, substituindo o endereço do backend:

```toml
[build]
  command = "npm run build"
  publish = "dist"

# Repasse da API para o backend: o navegador continua falando com a mesma origem
[[redirects]]
  from = "/api/*"
  to = "https://<seu-servico>.onrender.com/api/:splat"
  status = 200
  force = true

# Fallback das rotas da SPA
[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

Em *Environment variables*, defina `VITE_API_BASE_URL=/api/v1`.

### 7.3 Verificações no primeiro deploy

1. `https://<seu-servico>.onrender.com/actuator/health` responde `UP` (a Swagger UI fica desabilitada em produção).
2. O login pelo site do Netlify funciona e, em *DevTools → Application → Cookies*, o cookie de refresh é gravado para o domínio do **Netlify**, com `HttpOnly`, `Secure` e `SameSite=Strict`. A documentação do Netlify não detalha o repasse de `Set-Cookie` em *rewrites*; se o cookie não for gravado, use um domínio próprio com subdomínios do mesmo site (por exemplo, `app.` e `api.`), mantendo `SameSite=Strict`.
3. Recarregar a página mantém a sessão (restauração por refresh token).

### 7.4 Limitações do plano gratuito e *rollback*

- Um *Web Service* gratuito do Render é suspenso após 15 minutos sem tráfego e leva cerca de 1 minuto para voltar. O repasse do Netlify tem limite de 26 segundos por requisição, então a **primeira requisição após a suspensão pode falhar**. O frontend trata isso com a tela de "Tentar novamente" na restauração de sessão ([RF-FE-001](./docs/requisitos/frontend/RF-FE-001.md)); a segunda tentativa encontra o serviço ativo. Para uso contínuo, utilize uma instância paga.
- Para desfazer um deploy com problema, reimplante um deploy anterior pelos painéis do Render e do Netlify.

## 8. Documentação

| Documento | Conteúdo |
| --- | --- |
| [`docs/requisitos/GERAIS.md`](./docs/requisitos/GERAIS.md) | Requisitos não funcionais válidos para todo o projeto, índice dos requisitos funcionais e template de requisito. |
| [`docs/requisitos/backend/RNF-BE.md`](./docs/requisitos/backend/RNF-BE.md) | Requisitos não funcionais do backend (arquitetura, API REST, persistência, configuração e segurança). |
| [`docs/requisitos/backend/`](./docs/requisitos/backend) | Um arquivo por requisito funcional do backend: `RF-BE-001.md` (login), `RF-BE-002.md` (empresa e perfis), `RF-BE-003.md` (clientes), `RF-BE-004.md` (fornecedores) e `RF-BE-005.md` (catálogo) e `RF-BE-007.md` (vendas). |
| [`docs/requisitos/frontend/RNF-FE.md`](./docs/requisitos/frontend/RNF-FE.md) | Requisitos não funcionais do frontend (arquitetura, estilos e identidade visual, camada HTTP, formulários e segurança). |
| [`docs/requisitos/frontend/`](./docs/requisitos/frontend) | Um arquivo por requisito funcional do frontend: `RF-FE-001.md` a `RF-FE-006.md` (os cinco primeiros correspondem aos do backend; `RF-FE-006` é somente frontend). |
| [`docs/adr/`](./docs/adr) | Decisões de arquitetura deste fork: [0001](./docs/adr/0001-backend-python-fastapi.md) Python/FastAPI e equivalências com Spring, [0002](./docs/adr/0002-banco-postgresql.md) PostgreSQL, [0003](./docs/adr/0003-sqlalchemy-sincrono-e-alembic.md) SQLAlchemy síncrono e Alembic, [0004](./docs/adr/0004-apscheduler-no-app.md) APScheduler, [0005](./docs/adr/0005-swagger-em-docs.md) Swagger em `/docs`. |
| [`docs/historico-de-desenvolvimento.md`](./docs/historico-de-desenvolvimento.md) | Histórico do desenvolvimento assistido por IA: prompts usados, decisões (e quem as tomou) e pontos a repensar. |
| [`AGENTS.md`](./AGENTS.md) | Instruções para assistentes de IA que trabalham no repositório. |
