"""Endpoints de itens do catalogo (RF-BE-005). Controllers finos (RNF-BE-01)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response

from meunegocio360_core.catalogo.api.acesso import (
    ACESSO,
    DETALHE_CATEGORIA_INVALIDA,
    DETALHE_HISTORICO,
    NEGOCIO,
    PERMISSAO,
    VALIDACAO,
    VERSAO,
)
from meunegocio360_core.catalogo.api.dependencies import (
    get_alterar_situacao_item,
    get_atualizar_item,
    get_cadastrar_item,
    get_excluir_item,
    get_listar_itens,
    get_obter_item,
)
from meunegocio360_core.catalogo.api.schemas import ItemAtualizacao, ItemPayload, ItemResponse
from meunegocio360_core.catalogo.application.itens import (
    AlterarSituacaoItem,
    AtualizarItem,
    CadastrarItem,
    ExcluirItem,
    ListarItens,
    ObterItem,
)
from meunegocio360_core.catalogo.domain.models import FiltroItens, TipoItem
from meunegocio360_core.empresa import EMPRESA_ATIVA_RESPONSES, empresa_ativa_id
from meunegocio360_core.shared.errors import traduzir_erros
from meunegocio360_core.shared.openapi import mesclar_respostas, problem_responses
from meunegocio360_core.shared.pagination import Page, PageParams, page_params
from meunegocio360_core.shared.pessoa import SituacaoFiltro
from meunegocio360_core.shared.schemas import SituacaoPayload

router = APIRouter(prefix="/api/v1/itens-catalogo", tags=["Catálogo"], dependencies=ACESSO)

_NAO_ENCONTRADO = (404, "ITEM_NOT_FOUND", "Item não encontrado na empresa ativa.")
_CODIGO = (409, "ITEM_CODE_DUPLICATE", "Já existe um item com este código.")
_CATEGORIA = (422, "CATEGORY_INVALID", DETALHE_CATEGORIA_INVALIDA)

# Ordenacao permitida (RNF-BE-16): so estes campos.
_paginacao = page_params(allowed_sort={"nome", "preco", "criadoEm"}, default_sort="nome")


@router.get(
    "",
    response_model=Page[ItemResponse],
    summary="Lista e busca itens do catálogo",
    description=(
        "Paginada; os filtros combinam entre si (E). `q` procura no **nome** ou no **código** "
        "(contém, sem distinguir maiúsculas e acentos). `tipo=PRODUTO` nunca traz serviços "
        "(RN-08): telas de estoque DEVEM usá-lo. `situacao`: `ATIVO` (padrão), `INATIVO` ou "
        "`TODOS`. `sort`: `nome` (padrão), `preco` ou `criadoEm`."
    ),
    responses=mesclar_respostas(
        problem_responses((400, "VALIDATION_ERROR", "Parâmetros inválidos."), PERMISSAO),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def listar(
    q: str | None = Query(None, max_length=150, description="Parte do nome ou do código."),
    tipo: TipoItem | None = Query(None),
    categoria_id: UUID | None = Query(None, alias="categoriaId"),
    situacao: SituacaoFiltro = Query(SituacaoFiltro.ATIVO),
    params: PageParams = Depends(_paginacao),
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ListarItens = Depends(get_listar_itens),
) -> Page[ItemResponse]:
    filtro = FiltroItens(q=q, tipo=tipo, categoria_id=categoria_id, situacao=situacao)
    itens, total = use_case.execute(
        empresa_id,
        filtro,
        offset=params.offset,
        limit=params.size,
        sort_field=params.sort_field,
        descending=params.descending,
    )
    return Page.of([ItemResponse.de(i) for i in itens], params, total)


@router.post(
    "",
    status_code=201,
    response_model=ItemResponse,
    summary="Cadastra um produto ou serviço",
    description=(
        '`preco` é texto decimal com ponto e até 2 casas (`"89.90"`; número JSON é recusado). '
        "`unidade` é gravada em maiúsculas; sem ela, `UN` (produto) ou `H` (serviço). A "
        "categoria, se informada, deve ser ativa e da empresa ativa."
    ),
    responses=mesclar_respostas(
        problem_responses(VALIDACAO, PERMISSAO, _CODIGO, _CATEGORIA),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def cadastrar(
    body: ItemPayload,
    response: Response,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: CadastrarItem = Depends(get_cadastrar_item),
) -> ItemResponse:
    with traduzir_erros(NEGOCIO):
        item = use_case.execute(empresa_id, body.para_dominio())
    response.headers["Location"] = f"/api/v1/itens-catalogo/{item.id}"
    return ItemResponse.de(item)


@router.get(
    "/{item_id}",
    response_model=ItemResponse,
    summary="Consulta um item",
    responses=mesclar_respostas(
        problem_responses(VALIDACAO, PERMISSAO, _NAO_ENCONTRADO), EMPRESA_ATIVA_RESPONSES
    ),
)
def consultar(
    item_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ObterItem = Depends(get_obter_item),
) -> ItemResponse:
    with traduzir_erros(NEGOCIO):
        return ItemResponse.de(use_case.execute(empresa_id, item_id))


@router.put(
    "/{item_id}",
    response_model=ItemResponse,
    summary="Edita um item",
    description=(
        "Leva todos os campos e a `versao` lida. O `tipo` enviado deve ser igual ao atual "
        "(RN-02). A categoria só é validada quando muda: um item cuja categoria foi inativada "
        "continua editável mantendo-a."
    ),
    responses=mesclar_respostas(
        problem_responses(
            VALIDACAO,
            PERMISSAO,
            _NAO_ENCONTRADO,
            VERSAO,
            _CODIGO,
            (422, "ITEM_TYPE_IMMUTABLE", "O tipo do item não pode ser alterado."),
            _CATEGORIA,
        ),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def atualizar(
    item_id: UUID,
    body: ItemAtualizacao,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: AtualizarItem = Depends(get_atualizar_item),
) -> ItemResponse:
    with traduzir_erros(NEGOCIO):
        item = use_case.execute(empresa_id, item_id, body.para_dominio(), body.versao)
    return ItemResponse.de(item)


@router.patch(
    "/{item_id}/situacao",
    response_model=ItemResponse,
    summary="Inativa ou reativa um item",
    description="Idempotente. Item inativo some da listagem padrão (`situacao=ATIVO`).",
    responses=mesclar_respostas(
        problem_responses(VALIDACAO, PERMISSAO, _NAO_ENCONTRADO, VERSAO),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def alterar_situacao(
    item_id: UUID,
    body: SituacaoPayload,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: AlterarSituacaoItem = Depends(get_alterar_situacao_item),
) -> ItemResponse:
    with traduzir_erros(NEGOCIO):
        return ItemResponse.de(use_case.execute(empresa_id, item_id, body.ativo, body.versao))


@router.delete(
    "/{item_id}",
    status_code=204,
    summary="Exclui um item sem vínculos",
    description=(
        "Só é permitida sem vínculos (venda ou compra); caso contrário `422 ITEM_HAS_HISTORY` "
        "e o item deve ser inativado (RNF-097). Os vínculos são consultados pelos verificadores "
        "registrados por cada módulo (ponto de extensão, RN-09)."
    ),
    responses=mesclar_respostas(
        problem_responses(
            VALIDACAO, PERMISSAO, _NAO_ENCONTRADO, (422, "ITEM_HAS_HISTORY", DETALHE_HISTORICO)
        ),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def excluir(
    item_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ExcluirItem = Depends(get_excluir_item),
) -> Response:
    with traduzir_erros(NEGOCIO):
        use_case.execute(empresa_id, item_id)
    return Response(status_code=204)
