"""Endpoints de categorias do catalogo (RF-BE-005, RN-06). Controllers finos (RNF-BE-01)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response

from meunegocio360_core.catalogo.api.acesso import ACESSO, NEGOCIO, PERMISSAO, VALIDACAO, VERSAO
from meunegocio360_core.catalogo.api.dependencies import (
    get_alterar_situacao_categoria,
    get_cadastrar_categoria,
    get_excluir_categoria,
    get_listar_categorias,
    get_renomear_categoria,
)
from meunegocio360_core.catalogo.api.schemas import (
    CategoriaAtualizacao,
    CategoriaPayload,
    CategoriaResponse,
)
from meunegocio360_core.catalogo.application.categorias import (
    AlterarSituacaoCategoria,
    CadastrarCategoria,
    ExcluirCategoria,
    ListarCategorias,
    RenomearCategoria,
)
from meunegocio360_core.empresa import EMPRESA_ATIVA_RESPONSES, empresa_ativa_id
from meunegocio360_core.shared.errors import traduzir_erros
from meunegocio360_core.shared.openapi import mesclar_respostas, problem_responses
from meunegocio360_core.shared.pagination import Page, PageParams, page_params
from meunegocio360_core.shared.pessoa import SituacaoFiltro
from meunegocio360_core.shared.schemas import SituacaoPayload

router = APIRouter(prefix="/api/v1/categorias", tags=["Catálogo"], dependencies=ACESSO)

_NAO_ENCONTRADA = (404, "CATEGORY_NOT_FOUND", "Categoria não encontrada na empresa ativa.")
_DUPLICADA = (409, "CATEGORY_NAME_DUPLICATE", "Já existe uma categoria com este nome.")

# Ordenacao permitida (contrato): so `nome`.
_paginacao = page_params(allowed_sort={"nome"}, default_sort="nome")


@router.get(
    "",
    response_model=Page[CategoriaResponse],
    summary="Lista categorias",
    description=(
        "Paginada. `q` procura no nome (contém, sem distinguir maiúsculas e acentos). "
        "`situacao`: `ATIVO` (padrão), `INATIVO` ou `TODOS`. `sort`: `nome`."
    ),
    responses=mesclar_respostas(
        problem_responses((400, "VALIDATION_ERROR", "Parâmetros inválidos."), PERMISSAO),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def listar(
    q: str | None = Query(None, max_length=80, description="Parte do nome."),
    situacao: SituacaoFiltro = Query(SituacaoFiltro.ATIVO),
    params: PageParams = Depends(_paginacao),
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ListarCategorias = Depends(get_listar_categorias),
) -> Page[CategoriaResponse]:
    itens, total = use_case.execute(
        empresa_id,
        q=q,
        situacao=situacao,
        offset=params.offset,
        limit=params.size,
        descending=params.descending,
    )
    return Page.of([CategoriaResponse.de(c) for c in itens], params, total)


@router.post(
    "",
    status_code=201,
    response_model=CategoriaResponse,
    summary="Cadastra uma categoria",
    description="O nome é único na empresa, sem distinguir maiúsculas e acentos (RN-06).",
    responses=mesclar_respostas(
        problem_responses(VALIDACAO, PERMISSAO, _DUPLICADA), EMPRESA_ATIVA_RESPONSES
    ),
)
def cadastrar(
    body: CategoriaPayload,
    response: Response,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: CadastrarCategoria = Depends(get_cadastrar_categoria),
) -> CategoriaResponse:
    with traduzir_erros(NEGOCIO):
        categoria = use_case.execute(empresa_id, body.nome)
    response.headers["Location"] = f"/api/v1/categorias/{categoria.id}"
    return CategoriaResponse.de(categoria)


@router.put(
    "/{categoria_id}",
    response_model=CategoriaResponse,
    summary="Renomeia uma categoria",
    description="Leva o novo `nome` e a `versao` lida.",
    responses=mesclar_respostas(
        problem_responses(VALIDACAO, PERMISSAO, _NAO_ENCONTRADA, VERSAO, _DUPLICADA),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def renomear(
    categoria_id: UUID,
    body: CategoriaAtualizacao,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: RenomearCategoria = Depends(get_renomear_categoria),
) -> CategoriaResponse:
    with traduzir_erros(NEGOCIO):
        categoria = use_case.execute(empresa_id, categoria_id, body.nome, body.versao)
    return CategoriaResponse.de(categoria)


@router.patch(
    "/{categoria_id}/situacao",
    response_model=CategoriaResponse,
    summary="Inativa ou reativa uma categoria",
    description=(
        "Idempotente. Inativar NÃO altera os itens que usam a categoria (RN-05), mas ela deixa "
        "de poder ser associada a itens."
    ),
    responses=mesclar_respostas(
        problem_responses(VALIDACAO, PERMISSAO, _NAO_ENCONTRADA, VERSAO),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def alterar_situacao(
    categoria_id: UUID,
    body: SituacaoPayload,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: AlterarSituacaoCategoria = Depends(get_alterar_situacao_categoria),
) -> CategoriaResponse:
    with traduzir_erros(NEGOCIO):
        categoria = use_case.execute(empresa_id, categoria_id, body.ativo, body.versao)
    return CategoriaResponse.de(categoria)


@router.delete(
    "/{categoria_id}",
    status_code=204,
    summary="Exclui uma categoria sem itens",
    description=(
        "Com itens vinculados (ativos ou inativos), responde `422 CATEGORY_IN_USE` com a "
        "quantidade no `detail`; a categoria pode ser inativada (RN-06). Nunca exclui itens."
    ),
    responses=mesclar_respostas(
        problem_responses(
            VALIDACAO,
            PERMISSAO,
            _NAO_ENCONTRADA,
            (
                422,
                "CATEGORY_IN_USE",
                "A categoria possui 3 itens vinculados e não pode ser excluída. Inative a "
                "categoria.",
            ),
        ),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def excluir(
    categoria_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ExcluirCategoria = Depends(get_excluir_categoria),
) -> Response:
    with traduzir_erros(NEGOCIO):
        use_case.execute(empresa_id, categoria_id)
    return Response(status_code=204)
