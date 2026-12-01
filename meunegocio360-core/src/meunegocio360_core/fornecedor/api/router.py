"""Endpoints de fornecedores (RF-BE-004). Controllers finos (RNF-BE-01)."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, Security

from meunegocio360_core.empresa import EMPRESA_ATIVA_RESPONSES, empresa_ativa_id
from meunegocio360_core.fornecedor.api.dependencies import (
    get_alterar_situacao_fornecedor,
    get_atualizar_fornecedor,
    get_cadastrar_fornecedor,
    get_excluir_fornecedor,
    get_listar_fornecedores,
    get_obter_fornecedor,
)
from meunegocio360_core.fornecedor.api.schemas import (
    FornecedorAtualizacao,
    FornecedorPayload,
    FornecedorResponse,
)
from meunegocio360_core.fornecedor.application.casos_de_uso import (
    AlterarSituacaoFornecedor,
    AtualizarFornecedor,
    CadastrarFornecedor,
    ExcluirFornecedor,
    ListarFornecedores,
    ObterFornecedor,
)
from meunegocio360_core.fornecedor.domain.errors import (
    SupplierDocumentDuplicateError,
    SupplierHasHistoryError,
    SupplierNotFoundError,
    VersionConflictError,
)
from meunegocio360_core.shared.errors import traduzir_erros
from meunegocio360_core.shared.openapi import (
    bearer_scheme,
    mesclar_respostas,
    problem_responses,
)
from meunegocio360_core.shared.pagination import Page, PageParams, page_params
from meunegocio360_core.shared.perfil import Perfil
from meunegocio360_core.shared.pessoa import SituacaoFiltro
from meunegocio360_core.shared.schemas import SituacaoPayload
from meunegocio360_core.shared.security import require_perfis

router = APIRouter(prefix="/api/v1/fornecedores", tags=["Fornecedores"])

# Matriz de autorizacao (RF-BE-004, RN-05): ADMIN e OPERADOR_FINANCEIRO; o comercial recebe 403
# (o INVERSO de clientes).
# O perfil e conferido ANTES da empresa ativa (dependencias do router rodam primeiro).
acesso = [
    Security(bearer_scheme),
    Depends(require_perfis(Perfil.ADMIN, Perfil.OPERADOR_FINANCEIRO)),
]

_PERMISSAO = (403, "ACCESS_DENIED", "Seu perfil não tem permissão para esta operação.")
_NAO_ENCONTRADO = (404, "SUPPLIER_NOT_FOUND", "Fornecedor não encontrado na empresa ativa.")
_NEGOCIO = {
    SupplierNotFoundError: (
        404,
        "SUPPLIER_NOT_FOUND",
        "Fornecedor não encontrado",
        "Nenhum fornecedor da empresa ativa corresponde ao identificador informado.",
    ),
    SupplierDocumentDuplicateError: (
        409,
        "SUPPLIER_DOCUMENT_DUPLICATE",
        "Documento já cadastrado",
        "Já existe um fornecedor com este documento nesta empresa (ele pode estar inativo).",
    ),
    SupplierHasHistoryError: (
        422,
        "SUPPLIER_HAS_HISTORY",
        "Fornecedor com histórico",
        "O fornecedor possui pedidos de compra ou contas a pagar vinculados e não pode ser "
        "excluído. Inative o fornecedor.",
    ),
    VersionConflictError: (
        409,
        "VERSION_CONFLICT",
        "Versão desatualizada",
        "O registro foi alterado por outra pessoa. Recarregue e tente novamente.",
    ),
}

# Ordenacao permitida da listagem (RNF-BE-16): so estes campos.
_paginacao = page_params(allowed_sort={"nome", "criadoEm"}, default_sort="nome")


@router.get(
    "",
    response_model=Page[FornecedorResponse],
    summary="Lista e busca fornecedores",
    description=(
        "Paginada. `q` procura por **nome** (contém, sem distinguir maiúsculas e acentos) ou "
        "por **documento** (prefixo dos dígitos, ignorando a máscara). `situacao`: `ATIVO` "
        "(padrão), `INATIVO` ou `TODOS`. `sort`: `nome` (padrão) ou `criadoEm`."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(
            (400, "VALIDATION_ERROR", "Um ou mais parâmetros são inválidos."), _PERMISSAO
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def listar(
    q: str | None = Query(None, max_length=160, description="Nome ou documento."),
    situacao: SituacaoFiltro = Query(SituacaoFiltro.ATIVO),
    params: PageParams = Depends(_paginacao),
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ListarFornecedores = Depends(get_listar_fornecedores),
) -> Page[FornecedorResponse]:
    itens, total = use_case.execute(
        empresa_id,
        q=q,
        situacao=situacao,
        offset=params.offset,
        limit=params.size,
        sort_field=params.sort_field,
        descending=params.descending,
    )
    return Page.of([FornecedorResponse.de(item) for item in itens], params, total)


@router.post(
    "",
    status_code=201,
    response_model=FornecedorResponse,
    summary="Cadastra um fornecedor",
    description=(
        "O documento é único por empresa (fornecedores ativos e inativos), aceita máscara e é "
        "armazenado só com dígitos. A empresa nunca é informada: é a empresa ativa."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(
            (400, "VALIDATION_ERROR", "Um ou mais campos são inválidos."),
            _PERMISSAO,
            (409, "SUPPLIER_DOCUMENT_DUPLICATE", "Já existe um fornecedor com este documento."),
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def cadastrar(
    body: FornecedorPayload,
    response: Response,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: CadastrarFornecedor = Depends(get_cadastrar_fornecedor),
) -> FornecedorResponse:
    with traduzir_erros(_NEGOCIO):
        fornecedor = use_case.execute(empresa_id, body.para_dominio())
    response.headers["Location"] = f"/api/v1/fornecedores/{fornecedor.id}"
    return FornecedorResponse.de(fornecedor)


@router.get(
    "/{fornecedor_id}",
    response_model=FornecedorResponse,
    summary="Consulta um fornecedor",
    dependencies=acesso,
    responses={**problem_responses(_PERMISSAO, _NAO_ENCONTRADO), **EMPRESA_ATIVA_RESPONSES},
)
def consultar(
    fornecedor_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ObterFornecedor = Depends(get_obter_fornecedor),
) -> FornecedorResponse:
    with traduzir_erros(_NEGOCIO):
        return FornecedorResponse.de(use_case.execute(empresa_id, fornecedor_id))


@router.put(
    "/{fornecedor_id}",
    response_model=FornecedorResponse,
    summary="Edita um fornecedor",
    description="Leva todos os campos e a `versao` lida. Tipo e documento podem ser corrigidos.",
    dependencies=acesso,
    responses={
        **problem_responses(
            (400, "VALIDATION_ERROR", "Um ou mais campos são inválidos."),
            _PERMISSAO,
            _NAO_ENCONTRADO,
            (409, "VERSION_CONFLICT", "O registro foi alterado por outra pessoa."),
            (409, "SUPPLIER_DOCUMENT_DUPLICATE", "Já existe um fornecedor com este documento."),
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def atualizar(
    fornecedor_id: UUID,
    body: FornecedorAtualizacao,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: AtualizarFornecedor = Depends(get_atualizar_fornecedor),
) -> FornecedorResponse:
    with traduzir_erros(_NEGOCIO):
        fornecedor = use_case.execute(empresa_id, fornecedor_id, body.para_dominio(), body.versao)
    return FornecedorResponse.de(fornecedor)


@router.patch(
    "/{fornecedor_id}/situacao",
    response_model=FornecedorResponse,
    summary="Inativa ou reativa um fornecedor",
    description=(
        "Idempotente. Fornecedor inativo some da listagem padrão (`situacao=ATIVO`), mas continua "
        "consultável e vinculado ao histórico (RF-BE-003 RN-07, via RN-01)."
    ),
    dependencies=acesso,
    responses={
        **problem_responses(
            (400, "VALIDATION_ERROR", "Um ou mais campos são inválidos."),
            _PERMISSAO,
            _NAO_ENCONTRADO,
            (409, "VERSION_CONFLICT", "O registro foi alterado por outra pessoa."),
        ),
        **EMPRESA_ATIVA_RESPONSES,
    },
)
def alterar_situacao(
    fornecedor_id: UUID,
    body: SituacaoPayload,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: AlterarSituacaoFornecedor = Depends(get_alterar_situacao_fornecedor),
) -> FornecedorResponse:
    with traduzir_erros(_NEGOCIO):
        return FornecedorResponse.de(
            use_case.execute(empresa_id, fornecedor_id, body.ativo, body.versao)
        )


@router.delete(
    "/{fornecedor_id}",
    status_code=204,
    summary="Exclui um fornecedor sem vínculos",
    description=(
        "Só é permitida sem vínculos (pedido de compra ou conta a pagar); caso contrário "
        "`422 SUPPLIER_HAS_HISTORY` e o fornecedor deve ser inativado (RNF-097). Os vínculos "
        "são consultados pelos verificadores registrados por cada módulo (ponto de extensão, "
        "RN-04). Sem empresa ativa, também responde `422 COMPANY_NOT_ACTIVE`."
    ),
    dependencies=acesso,
    responses=mesclar_respostas(
        problem_responses(
            _PERMISSAO,
            _NAO_ENCONTRADO,
            (
                422,
                "SUPPLIER_HAS_HISTORY",
                "O fornecedor possui pedidos de compra ou contas a pagar vinculados e não pode "
                "ser excluído. Inative o fornecedor.",
            ),
        ),
        EMPRESA_ATIVA_RESPONSES,
    ),
)
def excluir(
    fornecedor_id: UUID,
    empresa_id: UUID = Depends(empresa_ativa_id),
    use_case: ExcluirFornecedor = Depends(get_excluir_fornecedor),
) -> Response:
    with traduzir_erros(_NEGOCIO):
        use_case.execute(empresa_id, fornecedor_id)
    return Response(status_code=204)
